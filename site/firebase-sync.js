import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";
import firebaseConfig from "./firebase-config.js";

const button = document.querySelector("#accountButton");
const label = document.querySelector("#accountButtonLabel");
const hint = document.querySelector("#accountButtonHint");
const avatar = document.querySelector("#accountAvatar");
const status = document.querySelector("#accountStatus");
const storageNote = document.querySelector("#storageNote");
const bridge = window.TrainerProgress;
const progressTools = window.CloudProgressStore;
const configured = firebaseConfig.apiKey && firebaseConfig.appId && firebaseConfig.messagingSenderId;
const LAST_USER_KEY = "latin-vocab-trainer-last-cloud-user";
const USER_SAVE_PREFIX = "latin-vocab-trainer-cloud-user-";

let currentUser = null;
let currentRef = null;
let unsubscribe = null;
let saveTimer = null;
let pending = null;
let lastUploaded = "";

function readLocal(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}

function writeLocal(key, value) {
  try { localStorage.setItem(key, value); }
  catch { /* The main trainer already reports unavailable browser storage. */ }
}

function readSavedCopy(key) {
  const raw = readLocal(key);
  if (!raw) return null;
  try { return window.ProgressStore.normalizeSaved(JSON.parse(raw)); }
  catch { return null; }
}

function setAccountStatus(message, type = "") {
  status.textContent = message;
  status.className = `account-status ${type}`.trim();
}

function setSignedOut(message = "Progress is saved on this device.") {
  currentUser = null;
  currentRef = null;
  unsubscribe?.();
  unsubscribe = null;
  label.textContent = "Sign in with Google";
  hint.textContent = "Sync progress across devices";
  avatar.textContent = "G";
  button.disabled = false;
  setAccountStatus(message);
  storageNote.textContent = "Progress and preferred meanings save in this browser. Sign in with Google to sync them across devices.";
}

function setSignedIn(user, message = "Your progress is synced.") {
  const display = user.displayName || user.email || "Google account";
  label.textContent = display;
  hint.textContent = "Sign out";
  avatar.textContent = display.trim().charAt(0).toUpperCase() || "G";
  button.disabled = false;
  setAccountStatus(message, "success");
  storageNote.textContent = `Progress and preferred meanings sync with ${user.email || "your Google account"}. Export is still available as a backup.`;
}

async function writeCloud(value) {
  if (!currentUser || !currentRef) return;
  const payload = progressTools.cloudPayload(value);
  const serialized = progressTools.canonical(payload);
  if (serialized === lastUploaded) return;
  await setDoc(currentRef, { ...payload, updatedAt: serverTimestamp() });
  lastUploaded = serialized;
  setSignedIn(currentUser, "Synced just now.");
}

function scheduleSave(value) {
  pending = progressTools.cloudPayload(value);
  if (currentUser) writeLocal(`${USER_SAVE_PREFIX}${currentUser.uid}`, JSON.stringify(pending));
  if (!currentUser) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const valueToSave = pending;
    pending = null;
    try {
      await writeCloud(valueToSave);
    } catch (error) {
      console.error("Cloud progress save failed", error);
      setAccountStatus("Cloud save paused. Your progress is still safe on this device.", "error");
    }
  }, 900);
}

window.CloudProgress = { scheduleSave };

if (!configured || !bridge || !progressTools) {
  button.disabled = true;
  label.textContent = "Google sync unavailable";
  hint.textContent = "Progress still saves locally";
  setAccountStatus("Firebase setup is not complete.", "error");
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  setPersistence(auth, browserLocalPersistence).catch(error => {
    console.error("Auth persistence could not be enabled", error);
  });

  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (currentUser) await signOut(auth);
      else await signInWithPopup(auth, provider);
    } catch (error) {
      if (error?.code !== "auth/popup-closed-by-user" && error?.code !== "auth/cancelled-popup-request") {
        console.error("Google sign-in failed", error);
        setAccountStatus("Google sign-in did not finish. Please try again.", "error");
      }
      button.disabled = false;
    }
  });

  onAuthStateChanged(auth, async user => {
    unsubscribe?.();
    unsubscribe = null;
    clearTimeout(saveTimer);
    if (!user) {
      setSignedOut();
      return;
    }

    currentUser = user;
    currentRef = doc(db, "users", user.uid);
    button.disabled = true;
    setAccountStatus("Connecting your saved progress…");
    try {
      const cloudSnapshot = await getDoc(currentRef);
      const previousUserId = readLocal(LAST_USER_KEY);
      let local = bridge.getSaved();
      if (previousUserId && previousUserId !== user.uid) {
        writeLocal(`${USER_SAVE_PREFIX}${previousUserId}`, JSON.stringify(progressTools.cloudPayload(local)));
        local = readSavedCopy(`${USER_SAVE_PREFIX}${user.uid}`) || window.ProgressStore.emptySaved();
      }
      const merged = cloudSnapshot.exists()
        ? progressTools.mergeSaved(local, cloudSnapshot.data())
        : window.ProgressStore.normalizeSaved(local);
      bridge.applyCloud(merged, cloudSnapshot.exists() ? "Local and cloud progress were safely combined." : "Your existing progress is now backed up to Google.");
      writeLocal(LAST_USER_KEY, user.uid);
      writeLocal(`${USER_SAVE_PREFIX}${user.uid}`, JSON.stringify(progressTools.cloudPayload(merged)));
      await writeCloud(merged);
      unsubscribe = onSnapshot(currentRef, snapshot => {
        if (!snapshot.exists()) return;
        const remote = snapshot.data();
        const remoteCanonical = progressTools.canonical(remote);
        if (remoteCanonical === progressTools.canonical(bridge.getSaved())) {
          lastUploaded = remoteCanonical;
          return;
        }
        const combined = progressTools.mergeSaved(bridge.getSaved(), remote);
        bridge.applyCloud(combined, "Progress from another signed-in device was added.");
        if (progressTools.canonical(combined) !== remoteCanonical) scheduleSave(combined);
      }, error => {
        console.error("Cloud progress listener failed", error);
        setAccountStatus("Cloud sync paused. Your progress is still safe on this device.", "error");
      });
      setSignedIn(user);
    } catch (error) {
      console.error("Cloud progress load failed", error);
      setSignedIn(user, "Signed in, but cloud progress is not available yet.");
      setAccountStatus("Signed in, but cloud sync needs Firebase database access.", "error");
    }
  });
}

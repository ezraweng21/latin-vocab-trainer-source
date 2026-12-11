(function (root, factory) {
  const store = typeof module === "object" && module.exports
    ? require("./progress-store.js")
    : root.ProgressStore;
  const api = factory(store);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CloudProgressStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (ProgressStore) {
  "use strict";

  function newerRecord(first, second) {
    const firstTime = Date.parse(first.lastReviewed || "") || 0;
    const secondTime = Date.parse(second.lastReviewed || "") || 0;
    if (firstTime !== secondTime) return firstTime > secondTime ? first : second;
    return first.attempts >= second.attempts ? first : second;
  }

  function mergeRecord(first, second) {
    first = ProgressStore.normalizeProgressRecord(first);
    second = ProgressStore.normalizeProgressRecord(second);
    const latest = newerRecord(first, second);
    const correct = Math.max(first.correct, second.correct);
    const incorrect = Math.max(first.incorrect, second.incorrect);
    return ProgressStore.normalizeProgressRecord({
      attempts: Math.max(first.attempts, second.attempts, correct + incorrect),
      correct,
      incorrect,
      consecutiveCorrect: latest.consecutiveCorrect,
      lastReviewed: latest.lastReviewed,
    });
  }

  function mergeSaved(localValue, cloudValue) {
    const local = ProgressStore.normalizeSaved(localValue);
    const cloud = ProgressStore.normalizeSaved(cloudValue);
    const merged = ProgressStore.emptySaved(ProgressStore.DATASET_VERSION);
    const progressIds = new Set([...Object.keys(cloud.progress), ...Object.keys(local.progress)]);
    for (const id of progressIds) merged.progress[id] = mergeRecord(local.progress[id], cloud.progress[id]);
    merged.primaryDefs = { ...cloud.primaryDefs, ...local.primaryDefs };
    merged.starred = { ...cloud.starred, ...local.starred };
    return ProgressStore.normalizeSaved(merged);
  }

  function cloudPayload(value) {
    const saved = ProgressStore.normalizeSaved(value);
    return {
      schemaVersion: saved.schemaVersion,
      datasetVersion: ProgressStore.DATASET_VERSION,
      progress: saved.progress,
      primaryDefs: saved.primaryDefs,
      starred: saved.starred,
    };
  }

  function canonical(value) {
    function ordered(item) {
      if (Array.isArray(item)) return item.map(ordered);
      if (!item || typeof item !== "object") return item;
      return Object.fromEntries(Object.keys(item).sort().map(key => [key, ordered(item[key])]));
    }
    return JSON.stringify(ordered(cloudPayload(value)));
  }

  return { mergeRecord, mergeSaved, cloudPayload, canonical };
});

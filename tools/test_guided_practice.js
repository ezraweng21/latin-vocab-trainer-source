const assert = require("node:assert/strict");
const GuidedPractice = require("../site/guided-practice.js");

const verb = {
  head: "amo",
  full: "amo, amare, amavi, amatum",
  pos: "verb",
};

assert.deepEqual(GuidedPractice.splitForms(verb.full), ["amo", "amare", "amavi", "amatum"]);
assert.deepEqual(GuidedPractice.formLabels(verb, 4), [
  "First principal part",
  "Principal part 2",
  "Principal part 3",
  "Principal part 4",
]);
assert.deepEqual(
  GuidedPractice.createFields(verb, "to love").map((field) => field.answer),
  ["amo", "amare", "amavi", "amatum", "to love"],
);
const verbFields = GuidedPractice.createFields(verb, "to love");
assert.equal(verbFields[0].alwaysGiven, true);
assert.equal(verbFields[1].alwaysGiven, false);
assert.equal(verbFields.some((field) => field.kind === "pos"), false);

const threePartVerb = {
  head: "assum",
  full: "assum, adesse, adfui",
  pos: "verb",
};
assert.deepEqual(
  GuidedPractice.createFields(threePartVerb, "to be present").map((field) => field.answer),
  ["assum", "adesse", "adfui", "to be present"],
);

const oneFormWord = {
  head: "ad",
  full: "ad",
  pos: "preposition",
};
assert.deepEqual(
  GuidedPractice.createFields(oneFormWord, "to").map((field) => field.kind),
  ["form", "definition"],
);

const noun = {
  head: "aqua",
  full: "aqua, aquae (f.)",
  pos: "noun",
};
const nounFields = GuidedPractice.createFields(noun, "water");
assert.deepEqual(nounFields.map((field) => field.answer), ["aqua", "aquae", "f", "water"]);
assert.equal(nounFields[2].kind, "gender");
assert.deepEqual(nounFields[2].accepted, ["f"]);

assert.equal(GuidedPractice.preferredHead({ head: "adsum" }), "assum");
assert.equal(
  GuidedPractice.preferredFull({ head: "adsurgo", full: "adsurgo (assurgo), adsurgere, adsurrexi, adsurrectum" }),
  "assurgo, adsurgere, adsurrexi, adsurrectum",
);

assert.equal(GuidedPractice.hintFor("to make use of"), "Starts with “t” • 4 words");

console.log("guided-practice tests passed");

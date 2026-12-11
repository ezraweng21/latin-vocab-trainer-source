"use strict";

const assert = require("node:assert/strict");
const check = require("../site/answer-check.js");

const audio = {
  full: "audio, audire, audivi (or audii), auditum",
  pos: "verb",
  definition: "to hear, listen (to)",
  definitionOptions: ["to hear", "to listen (to)"],
};
assert.equal(check.formsCorrect(audio, "audio audire audivi audii auditum", true), true);
assert.equal(check.formsCorrect(audio, "audire, audivi or audii, auditum", false), true);
assert.equal(check.formsCorrect(audio, "audio, audire, audivi", true), false);
assert.equal(check.definitionCorrect(audio, "to hear", "to hear"), true);
assert.equal(check.definitionCorrect(audio, "hear", "to hear"), false);
assert.equal(check.definitionCorrect(audio, "to listen to", "to hear"), true);

const acies = {
  full: "acies, aciei (f.)",
  pos: "noun",
  definition: "sharp edge, point",
  definitionOptions: ["sharp edge", "point"],
};
assert.equal(check.formsCorrect(acies, "acies aciei f", true), true);
assert.equal(check.formsCorrect(acies, "aciei (f.)", false), true);
assert.equal(check.definitionCorrect(acies, "point", "sharp edge"), true);

const ager = {
  full: "ager, agri (m.)",
  pos: "noun",
  definition: "(productive) land, a field, farm, estate, pasture",
  definitionOptions: ["land", "a field", "farm", "estate", "pasture"],
};
assert.equal(check.definitionCorrect(ager, "field", "land"), true);

console.log("Answer-check tests passed.");

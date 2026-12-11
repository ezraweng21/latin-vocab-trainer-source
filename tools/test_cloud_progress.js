const assert = require("node:assert/strict");
const ProgressStore = require("../site/progress-store.js");
const CloudProgressStore = require("../site/cloud-progress.js");

const local = ProgressStore.emptySaved();
local.progress[12] = ProgressStore.normalizeProgressRecord({ attempts: 3, correct: 3, streak: 3, lastReviewed: "2026-09-04T10:00:00Z" });
local.primaryDefs[12] = "to carry";
local.starred[12] = true;

const cloud = ProgressStore.emptySaved();
cloud.progress[12] = ProgressStore.normalizeProgressRecord({ attempts: 4, correct: 2, incorrect: 2, streak: 0, lastReviewed: "2026-09-04T11:00:00Z" });
cloud.progress[13] = ProgressStore.normalizeProgressRecord({ attempts: 1, correct: 1, streak: 1, lastReviewed: "2026-09-03T11:00:00Z" });
cloud.primaryDefs[13] = "road";

const merged = CloudProgressStore.mergeSaved(local, cloud);
assert.equal(merged.progress[12].correct, 3);
assert.equal(merged.progress[12].incorrect, 2);
assert.equal(merged.progress[12].attempts, 5);
assert.equal(merged.progress[12].consecutiveCorrect, 0);
assert.equal(merged.progress[13].attempts, 1);
assert.equal(merged.primaryDefs[12], "to carry");
assert.equal(merged.primaryDefs[13], "road");
assert.equal(merged.starred[12], true);
assert.equal(CloudProgressStore.canonical(merged), CloudProgressStore.canonical(JSON.parse(JSON.stringify(merged))));

console.log("Cloud progress tests passed.");

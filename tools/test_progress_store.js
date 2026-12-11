"use strict";

const assert = require("node:assert/strict");
const store = require("../site/progress-store.js");

const migrated = store.normalizeSaved({
  progress: { 2: { right: 2, wrong: 1, streak: 2 } },
  primaryDefs: { 2: "to depart" },
  starred: { 2: true, 3: false },
});
assert.equal(migrated.schemaVersion, store.SCHEMA_VERSION);
assert.deepEqual(migrated.progress[2], {
  attempts: 3,
  correct: 2,
  incorrect: 1,
  consecutiveCorrect: 2,
  mastered: false,
  lastReviewed: null,
});
assert.equal(migrated.primaryDefs[2], "to depart");
assert.equal(migrated.starred[2], true);
assert.equal(migrated.starred[3], undefined);

store.recordAttempt(migrated, 2, true, "2026-09-02T12:00:00.000Z");
assert.equal(migrated.progress[2].attempts, 4);
assert.equal(migrated.progress[2].correct, 3);
assert.equal(migrated.progress[2].consecutiveCorrect, 3);
assert.equal(migrated.progress[2].mastered, true);
assert.equal(migrated.progress[2].lastReviewed, "2026-09-02T12:00:00.000Z");

store.recordAttempt(migrated, 2, false, "2026-09-02T13:00:00.000Z");
assert.equal(migrated.progress[2].attempts, 5);
assert.equal(migrated.progress[2].incorrect, 2);
assert.equal(migrated.progress[2].consecutiveCorrect, 0);
assert.equal(migrated.progress[2].mastered, false);

assert.throws(
  () => store.normalizeSaved({ schemaVersion: store.SCHEMA_VERSION + 1 }),
  /Update the trainer/,
);
assert.throws(() => store.normalizeSaved([]), /progress object/);

const exported = store.createExport(migrated);
assert.equal(exported.app, "Latin Vocab Trainer");
assert.equal(exported.schemaVersion, store.SCHEMA_VERSION);
assert.ok(!Number.isNaN(Date.parse(exported.exportedAt)));

console.log("Progress store tests passed.");

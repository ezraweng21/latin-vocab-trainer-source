(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ProgressStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERSION = 1;
  const DATASET_VERSION = "full-1000-2026-09-02";

  function emptySaved(datasetVersion = DATASET_VERSION) {
    return {
      schemaVersion: SCHEMA_VERSION,
      datasetVersion,
      progress: {},
      primaryDefs: {},
      starred: {},
    };
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function toCount(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
  }

  function isWordId(key) {
    return /^(?:0|[1-9]\d*)$/.test(String(key));
  }

  function normalizeReviewedAt(value) {
    if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return null;
    return value;
  }

  function normalizeProgressRecord(raw) {
    raw = isObject(raw) ? raw : {};
    const correct = toCount(raw.correct ?? raw.right);
    const incorrect = toCount(raw.incorrect ?? raw.wrong);
    const consecutiveCorrect = toCount(raw.consecutiveCorrect ?? raw.streak);
    const attempts = Math.max(toCount(raw.attempts), correct + incorrect);
    return {
      attempts,
      correct,
      incorrect,
      consecutiveCorrect,
      mastered: correct >= 3 && consecutiveCorrect >= 3,
      lastReviewed: normalizeReviewedAt(raw.lastReviewed),
    };
  }

  function normalizeSaved(raw, datasetVersion = DATASET_VERSION) {
    if (!isObject(raw)) throw new Error("This file does not contain a progress object.");
    if (raw.schemaVersion !== undefined) {
      if (!Number.isInteger(raw.schemaVersion) || raw.schemaVersion < 1) {
        throw new Error("This progress file has an invalid schema version.");
      }
      if (raw.schemaVersion > SCHEMA_VERSION) {
        throw new Error(
          `This progress file uses schema version ${raw.schemaVersion}. Update the trainer before importing it.`,
        );
      }
    }

    const normalized = emptySaved(
      typeof raw.datasetVersion === "string" && raw.datasetVersion
        ? raw.datasetVersion
        : datasetVersion,
    );

    if (isObject(raw.progress)) {
      for (const [id, value] of Object.entries(raw.progress)) {
        if (isWordId(id)) normalized.progress[id] = normalizeProgressRecord(value);
      }
    }
    if (isObject(raw.primaryDefs)) {
      for (const [id, value] of Object.entries(raw.primaryDefs)) {
        if (isWordId(id) && typeof value === "string" && value.length <= 500) {
          normalized.primaryDefs[id] = value;
        }
      }
    }
    if (isObject(raw.starred)) {
      for (const [id, value] of Object.entries(raw.starred)) {
        if (isWordId(id) && value === true) normalized.starred[id] = true;
      }
    }
    return normalized;
  }

  function recordAttempt(saved, id, wasCorrect, reviewedAt = new Date().toISOString()) {
    const key = String(id);
    if (!isWordId(key)) throw new Error("Invalid vocabulary ID.");
    const current = normalizeProgressRecord(saved.progress[key]);
    current.attempts += 1;
    current.lastReviewed = normalizeReviewedAt(reviewedAt) || new Date().toISOString();
    if (wasCorrect) {
      current.correct += 1;
      current.consecutiveCorrect += 1;
    } else {
      current.incorrect += 1;
      current.consecutiveCorrect = 0;
    }
    current.mastered = current.correct >= 3 && current.consecutiveCorrect >= 3;
    saved.progress[key] = current;
    return current;
  }

  function createExport(saved) {
    return {
      app: "Latin Vocab Trainer",
      ...normalizeSaved(saved),
      exportedAt: new Date().toISOString(),
    };
  }

  return {
    SCHEMA_VERSION,
    DATASET_VERSION,
    emptySaved,
    normalizeProgressRecord,
    normalizeSaved,
    recordAttempt,
    createExport,
  };
});

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AnswerCheck = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[.;:()]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s*,\s*/g, ",")
      .trim();
  }

  function normalizeForms(value) {
    return normalizeText(value)
      .replace(/\bor\b/g, " ")
      .replace(/[^a-z0-9]/g, "");
  }

  function normalizeDefinition(value) {
    return normalizeText(value).replace(/^(?:a|an|the)\s+/, "");
  }

  function remainingForms(full) {
    const comma = String(full).indexOf(",");
    return comma === -1 ? String(full) : String(full).slice(comma + 1);
  }

  function formsCorrect(word, answer, strict = true) {
    const normalized = normalizeForms(answer);
    if (!normalized) return false;
    if (normalized === normalizeForms(word.full)) return true;
    return !strict && normalized === normalizeForms(remainingForms(word.full));
  }

  function definitionCorrect(word, answer, preferredDefinition) {
    const normalized = normalizeDefinition(answer);
    if (!normalized) return false;
    if (word.pos === "verb" && !normalized.startsWith("to ")) return false;
    const accepted = new Set([
      word.definition,
      ...word.definitionOptions,
      preferredDefinition,
    ].filter(Boolean).map(normalizeDefinition));
    return accepted.has(normalized);
  }

  return { normalizeText, normalizeDefinition, normalizeForms, remainingForms, formsCorrect, definitionCorrect };
});

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GuidedPractice = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const ASSIMILATED_FORMS = {
    adsum: "assum, adesse, adfui",
    adsurgo: "assurgo, adsurgere, adsurrexi, adsurrectum",
  };

  function preferredFull(word) {
    return ASSIMILATED_FORMS[word.head] || word.full;
  }

  function preferredHead(word) {
    if (word.head === "adsum") return "assum";
    if (word.head === "adsurgo") return "assurgo";
    return word.head;
  }

  function splitForms(full) {
    return String(full || "")
      .split(/\s*,\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  function formLabels(word, count) {
    if (word.pos === "verb") {
      return Array.from({ length: count }, (_, index) =>
        index === 0 ? "First principal part" : `Principal part ${index + 1}`,
      );
    }
    if (/^noun\b/.test(word.pos) && count === 2) return ["Nominative", "Genitive"];
    if (word.pos === "adjective" && count === 3) return ["Masculine", "Feminine", "Neuter"];
    if (count === 1) return ["Latin form"];
    return Array.from({ length: count }, (_, index) => `Latin part ${index + 1}`);
  }

  function extractGender(forms, word) {
    if (!/^noun\b/.test(word.pos) || !forms.length) return null;
    const lastIndex = forms.length - 1;
    const match = forms[lastIndex].match(/\s*\(((?:m\.|f\.|n\.)(?:\s+or\s+(?:m\.|f\.|n\.))?)(?:\s+pl\.)?\)\s*$/i);
    if (!match) return null;
    const raw = match[1].toLowerCase().replace(/\./g, "");
    const values = raw.split(/\s+or\s+/).map((value) => value.trim());
    forms[lastIndex] = forms[lastIndex].slice(0, match.index).trim();
    return {
      kind: "gender",
      label: "Gender (M/F/N)",
      answer: values.join("/"),
      accepted: [...new Set([...values, values.join("/"), values.join(" or ")])],
    };
  }

  function createFields(word, preferredDefinition) {
    const forms = splitForms(preferredFull(word));
    const gender = extractGender(forms, word);
    const labels = formLabels(word, forms.length);
    return [
      ...forms.map((answer, index) => ({ kind: "form", label: labels[index], answer, alwaysGiven: index === 0 })),
      ...(gender ? [gender] : []),
      { kind: "definition", label: "Meaning", answer: preferredDefinition },
    ];
  }

  function hintFor(answer) {
    const value = String(answer || "").trim();
    if (!value) return "";
    const words = value.split(/\s+/).length;
    return `Starts with “${value[0]}”${words > 1 ? ` • ${words} words` : ""}`;
  }

  return { splitForms, formLabels, preferredFull, preferredHead, extractGender, createFields, hintFor };
});

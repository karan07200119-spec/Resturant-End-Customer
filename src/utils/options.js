// Dishes can have choices (Half/Full, spice level, add-ons). A pick is { [groupName]: [optionName, ...] }.
export const hasOptions = (item) => (item?.optionGroups?.length || 0) > 0;

export const picksKey = (picks = {}) =>
  Object.keys(picks).sort().map((g) => `${g}=${[...picks[g]].sort().join(',')}`).filter((s) => !s.endsWith('=')).join(';');

export const lineKey = (itemId, picks) => { const k = picksKey(picks); return k ? `${itemId}~${k}` : itemId; };

// Only choices that still exist on the dish are kept (the menu may have changed since it was added).
export function cleanPicks(item, picks = {}) {
  const out = {};
  (item.optionGroups || []).forEach((g) => {
    const names = (picks[g.name] || []).filter((n) => g.options.some((o) => o.name === n));
    if (names.length) out[g.name] = names;
  });
  return out;
}

export const optionDelta = (item, picks = {}) =>
  (item.optionGroups || []).reduce((sum, g) => sum + (picks[g.name] || []).reduce((n, name) => n + (g.options.find((o) => o.name === name)?.price || 0), 0), 0);

export const unitPrice = (item, picks) => item.price + optionDelta(item, picks);

export const optionsText = (item, picks = {}) =>
  (item.optionGroups || []).flatMap((g) => picks[g.name] || []).join(', ');

// Required single-choice groups start on their first choice, so most dishes need no extra taps.
export function defaultPicks(item) {
  const picks = {};
  (item.optionGroups || []).forEach((g) => { if (g.required && !g.multi && g.options[0]) picks[g.name] = [g.options[0].name]; });
  return picks;
}

export const missingRequired = (item, picks) => (item.optionGroups || []).filter((g) => g.required && !(picks[g.name]?.length));

export const toPayload = (picks) => Object.entries(picks).flatMap(([group, names]) => names.map((option) => ({ group, option })));

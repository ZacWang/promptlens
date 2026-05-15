import {
  actionVerbs,
  escapeRegExp,
  normalizeChipValue,
  objectActionVerbs,
  optionsForKind,
  stylePhrases,
  uniqueOptions
} from "./options";
import { isChipKind, kindLabels, type ChipKind, type PromptChip, type RawModelChip } from "./types";

export function buildPromptChip(
  kind: ChipKind,
  value: string,
  start: number,
  end: number,
  options: string[] = []
): PromptChip {
  return {
    id: `${kind}-${start}-${end}-${value.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    kind,
    label: kindLabels[kind],
    value,
    start,
    end,
    options: uniqueOptions([value, ...options, ...optionsForKind(kind, value)])
  };
}

function trimEditableSpan(prompt: string, kind: ChipKind, start: number, end: number) {
  let nextStart = start;
  let nextEnd = end;
  const value = prompt.slice(start, end);
  const leadingPattern =
    kind === "setting"
      ? /^\s*(?:in|on|at|inside|within|aboard)\s+(?:a|an|the)?\s*/i
      : /^(?:\s*)(?:a|an|the)\s+/i;
  const leading = value.match(leadingPattern)?.[0] ?? "";
  if (leading) {
    nextStart += leading.length;
  }

  while (nextStart < nextEnd && /\s/.test(prompt[nextStart])) {
    nextStart += 1;
  }
  while (nextEnd > nextStart && /\s/.test(prompt[nextEnd - 1])) {
    nextEnd -= 1;
  }

  return { start: nextStart, end: nextEnd };
}

export function parsePrompt(prompt: string): PromptChip[] {
  const chips: PromptChip[] = [];
  const actionPattern = actionVerbs.map(escapeRegExp).join("|");
  const objectActionPattern = objectActionVerbs.map(escapeRegExp).join("|");

  function overlaps(start: number, end: number) {
    return chips.some((chip) => Math.max(chip.start, start) < Math.min(chip.end, end));
  }

  function addChip(kind: ChipKind, start: number, end: number) {
    const value = normalizeChipValue(prompt.slice(start, end));
    if (value.length < 2 || overlaps(start, end)) return;
    if (/^(a|an|the|with|and|its|in|on|of|for|to)$/i.test(value)) return;
    chips.push(buildPromptChip(kind, value, start, end));
  }

  for (const match of prompt.matchAll(/"([^"]{2,90})"/g)) {
    if (match.index === undefined || !match[1]) continue;
    addChip("text", match.index + 1, match.index + 1 + match[1].length);
  }

  const colorRegex =
    /\b(green|yellow|blue|red|black|white|orange|purple|pink|silver|gold|cyan|magenta|teal)\b|#[0-9a-f]{6}\b/gi;
  for (const match of prompt.matchAll(colorRegex)) {
    if (match.index === undefined) continue;
    addChip("color", match.index, match.index + match[0].length);
  }

  for (const phrase of stylePhrases) {
    const styleRegex = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "gi");
    for (const match of prompt.matchAll(styleRegex)) {
      if (match.index === undefined) continue;
      addChip("style", match.index, match.index + match[0].length);
    }
  }

  const subjectMatch = prompt.match(
    new RegExp(
      `^\\s*(?:a|an|the)\\s+(.+?)(?=\\s+(?:${actionPattern}|with|wearing|holding|inside|in front of|in|on|at|under|beside|against)\\b|[,.;]|$)`,
      "i"
    )
  );
  if (subjectMatch?.[1] !== undefined && subjectMatch.index !== undefined) {
    const start = prompt.indexOf(subjectMatch[1], subjectMatch.index);
    addChip("subject", start, start + subjectMatch[1].length);
  }

  for (const match of prompt.matchAll(new RegExp(`\\b(${actionPattern})\\b`, "gi"))) {
    if (match.index === undefined) continue;
    addChip("action", match.index, match.index + match[0].length);
  }

  const objectPatterns: Array<[RegExp, ChipKind]> = [
    [
      new RegExp(
        `\\b(?:${objectActionPattern})\\s+(?:a|an|the)?\\s*([^,.]+?)(?=\\s+(?:in|on|at|inside|under|beside|against|with)\\b|[,.;]|$)`,
        "gi"
      ),
      "object"
    ],
    [/\bwith\s+(?:a|an|the)\s+([^,.]+?)(?=\s*,|\s+with\b|\s+and\b|\s+trailing\b|\.|$)/gi, "object"],
    [/\bwearing\s+(?:a|an|the)?\s*(?:green|yellow|blue|red|black|white|orange|purple|pink|silver|gold|cyan|magenta|teal|#[0-9a-f]{6})?\s*([^,.]+?)(?=\s+with\b|,|\.|$)/gi, "apparel"],
    [/\bwith\s+([^,.]+?)(?=\s+trailing\b|\s+attached\b|\s+hanging\b|,|\.|$)/gi, "detail"],
    [/\b(?:in|on|at|inside)\s+(?:an?|the)?\s*([^,.]+?)(?=,|\.|$)/gi, "setting"]
  ];

  for (const [pattern, kind] of objectPatterns) {
    for (const match of prompt.matchAll(pattern)) {
      if (match.index === undefined || !match[1]) continue;
      const start = prompt.indexOf(match[1], match.index);
      addChip(kind, start, start + match[1].length);
    }
  }

  if (chips.length < 3) {
    for (const match of prompt.matchAll(/[^,.;]+/g)) {
      if (match.index === undefined) continue;
      const raw = match[0];
      const trimmed = raw.replace(/^\s*(?:a|an|the|with|and|its|wearing|in|on)\s+/i, "").trim();
      if (trimmed.split(/\s+/).length < 2) continue;
      const start = prompt.indexOf(trimmed, match.index);
      addChip("phrase", start, start + trimmed.length);
    }
  }

  return chips.sort((a, b) => a.start - b.start);
}

export function hydrateModelChips(prompt: string, rawChips: RawModelChip[]): PromptChip[] {
  const chips: PromptChip[] = [];
  let cursor = 0;

  function overlaps(start: number, end: number) {
    return chips.some((chip) => Math.max(chip.start, start) < Math.min(chip.end, end));
  }

  for (const rawChip of rawChips) {
    if (!isChipKind(rawChip.kind) || typeof rawChip.value !== "string") continue;
    const value = normalizeChipValue(rawChip.value);
    if (value.length < 2) continue;

    let start = typeof rawChip.start === "number" ? rawChip.start : -1;
    let end = typeof rawChip.end === "number" ? rawChip.end : -1;
    const hasValidSpan =
      start >= 0 &&
      end > start &&
      end <= prompt.length &&
      normalizeChipValue(prompt.slice(start, end)).toLowerCase() === value.toLowerCase();

    if (!hasValidSpan) {
      const exactIndex = prompt.indexOf(value, cursor);
      const lowerIndex = prompt.toLowerCase().indexOf(value.toLowerCase(), cursor);
      start = exactIndex >= 0 ? exactIndex : lowerIndex;
      end = start >= 0 ? start + value.length : -1;
    }

    if (start < 0 || end <= start || overlaps(start, end)) continue;
    const trimmedSpan = trimEditableSpan(prompt, rawChip.kind, start, end);
    start = trimmedSpan.start;
    end = trimmedSpan.end;
    if (start < 0 || end <= start || overlaps(start, end)) continue;

    const options = Array.isArray(rawChip.options)
      ? rawChip.options.filter((option): option is string => typeof option === "string")
      : [];

    chips.push(buildPromptChip(rawChip.kind, normalizeChipValue(prompt.slice(start, end)), start, end, options));
    cursor = end;
  }

  return chips.sort((a, b) => a.start - b.start);
}

export function replaceChipValue(prompt: string, chip: PromptChip, value: string) {
  return `${prompt.slice(0, chip.start)}${value}${prompt.slice(chip.end)}`;
}

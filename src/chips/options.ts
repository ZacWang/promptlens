import type { ChipKind } from "./types";

export const colorSwatches: Record<string, string> = {
  green: "#00ff00",
  yellow: "#ffff00",
  blue: "#3b82f6",
  red: "#ff334e",
  black: "#111111",
  white: "#f5f5f5",
  orange: "#f97316",
  purple: "#a855f7",
  pink: "#ec4899",
  silver: "#cbd5e1",
  gold: "#facc15",
  cyan: "#06b6d4",
  magenta: "#d946ef",
  teal: "#14b8a6"
};

export const stylePhrases = [
  "ASCII text",
  "pixel font",
  "terminal lettering",
  "clean sans-serif",
  "painted letters",
  "photorealistic",
  "sharp focus",
  "cinematic lighting",
  "soft studio reflections",
  "minimal product render",
  "clean product icon",
  "soft shadow"
];

export const actionVerbs = [
  "chasing",
  "following",
  "running beside",
  "walking beside",
  "holding",
  "wearing",
  "standing",
  "sitting",
  "walking",
  "running",
  "flying",
  "riding",
  "looking at",
  "playing with",
  "jumping over"
];

export const objectActionVerbs = [
  "chasing",
  "following",
  "holding",
  "riding",
  "looking at",
  "playing with",
  "jumping over"
];

export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeChipValue(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function colorForValue(value: string) {
  const normalized = value.toLowerCase();
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  return colorSwatches[normalized];
}

export function uniqueOptions(values: string[]) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const normalized = normalizeChipValue(value).toLowerCase();
    if (!normalized || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

export function optionsForKind(kind: ChipKind, value: string) {
  const base = [value];
  const lower = value.toLowerCase();

  if (kind === "color") {
    return uniqueOptions([
      ...base,
      "green",
      "#00FF00",
      "yellow",
      "#FFFF00",
      "blue",
      "#3B82F6",
      "red",
      "#FF334E",
      "white",
      "black"
    ]);
  }

  if (kind === "text") {
    return uniqueOptions([...base, "FLUX.2 Klein", "PromptLens", "LOCAL API", "512 TEST", "HELLO"]);
  }

  if (kind === "style") {
    return uniqueOptions([...base, ...stylePhrases]);
  }

  if (kind === "subject") {
    return uniqueOptions([
      ...base,
      "humanoid figure",
      "running dog",
      "small dog",
      "golden retriever",
      "robot",
      "android",
      "stylized character",
      "product mascot",
      "compact device"
    ]);
  }

  if (kind === "action") {
    return uniqueOptions([...base, ...actionVerbs]);
  }

  if (kind === "object" && lower.includes("lion")) {
    return uniqueOptions([...base, "lion", "tiger", "bear", "cat", "robot", "person"]);
  }

  if (kind === "object" && (lower.includes("television") || lower.includes("head"))) {
    return uniqueOptions([
      ...base,
      "vintage television for a head",
      "glass monitor for a head",
      "chrome camera for a head",
      "retro computer terminal for a head",
      "round astronaut helmet"
    ]);
  }

  if (kind === "apparel") {
    return uniqueOptions([...base, "raincoat", "lab coat", "hooded jacket", "space suit", "rubber apron"]);
  }

  if (kind === "detail") {
    return uniqueOptions([
      ...base,
      "wires and components",
      "neon cables",
      "small antennas",
      "transparent circuit panels",
      "hanging sensor modules"
    ]);
  }

  if (kind === "setting") {
    return uniqueOptions([
      ...base,
      "train",
      "subway platform",
      "urban alleyway",
      "deserted street",
      "futuristic city",
      "cyberpunk bar",
      "dark laboratory"
    ]);
  }

  return uniqueOptions([
    ...base,
    titleCase(value),
    `${value}, highly detailed`,
    `${value}, minimal`,
    `${value}, cinematic`
  ]);
}

export type ChipKind =
  | "subject"
  | "action"
  | "object"
  | "color"
  | "text"
  | "style"
  | "apparel"
  | "detail"
  | "setting"
  | "phrase";

export type PromptChip = {
  id: string;
  kind: ChipKind;
  label: string;
  value: string;
  start: number;
  end: number;
  options: string[];
};

export type RawModelChip = {
  kind?: string;
  value?: string;
  start?: number;
  end?: number;
  options?: unknown;
};

export type ParserSource = "rules" | "model" | "loading";

export const kindLabels: Record<ChipKind, string> = {
  subject: "Subject",
  action: "Action",
  object: "Object",
  color: "Color",
  text: "Text",
  style: "Style",
  apparel: "Apparel",
  detail: "Detail",
  setting: "Setting",
  phrase: "Phrase"
};

export const chipKinds = new Set<ChipKind>([
  "subject",
  "action",
  "object",
  "color",
  "text",
  "style",
  "apparel",
  "detail",
  "setting",
  "phrase"
]);

export function isChipKind(value: unknown): value is ChipKind {
  return typeof value === "string" && chipKinds.has(value as ChipKind);
}

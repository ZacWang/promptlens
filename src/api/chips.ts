import { hydrateModelChips } from "../chips/parse";
import type { RawModelChip } from "../chips/types";
import type { ServiceConfig } from "../config";

export async function fetchModelChips(prompt: string, config: ServiceConfig, signal: AbortSignal) {
  const response = await fetch("/promptlens-api/chips", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, config })
  });

  if (!response.ok) {
    throw new Error(`chip parser HTTP ${response.status}`);
  }

  const data = (await response.json()) as { chips?: RawModelChip[] };
  return hydrateModelChips(prompt, Array.isArray(data.chips) ? data.chips : []);
}

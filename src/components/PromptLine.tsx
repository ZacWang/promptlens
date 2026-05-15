import React from "react";
import { colorForValue } from "../chips/options";
import type { PromptChip } from "../chips/types";

type Props = {
  promptText: string;
  chips: PromptChip[];
  activePopoverChipId: string;
  onChipClick: (chip: PromptChip, event: React.MouseEvent<HTMLButtonElement>) => void;
};

export function PromptLine({ promptText, chips, activePopoverChipId, onChipClick }: Props) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  chips.forEach((chip) => {
    if (chip.start > cursor) {
      parts.push(
        <span className="prompt-static" key={`text-${cursor}`}>
          {promptText.slice(cursor, chip.start)}
        </span>
      );
    }
    const swatch = colorForValue(chip.value);
    parts.push(
      <button
        key={chip.id}
        className={chip.id === activePopoverChipId ? "prompt-chip selected" : "prompt-chip"}
        onClick={(event) => onChipClick(chip, event)}
      >
        {swatch && <span className="swatch" style={{ background: swatch }} />}
        {chip.value}
      </button>
    );
    cursor = chip.end;
  });

  if (cursor < promptText.length) {
    parts.push(
      <span className="prompt-static" key={`text-${cursor}`}>
        {promptText.slice(cursor)}
      </span>
    );
  }

  return <div className="prompt-line">{parts}</div>;
}

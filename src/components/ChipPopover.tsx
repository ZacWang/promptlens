import React from "react";
import { Palette, X } from "lucide-react";
import type { PromptChip } from "../chips/types";

type Props = {
  chip: PromptChip;
  position: { left: number; top: number };
  customValue: string;
  isGenerating: boolean;
  onClose: () => void;
  onCustomValueChange: (value: string) => void;
  onApply: () => void;
};

export function ChipPopover({
  chip,
  position,
  customValue,
  isGenerating,
  onClose,
  onCustomValueChange,
  onApply
}: Props) {
  return (
    <div
      className={chip.kind === "color" ? "chip-popover color-popover" : "chip-popover"}
      style={{ left: position.left, top: position.top }}
    >
      <div className="popover-header">
        <div>
          <Palette size={15} />
          <span>{chip.label}</span>
        </div>
        <button type="button" onClick={onClose} aria-label="Close chip options">
          <X size={14} />
        </button>
      </div>

      <div className="popover-rewrite">
        <input
          value={customValue}
          onChange={(event) => onCustomValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onApply();
            }
          }}
        />
        <button type="button" onClick={onApply} disabled={isGenerating || !customValue.trim()}>
          Apply
        </button>
      </div>
    </div>
  );
}

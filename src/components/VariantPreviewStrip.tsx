import { Palette } from "lucide-react";
import type { PromptChip } from "../chips/types";

export type VariantPreview = {
  id: string;
  option: string;
  prompt: string;
  status: "loading" | "ready" | "error";
  imageUrl?: string;
  latency?: number;
  error?: string;
};

type Props = {
  chip: PromptChip;
  previews: VariantPreview[];
  customValue: string;
  isGenerating: boolean;
  onCustomValueChange: (value: string) => void;
  onApply: () => void;
  onChoose: (preview: VariantPreview) => void;
};

export function VariantPreviewStrip({
  chip,
  previews,
  customValue,
  isGenerating,
  onCustomValueChange,
  onApply,
  onChoose
}: Props) {
  return (
    <div className="variant-preview-strip">
      <div className="variant-edit-card">
        <div className="variant-edit-title">
          <Palette size={15} />
          <span>{chip.label}</span>
        </div>
        <div className="variant-edit-controls">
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
      {previews.map((preview) => {
        const isActive = preview.option.toLowerCase() === chip.value.toLowerCase();
        return (
          <button
            key={preview.id}
            className={isActive ? "variant-card active" : "variant-card"}
            type="button"
            onClick={() => onChoose(preview)}
            disabled={preview.status === "loading"}
            title={preview.error ?? preview.option}
          >
            <span className="variant-thumb">
              {preview.status === "ready" && preview.imageUrl ? (
                <img src={preview.imageUrl} alt="" />
              ) : (
                <span className={preview.status === "error" ? "variant-state error" : "variant-state"} />
              )}
            </span>
            <span className="variant-label">{preview.option}</span>
          </button>
        );
      })}
    </div>
  );
}

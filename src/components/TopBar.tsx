import React from "react";
import { Settings, Sparkles } from "lucide-react";

type Props = {
  status: string;
  isGenerating: boolean;
  metrics: React.ReactNode;
  variant?: "start" | "default";
  onOpenSettings: () => void;
};

export function TopBar({ status, isGenerating, metrics, variant = "default", onOpenSettings }: Props) {
  return (
    <header className={variant === "start" ? "topbar start-topbar" : "topbar"}>
      <div className="brand">
        <div className="brand-mark">
          <Sparkles size={18} />
        </div>
        <div>
          <strong>PromptLens</strong>
          <span>Prompt chip editor</span>
        </div>
      </div>
      <div className="run-state">
        <span className="status-dot" data-active={isGenerating} />
        <span>{status}</span>
      </div>
      <div className="top-actions">
        <span className="metrics">{metrics}</span>
        <button className="icon-button" type="button" onClick={onOpenSettings} aria-label="Configure services">
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}

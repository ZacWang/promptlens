import { Save, X } from "lucide-react";
import { defaultImageBaseUrl, defaultImageModel, type ServiceConfig } from "../config";

type Props = {
  draftConfig: ServiceConfig;
  onClose: () => void;
  onUpdate: <K extends keyof ServiceConfig>(key: K, value: ServiceConfig[K]) => void;
  onReset: () => void;
  onSave: () => void;
};

export function SettingsDialog({ draftConfig, onClose, onUpdate, onReset, onSave }: Props) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="settings-header">
          <div>
            <h2 id="settings-title">Service Configuration</h2>
            <span>Stored in this browser</span>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </header>

        <div className="settings-grid">
          <fieldset className="settings-section">
            <legend>Image Generation</legend>
            <label className="settings-field">
              <span>Base URL</span>
              <input
                value={draftConfig.imageBaseUrl}
                onChange={(event) => onUpdate("imageBaseUrl", event.target.value)}
                placeholder={defaultImageBaseUrl}
              />
            </label>
            <label className="settings-field">
              <span>Model</span>
              <input
                value={draftConfig.imageModel}
                onChange={(event) => onUpdate("imageModel", event.target.value)}
                placeholder={defaultImageModel}
              />
            </label>
            <label className="settings-field">
              <span>API Key</span>
              <input
                value={draftConfig.imageApiKey}
                type="password"
                onChange={(event) => onUpdate("imageApiKey", event.target.value)}
                autoComplete="off"
              />
            </label>
          </fieldset>

          <fieldset className="settings-section">
            <legend>Text Parser</legend>
            <label className="settings-field">
              <span>Base URL</span>
              <input
                value={draftConfig.textBaseUrl}
                onChange={(event) => onUpdate("textBaseUrl", event.target.value)}
                placeholder="https://example.com/v1"
              />
            </label>
            <label className="settings-field">
              <span>Model</span>
              <input
                value={draftConfig.textModel}
                onChange={(event) => onUpdate("textModel", event.target.value)}
                placeholder="parser-model"
              />
            </label>
            <label className="settings-field">
              <span>API Key</span>
              <input
                value={draftConfig.textApiKey}
                type="password"
                onChange={(event) => onUpdate("textApiKey", event.target.value)}
                autoComplete="off"
              />
            </label>
            <label className="checkbox-field">
              <input
                checked={draftConfig.textJsonMode}
                type="checkbox"
                onChange={(event) => onUpdate("textJsonMode", event.target.checked)}
              />
              <span>Request JSON mode</span>
            </label>
          </fieldset>
        </div>

        <footer className="settings-footer">
          <button className="secondary-action" type="button" onClick={onReset}>
            Reset
          </button>
          <button className="primary-action" type="button" onClick={onSave}>
            <Save size={17} />
            Save
          </button>
        </footer>
      </section>
    </div>
  );
}

import { ArrowRight, Settings, Wand2 } from "lucide-react";

type Props = {
  promptText: string;
  imageServiceLabel: string;
  textServiceLabel: string;
  imageModel: string;
  textModel: string;
  size: string;
  seed: number;
  isGenerating: boolean;
  quickPrompts: string[];
  onPromptChange: (value: string) => void;
  onSizeChange: (value: string) => void;
  onSeedChange: (value: number) => void;
  onSubmit: () => void;
  onOpenSettings: () => void;
};

export function StartComposer({
  promptText,
  imageServiceLabel,
  textServiceLabel,
  imageModel,
  textModel,
  size,
  seed,
  isGenerating,
  quickPrompts,
  onPromptChange,
  onSizeChange,
  onSeedChange,
  onSubmit,
  onOpenSettings
}: Props) {
  return (
    <div className="start-content">
      <form
        className="prompt-session start-composer"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className="session-header">
          <div>
            <strong>Prompt</strong>
          </div>
          <div className="session-services">
            <span title={imageModel}>Image: {imageServiceLabel}</span>
            <span title={textModel}>Text: {textServiceLabel}</span>
          </div>
        </div>

        <textarea
          className="prompt-input"
          value={promptText}
          onChange={(event) => onPromptChange(event.target.value)}
          spellCheck={false}
        />

        <div className="control-strip">
          <label className="control-field">
            <span>Size</span>
            <select value={size} onChange={(event) => onSizeChange(event.target.value)}>
              <option value="512x512">512 x 512</option>
              <option value="768x768">768 x 768</option>
              <option value="1024x1024">1024 x 1024</option>
            </select>
          </label>
          <label className="control-field seed-field">
            <span>Seed</span>
            <input value={seed} type="number" onChange={(event) => onSeedChange(Number(event.target.value))} />
          </label>
          <button className="secondary-action" type="button" onClick={onOpenSettings}>
            <Settings size={16} />
            Configure
          </button>
          <button className="primary-action" disabled={isGenerating} type="submit">
            <Wand2 size={17} />
            {isGenerating ? "Generating" : "Generate"}
            <ArrowRight size={17} />
          </button>
        </div>

        <div className="quick-prompts">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className={prompt === promptText ? "quick-prompt active" : "quick-prompt"}
              onClick={() => onPromptChange(prompt)}
            >
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}

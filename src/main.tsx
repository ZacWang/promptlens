import React from "react";
import { createRoot } from "react-dom/client";
import { RefreshCcw, RotateCcw, Shuffle, SlidersHorizontal } from "lucide-react";
import "./styles.css";

import { fetchModelChips } from "./api/chips";
import { requestImage } from "./api/image";
import { parsePrompt, replaceChipValue } from "./chips/parse";
import { uniqueOptions } from "./chips/options";
import type { ParserSource, PromptChip } from "./chips/types";
import {
  defaultServiceConfig,
  loadServiceConfig,
  saveServiceConfig,
  shortModelName,
  type ServiceConfig
} from "./config";
import { ChipPopover } from "./components/ChipPopover";
import { HistoryRail } from "./components/HistoryRail";
import { PromptLine } from "./components/PromptLine";
import { SettingsDialog } from "./components/SettingsDialog";
import { StartComposer } from "./components/StartComposer";
import { TopBar } from "./components/TopBar";
import { VariantPreviewStrip, type VariantPreview } from "./components/VariantPreviewStrip";
import type { HistoryItem } from "./types";

const previewSize = "512x512";
const maxVariantPreviews = 6;

const defaultPrompt =
  'A humanoid figure with a vintage television for a head, its green screen displaying "FLUX.2 Klein" in ASCII text. Wearing a yellow raincoat with wires and components trailing from the TV set';

const quickPrompts = [
  defaultPrompt,
  "A translucent ceramic perfume bottle on a brushed steel table, soft studio reflections, pale blue liquid inside, minimal product render",
  "A compact green robot mascot holding a tiny camera, white background, clean product icon, soft shadow"
];

function App() {
  const [promptText, setPromptText] = React.useState(defaultPrompt);
  const [selectedChipId, setSelectedChipId] = React.useState<string>("");
  const [history, setHistory] = React.useState<HistoryItem[]>([]);
  const [activeImage, setActiveImage] = React.useState<string>("");
  const [status, setStatus] = React.useState<string>("Ready");
  const [size, setSize] = React.useState("1024x1024");
  const [seed, setSeed] = React.useState(43);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [lastLatency, setLastLatency] = React.useState<number | null>(null);
  const [customValue, setCustomValue] = React.useState("");
  const [modelChips, setModelChips] = React.useState<PromptChip[]>([]);
  const [, setParserSource] = React.useState<ParserSource>("rules");
  const [serviceConfig, setServiceConfig] = React.useState<ServiceConfig>(loadServiceConfig);
  const [draftConfig, setDraftConfig] = React.useState<ServiceConfig>(serviceConfig);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [activePopoverChipId, setActivePopoverChipId] = React.useState("");
  const [popoverPosition, setPopoverPosition] = React.useState({ left: 0, top: 0 });
  const [variantPreviews, setVariantPreviews] = React.useState<VariantPreview[]>([]);
  const [isEditorEntering, setIsEditorEntering] = React.useState(false);
  const previewAbortRef = React.useRef<AbortController | null>(null);
  const previewRunRef = React.useRef(0);

  const ruleChips = React.useMemo(() => parsePrompt(promptText), [promptText]);
  const chips = modelChips.length ? modelChips : ruleChips;
  const selectedChip = chips.find((chip) => chip.id === selectedChipId) ?? chips[0];
  const activePopoverChip = chips.find((chip) => chip.id === activePopoverChipId);
  const hasImage = Boolean(activeImage);
  const imageServiceLabel = shortModelName(serviceConfig.imageModel);
  const textServiceLabel = serviceConfig.textModel ? shortModelName(serviceConfig.textModel) : "server default";

  function updatePromptText(value: string) {
    setPromptText(value);
    setModelChips([]);
    setParserSource("rules");
    setActivePopoverChipId("");
    setVariantPreviews([]);
  }

  function openSettings() {
    setDraftConfig(serviceConfig);
    setIsSettingsOpen(true);
  }

  function updateDraft<K extends keyof ServiceConfig>(key: K, value: ServiceConfig[K]) {
    setDraftConfig((current) => ({ ...current, [key]: value }));
  }

  function saveSettings() {
    setServiceConfig(draftConfig);
    saveServiceConfig(draftConfig);
    setModelChips([]);
    setParserSource("rules");
    setIsSettingsOpen(false);
  }

  function resetDraftSettings() {
    setDraftConfig(defaultServiceConfig);
  }

  React.useEffect(() => {
    const cleanPrompt = promptText.trim();
    setModelChips([]);
    if (!cleanPrompt) {
      setParserSource("rules");
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setParserSource("loading");
      void fetchModelChips(cleanPrompt, serviceConfig, controller.signal)
        .then((nextChips) => {
          if (controller.signal.aborted) return;
          if (nextChips.length) {
            setModelChips(nextChips);
            setParserSource("model");
            return;
          }
          setParserSource("rules");
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setParserSource("rules");
          }
        });
    }, 450);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [promptText, serviceConfig]);

  React.useEffect(() => {
    if (!chips.length) {
      setSelectedChipId("");
      setActivePopoverChipId("");
      return;
    }
    if (!chips.some((chip) => chip.id === selectedChipId)) {
      setSelectedChipId(chips[0].id);
    }
    if (activePopoverChipId && !chips.some((chip) => chip.id === activePopoverChipId)) {
      setActivePopoverChipId("");
    }
  }, [activePopoverChipId, chips, selectedChipId]);

  React.useEffect(() => {
    setCustomValue(selectedChip?.value ?? "");
  }, [selectedChip?.id, selectedChip?.value]);

  React.useEffect(() => {
    if (!activePopoverChipId) return;

    function closeOnOutsidePointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".chip-popover") || target.closest(".prompt-chip") || target.closest(".variant-preview-strip"))
        return;
      setActivePopoverChipId("");
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [activePopoverChipId]);

  React.useEffect(() => {
    if (activePopoverChipId) return;
    previewAbortRef.current?.abort();
    previewAbortRef.current = null;
    setVariantPreviews([]);
  }, [activePopoverChipId]);

  React.useEffect(() => {
    if (!isEditorEntering) return;
    const timer = window.setTimeout(() => setIsEditorEntering(false), 820);
    return () => window.clearTimeout(timer);
  }, [isEditorEntering]);

  async function generate(nextPrompt = promptText, changedChip?: string, nextSeed = seed) {
    const cleanPrompt = nextPrompt.trim();
    if (!cleanPrompt) {
      setStatus("Prompt required");
      return;
    }

    setIsGenerating(true);
    setStatus("Generating");
    try {
      const shouldEnterEditor = !activeImage;
      const { imageUrl, latency } = await requestImage({
        prompt: cleanPrompt,
        size,
        seed: nextSeed,
        config: serviceConfig
      });
      const item: HistoryItem = {
        id: crypto.randomUUID(),
        imageUrl,
        prompt: cleanPrompt,
        changedChip,
        size,
        createdAt: new Date().toLocaleTimeString()
      };

      updatePromptText(cleanPrompt);
      if (shouldEnterEditor) {
        setIsEditorEntering(true);
      }
      setActiveImage(imageUrl);
      setHistory((items) => [item, ...items].slice(0, 24));
      setLastLatency(latency);
      setStatus("Ready");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setIsGenerating(false);
    }
  }

  function updateChip(chip: PromptChip, value: string, shouldGenerate = true) {
    const nextPrompt = replaceChipValue(promptText, chip, value);
    const nextChips = parsePrompt(nextPrompt);
    const nextSelection =
      nextChips.find((nextChip) => nextChip.start === chip.start)?.id ??
      nextChips.find((nextChip) => nextChip.value === value)?.id ??
      nextChips[0]?.id ??
      "";

    setActivePopoverChipId("");
    updatePromptText(nextPrompt);
    setSelectedChipId(nextSelection);
    if (shouldGenerate) {
      void generate(nextPrompt, value);
    }
  }

  function updatePromptFromVariant(preview: VariantPreview, chip: PromptChip) {
    const nextChips = parsePrompt(preview.prompt);
    const nextSelection =
      nextChips.find((nextChip) => nextChip.start === chip.start)?.id ??
      nextChips.find((nextChip) => nextChip.value === preview.option)?.id ??
      nextChips[0]?.id ??
      "";

    setActivePopoverChipId("");
    updatePromptText(preview.prompt);
    setSelectedChipId(nextSelection);
    if (preview.imageUrl) {
      const item: HistoryItem = {
        id: crypto.randomUUID(),
        imageUrl: preview.imageUrl,
        prompt: preview.prompt,
        changedChip: preview.option,
        size: previewSize,
        createdAt: new Date().toLocaleTimeString()
      };
      setActiveImage(preview.imageUrl);
      setHistory((items) => [item, ...items].slice(0, 24));
      setLastLatency(preview.latency ?? null);
      setStatus("Ready");
    }
  }

  function applyCustomValue() {
    const chip = activePopoverChip ?? selectedChip;
    if (!chip || !customValue.trim()) return;
    updateChip(chip, customValue.trim());
  }

  function reroll() {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    void generate(promptText, "seed", nextSeed);
  }

  function shuffleSelectedChip() {
    if (!selectedChip?.options.length) return;
    const currentIndex = selectedChip.options.findIndex(
      (option) => option.toLowerCase() === selectedChip.value.toLowerCase()
    );
    const offset = Math.max(1, Math.floor(Math.random() * selectedChip.options.length));
    const nextValue = selectedChip.options[(currentIndex + offset) % selectedChip.options.length];
    updateChip(selectedChip, nextValue);
  }

  function resetPrompt() {
    updatePromptText(defaultPrompt);
    setSelectedChipId("");
    setActivePopoverChipId("");
    setIsEditorEntering(false);
    setActiveImage("");
    setLastLatency(null);
    setStatus("Ready");
  }

  function openChipPopover(chip: PromptChip, event: React.MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const popoverWidth = Math.min(420, window.innerWidth - 32);
    const left = Math.min(
      window.innerWidth - popoverWidth / 2 - 16,
      Math.max(popoverWidth / 2 + 16, rect.left + rect.width / 2)
    );
    const top = Math.max(72, rect.top - 10);
    setSelectedChipId(chip.id);
    setCustomValue(chip.value);
    setPopoverPosition({ left, top });
    setActivePopoverChipId(chip.id);
    startVariantPreviews(chip);
  }

  function chooseVariantPreview(preview: VariantPreview) {
    if (!activePopoverChip) return;
    if (preview.status === "ready") {
      updatePromptFromVariant(preview, activePopoverChip);
      return;
    }
    if (preview.status === "error") {
      updateChip(activePopoverChip, preview.option);
    }
  }

  function startVariantPreviews(chip: PromptChip) {
    if (!activeImage) return;
    previewAbortRef.current?.abort();
    const controller = new AbortController();
    previewAbortRef.current = controller;
    const runId = previewRunRef.current + 1;
    previewRunRef.current = runId;

    const options = uniqueOptions(chip.options).slice(0, maxVariantPreviews);
    const initialPreviews: VariantPreview[] = options.map((option) => {
      const prompt = replaceChipValue(promptText, chip, option);
      const isCurrent = option.toLowerCase() === chip.value.toLowerCase();
      return {
        id: `${chip.id}-${option}`,
        option,
        prompt,
        status: isCurrent ? "ready" : "loading",
        imageUrl: isCurrent ? activeImage : undefined,
        latency: isCurrent ? lastLatency ?? undefined : undefined
      };
    });
    setVariantPreviews(initialPreviews);

    for (const preview of initialPreviews) {
      if (preview.status === "ready") continue;
      void requestImage({
        prompt: preview.prompt,
        size: previewSize,
        seed,
        config: serviceConfig,
        signal: controller.signal
      })
        .then(({ imageUrl, latency }) => {
          if (controller.signal.aborted || previewRunRef.current !== runId) return;
          setVariantPreviews((items) =>
            items.map((item) => (item.id === preview.id ? { ...item, status: "ready", imageUrl, latency } : item))
          );
        })
        .catch((error) => {
          if (controller.signal.aborted || previewRunRef.current !== runId) return;
          setVariantPreviews((items) =>
            items.map((item) =>
              item.id === preview.id
                ? {
                    ...item,
                    status: "error",
                    error: error instanceof Error ? error.message : "Generation failed"
                  }
                : item
            )
          );
        });
    }
  }

  return (
    <main
      className={
        hasImage
          ? `${history.length ? "app-shell" : "app-shell history-collapsed"}${isEditorEntering ? " editor-entering" : ""}`
          : `start-shell${isGenerating ? " start-generating" : ""}`
      }
    >
      {!hasImage ? (
        <section className="start-screen">
          <TopBar
            status={status}
            isGenerating={isGenerating}
            metrics={imageServiceLabel}
            variant="start"
            onOpenSettings={openSettings}
          />
          <StartComposer
            promptText={promptText}
            imageServiceLabel={imageServiceLabel}
            textServiceLabel={textServiceLabel}
            imageModel={serviceConfig.imageModel}
            textModel={serviceConfig.textModel}
            size={size}
            seed={seed}
            isGenerating={isGenerating}
            quickPrompts={quickPrompts}
            onPromptChange={updatePromptText}
            onSizeChange={setSize}
            onSeedChange={setSeed}
            onSubmit={() => void generate()}
            onOpenSettings={openSettings}
          />
        </section>
      ) : (
        <>
          <section className="workspace generated-workspace">
            <TopBar
              status={status}
              isGenerating={isGenerating}
              metrics={lastLatency !== null ? `${lastLatency.toFixed(3)}s` : "No run yet"}
              onOpenSettings={openSettings}
            />

            <div className="stage">
              <img className="main-image" src={activeImage} alt="Generated result" />
            </div>

            <section className="session-panel generated-session">
              <div className="chip-editor">
                {activePopoverChip && variantPreviews.length > 0 && (
                  <VariantPreviewStrip
                    chip={activePopoverChip}
                    previews={variantPreviews}
                    customValue={customValue}
                    isGenerating={isGenerating}
                    onCustomValueChange={setCustomValue}
                    onApply={applyCustomValue}
                    onChoose={chooseVariantPreview}
                  />
                )}
                <PromptLine
                  promptText={promptText}
                  chips={chips}
                  activePopoverChipId={activePopoverChipId}
                  onChipClick={openChipPopover}
                />

                <div className="toolbar">
                  <button onClick={() => generate()} disabled={isGenerating} aria-label="Regenerate">
                    <RefreshCcw size={17} />
                  </button>
                  <button
                    onClick={shuffleSelectedChip}
                    disabled={isGenerating || !selectedChip}
                    aria-label="Shuffle selected chip"
                  >
                    <Shuffle size={17} />
                  </button>
                  <button onClick={reroll} disabled={isGenerating} aria-label="Reroll seed">
                    <SlidersHorizontal size={17} />
                  </button>
                  <button onClick={resetPrompt} disabled={isGenerating} aria-label="Reset prompt">
                    <RotateCcw size={17} />
                  </button>
                </div>
              </div>
            </section>
          </section>

          <HistoryRail
            history={history}
            activeImage={activeImage}
            onSelect={(item) => {
              setActiveImage(item.imageUrl);
              updatePromptText(item.prompt);
            }}
          />
        </>
      )}

      {isSettingsOpen && (
        <SettingsDialog
          draftConfig={draftConfig}
          onClose={() => setIsSettingsOpen(false)}
          onUpdate={updateDraft}
          onReset={resetDraftSettings}
          onSave={saveSettings}
        />
      )}
      {hasImage && activePopoverChip && variantPreviews.length === 0 && (
        <ChipPopover
          chip={activePopoverChip}
          position={popoverPosition}
          customValue={customValue}
          isGenerating={isGenerating}
          onClose={() => setActivePopoverChipId("")}
          onCustomValueChange={setCustomValue}
          onApply={applyCustomValue}
        />
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);

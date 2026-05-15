import { describe, expect, it } from "vitest";
import { hydrateModelChips, parsePrompt, replaceChipValue } from "./parse";

describe("parsePrompt", () => {
  it("returns empty array for empty prompt", () => {
    expect(parsePrompt("")).toEqual([]);
  });

  it("extracts subject without leading article", () => {
    const chips = parsePrompt("A running dog chasing a lion");
    const subject = chips.find((chip) => chip.kind === "subject");
    expect(subject?.value).toBe("running dog");
    expect(subject?.start).toBe(2);
    expect(subject?.end).toBe(13);
  });

  it("extracts named colors and hex colors", () => {
    const chips = parsePrompt("a yellow raincoat over a #00ff00 jacket");
    const colors = chips.filter((chip) => chip.kind === "color").map((chip) => chip.value);
    expect(colors).toContain("yellow");
    expect(colors).toContain("#00ff00");
  });

  it("captures quoted strings as text chips", () => {
    const chips = parsePrompt('a screen displaying "FLUX.2 Klein" in ASCII text');
    const text = chips.find((chip) => chip.kind === "text");
    expect(text?.value).toBe("FLUX.2 Klein");
  });

  it("recognises style phrases", () => {
    const chips = parsePrompt('"hello" in ASCII text with soft shadow');
    const styles = chips.filter((chip) => chip.kind === "style").map((chip) => chip.value);
    expect(styles).toContain("ASCII text");
    expect(styles).toContain("soft shadow");
  });

  it("matches action verbs", () => {
    const chips = parsePrompt("a robot holding a tiny camera");
    const action = chips.find((chip) => chip.kind === "action");
    expect(action?.value).toBe("holding");
  });

  it("captures 'with a ...' as an object chip", () => {
    const chips = parsePrompt("a humanoid figure with a vintage television for a head");
    const object = chips.find((chip) => chip.kind === "object" && chip.value.startsWith("vintage"));
    expect(object?.value).toBe("vintage television for a head");
  });

  it("captures 'in a ...' as a setting chip", () => {
    const chips = parsePrompt("a small robot in a futuristic city");
    const setting = chips.find((chip) => chip.kind === "setting");
    expect(setting?.value).toBe("futuristic city");
  });

  it("captures apparel via 'wearing' clause", () => {
    const chips = parsePrompt("a humanoid figure wearing a yellow raincoat with wires");
    const apparel = chips.find((chip) => chip.kind === "apparel");
    expect(apparel?.value).toBe("raincoat");
  });

  it("returns chips sorted by start offset", () => {
    const chips = parsePrompt('a running dog chasing a lion in a train with "BANNER" overhead');
    for (let i = 1; i < chips.length; i += 1) {
      expect(chips[i].start).toBeGreaterThanOrEqual(chips[i - 1].start);
    }
  });

  it("does not produce overlapping chips", () => {
    const chips = parsePrompt(
      'A humanoid figure with a vintage television for a head, its green screen displaying "FLUX.2 Klein" in ASCII text'
    );
    for (let i = 0; i < chips.length; i += 1) {
      for (let j = i + 1; j < chips.length; j += 1) {
        const overlap = Math.max(chips[i].start, chips[j].start) < Math.min(chips[i].end, chips[j].end);
        expect(overlap).toBe(false);
      }
    }
  });

  it("skips subject when a color chip already occupies the span", () => {
    const chips = parsePrompt("A compact green robot mascot holding a tiny camera");
    expect(chips.some((chip) => chip.kind === "subject")).toBe(false);
    expect(chips.some((chip) => chip.kind === "color" && chip.value === "green")).toBe(true);
  });

  it("each chip exposes its substring exactly via start/end", () => {
    const prompt = 'A humanoid figure with a vintage television for a head, "FLUX.2 Klein" in ASCII text';
    for (const chip of parsePrompt(prompt)) {
      expect(prompt.slice(chip.start, chip.end)).toBe(chip.value);
    }
  });

  it("falls back to phrase chips when nothing else matches", () => {
    const chips = parsePrompt("orchid lotus tulip");
    expect(chips.some((chip) => chip.kind === "phrase")).toBe(true);
  });

  it("includes 3+ rewrite options for known kinds", () => {
    const chips = parsePrompt("a yellow raincoat");
    const color = chips.find((chip) => chip.kind === "color" && chip.value === "yellow");
    expect(color?.options.length).toBeGreaterThanOrEqual(3);
    expect(color?.options).toContain("yellow");
  });
});

describe("hydrateModelChips", () => {
  const prompt = "a running dog chasing a lion in a train";

  it("trusts valid spans returned by the model", () => {
    const chips = hydrateModelChips(prompt, [
      { kind: "subject", value: "running dog", start: 2, end: 13 },
      { kind: "object", value: "lion", start: 22, end: 26 }
    ]);
    expect(chips.map((chip) => chip.value)).toEqual(["running dog", "lion"]);
  });

  it("relocates chips when the model's offsets are wrong", () => {
    const chips = hydrateModelChips(prompt, [{ kind: "object", value: "lion", start: 0, end: 4 }]);
    expect(chips).toHaveLength(1);
    expect(chips[0]).toMatchObject({ value: "lion", start: 24, end: 28 });
  });

  it("locates spans case-insensitively", () => {
    const chips = hydrateModelChips(prompt, [{ kind: "subject", value: "Running Dog" }]);
    expect(chips[0]?.value).toBe("running dog");
  });

  it("trims leading articles from settings", () => {
    const chips = hydrateModelChips(prompt, [{ kind: "setting", value: "in a train", start: 29, end: 39 }]);
    expect(chips[0]?.value).toBe("train");
  });

  it("rejects chips with unknown kinds", () => {
    const chips = hydrateModelChips(prompt, [{ kind: "nonsense", value: "lion", start: 22, end: 26 }]);
    expect(chips).toEqual([]);
  });

  it("drops overlapping chips, keeping the first", () => {
    const chips = hydrateModelChips(prompt, [
      { kind: "subject", value: "running dog", start: 2, end: 13 },
      { kind: "action", value: "dog chasing", start: 10, end: 21 }
    ]);
    expect(chips.map((chip) => chip.value)).toEqual(["running dog"]);
  });

  it("ignores chips whose value cannot be found in the prompt", () => {
    const chips = hydrateModelChips(prompt, [{ kind: "object", value: "spaceship" }]);
    expect(chips).toEqual([]);
  });

  it("when offsets are missing, requires chips to arrive in prompt order (cursor advances)", () => {
    const chips = hydrateModelChips(prompt, [
      { kind: "setting", value: "train" },
      { kind: "subject", value: "running dog" }
    ]);
    expect(chips.map((chip) => chip.kind)).toEqual(["setting"]);
  });
});

describe("replaceChipValue", () => {
  it("substitutes the chip span", () => {
    const prompt = "a running dog chasing a lion";
    const [subject] = parsePrompt(prompt);
    const next = replaceChipValue(prompt, subject, "robot dog");
    expect(next).toBe("a robot dog chasing a lion");
  });
});

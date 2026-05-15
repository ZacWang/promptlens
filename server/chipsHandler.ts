import type { IncomingMessage, ServerResponse } from "node:http";
import { cleanString, parseModelJson, readConfig, readJsonBody, sendJson } from "./utils";

const systemPrompt =
  "You parse image-generation prompts into editable phrase chips. Return JSON only. " +
  'Schema: {"chips":[{"kind":"subject|action|object|color|text|style|apparel|detail|setting|phrase","value":"exact text from prompt","start":0,"end":0,"options":["rewrite 1"]}]}. ' +
  "Rules: values must be short editable spans from the original prompt; start/end are character offsets in the prompt; avoid overlapping chips; include 3-6 practical rewrite options per chip.";

const examples = [
  {
    prompt: "a running dog chasing a lion in a train",
    chips: [
      { kind: "subject", value: "running dog" },
      { kind: "action", value: "chasing" },
      { kind: "object", value: "lion" },
      { kind: "setting", value: "train" }
    ]
  },
  {
    prompt:
      'A humanoid figure with a vintage television for a head, its green screen displaying "FLUX.2 Klein" in ASCII text. Wearing a yellow raincoat with wires and components trailing from the TV set',
    chips: [
      { kind: "subject", value: "humanoid figure" },
      { kind: "object", value: "vintage television for a head" },
      { kind: "color", value: "green" },
      { kind: "text", value: "FLUX.2 Klein" },
      { kind: "style", value: "ASCII text" },
      { kind: "color", value: "yellow" },
      { kind: "apparel", value: "raincoat" },
      { kind: "detail", value: "wires and components" }
    ]
  }
];

export async function handleChips(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "method_not_allowed" });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const config = readConfig(body);
    const baseUrl = cleanString(config.textBaseUrl) || process.env.PROMPTLENS_LLM_BASE_URL;
    const model = cleanString(config.textModel) || process.env.PROMPTLENS_LLM_MODEL;
    const apiKey = cleanString(config.textApiKey) || process.env.PROMPTLENS_LLM_API_KEY;
    const responseFormat =
      typeof config.textJsonMode === "boolean"
        ? config.textJsonMode
        : process.env.PROMPTLENS_LLM_RESPONSE_FORMAT !== "false";

    if (!baseUrl || !model) {
      sendJson(res, 503, {
        error: "llm_parser_not_configured",
        required_env: ["PROMPTLENS_LLM_BASE_URL", "PROMPTLENS_LLM_MODEL"]
      });
      return;
    }

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      sendJson(res, 400, { error: "prompt_required" });
      return;
    }

    const controller = new AbortController();
    const timeout = Number(process.env.PROMPTLENS_LLM_TIMEOUT_MS ?? 15000);
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
      },
      body: JSON.stringify({
        model,
        temperature: Number(process.env.PROMPTLENS_LLM_TEMPERATURE ?? 0.1),
        ...(responseFormat ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify({ prompt, examples }) }
        ]
      })
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      sendJson(res, response.status, { error: "llm_request_failed", detail: await response.text() });
      return;
    }

    const data = (await response.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
    const content = data?.choices?.[0]?.message?.content;
    const parsed = parseModelJson(content);
    sendJson(res, 200, { source: "model", chips: Array.isArray(parsed.chips) ? parsed.chips : [] });
  } catch (error) {
    sendJson(res, 500, {
      error: "llm_parser_failed",
      detail: error instanceof Error ? error.message : "unknown error"
    });
  }
}

import type { IncomingMessage, ServerResponse } from "node:http";
import { cleanString, readConfig, readJsonBody, sendJson } from "./utils";

export async function handleImage(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "method_not_allowed" });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const config = readConfig(body);
    const baseUrl = cleanString(config.imageBaseUrl) || process.env.PROMPTLENS_IMAGE_BASE_URL;
    const model = cleanString(config.imageModel) || process.env.PROMPTLENS_IMAGE_MODEL;
    const apiKey = cleanString(config.imageApiKey) || process.env.PROMPTLENS_IMAGE_API_KEY;
    const prompt = cleanString(body.prompt);

    if (!baseUrl || !model) {
      sendJson(res, 503, {
        error: "image_service_not_configured",
        required_env: ["PROMPTLENS_IMAGE_BASE_URL", "PROMPTLENS_IMAGE_MODEL"]
      });
      return;
    }

    if (!prompt) {
      sendJson(res, 400, { error: "prompt_required" });
      return;
    }

    const controller = new AbortController();
    const timeout = Number(process.env.PROMPTLENS_IMAGE_TIMEOUT_MS ?? 120000);
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/images/generations`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
      },
      body: JSON.stringify({
        model,
        prompt,
        size: cleanString(body.size) || "1024x1024",
        n: Number(body.n ?? 1),
        response_format: cleanString(body.response_format) || "b64_json",
        seed: body.seed
      })
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    res.statusCode = response.status;
    res.setHeader("Content-Type", response.headers.get("content-type") || "application/json");
    res.end(text);
  } catch (error) {
    sendJson(res, 500, {
      error: "image_request_failed",
      detail: error instanceof Error ? error.message : "unknown error"
    });
  }
}

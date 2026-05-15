import type { IncomingMessage, ServerResponse } from "node:http";

export type RequestBody = Record<string, unknown> & {
  config?: Record<string, unknown>;
};

export function cleanString(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

export function readJsonBody(req: IncomingMessage): Promise<RequestBody> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => {
      data += chunk;
      if (data.length > 128_000) {
        reject(new Error("request_body_too_large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(data ? (JSON.parse(data) as RequestBody) : {});
      } catch {
        reject(new Error("invalid_json"));
      }
    });
    req.on("error", reject);
  });
}

export function parseModelJson(content: unknown): Record<string, unknown> {
  if (typeof content !== "string") return {};
  try {
    return JSON.parse(content) as Record<string, unknown>;
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    return match ? (JSON.parse(match[0]) as Record<string, unknown>) : {};
  }
}

export function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

export function readConfig(body: RequestBody): Record<string, unknown> {
  return typeof body.config === "object" && body.config ? body.config : {};
}

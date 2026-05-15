import type { ServiceConfig } from "../config";

export type ImageResponse = {
  data?: Array<{ b64_json?: string; file_path?: string; revised_prompt?: string }>;
  inference_time_s?: number;
};

export type ImageRequest = {
  prompt: string;
  size: string;
  seed: number;
  config: ServiceConfig;
  signal?: AbortSignal;
};

function b64ToImageUrl(b64: string) {
  return `data:image/jpeg;base64,${b64}`;
}

export async function requestImage({ prompt, size, seed, config, signal }: ImageRequest) {
  const startedAt = performance.now();
  const response = await fetch("/promptlens-api/image", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      size,
      n: 1,
      response_format: "b64_json",
      seed,
      config
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }

  const data = (await response.json()) as ImageResponse;
  const image = data.data?.[0]?.b64_json;
  if (!image) {
    throw new Error("No image returned");
  }

  return {
    imageUrl: b64ToImageUrl(image),
    latency: data.inference_time_s ?? (performance.now() - startedAt) / 1000
  };
}

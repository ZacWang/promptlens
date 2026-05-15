export type ServiceConfig = {
  imageBaseUrl: string;
  imageModel: string;
  imageApiKey: string;
  textBaseUrl: string;
  textModel: string;
  textApiKey: string;
  textJsonMode: boolean;
};

const configStorageKey = "promptlens-service-config-v1";

export const defaultImageBaseUrl = import.meta.env.VITE_PROMPTLENS_IMAGE_BASE_URL ?? "";
export const defaultImageModel = import.meta.env.VITE_PROMPTLENS_IMAGE_MODEL ?? "";

export const defaultServiceConfig: ServiceConfig = {
  imageBaseUrl: defaultImageBaseUrl,
  imageModel: defaultImageModel,
  imageApiKey: "",
  textBaseUrl: "",
  textModel: "",
  textApiKey: "",
  textJsonMode: true
};

export function loadServiceConfig(): ServiceConfig {
  try {
    const raw = window.localStorage.getItem(configStorageKey);
    if (!raw) return defaultServiceConfig;
    const saved = JSON.parse(raw) as Partial<ServiceConfig>;
    return {
      ...defaultServiceConfig,
      ...saved,
      textJsonMode:
        typeof saved.textJsonMode === "boolean" ? saved.textJsonMode : defaultServiceConfig.textJsonMode
    };
  } catch {
    return defaultServiceConfig;
  }
}

export function saveServiceConfig(config: ServiceConfig) {
  window.localStorage.setItem(configStorageKey, JSON.stringify(config));
}

export function shortModelName(value: string) {
  const parts = value.split("/");
  return parts[parts.length - 1] || value || "server default";
}

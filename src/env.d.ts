/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROMPTLENS_IMAGE_BASE_URL?: string;
  readonly VITE_PROMPTLENS_IMAGE_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

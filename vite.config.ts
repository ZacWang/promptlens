import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { promptLensApi } from "./server/plugin";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "PROMPTLENS_");
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  return {
    plugins: [react(), promptLensApi()],
    server: {
      host: "127.0.0.1",
      port: 5177
    }
  };
});

import type { Plugin } from "vite";
import { handleChips } from "./chipsHandler";
import { handleImage } from "./imageHandler";

export function promptLensApi(): Plugin {
  return {
    name: "promptlens-api",
    configureServer(server) {
      server.middlewares.use("/promptlens-api/image", (req, res) => {
        void handleImage(req, res);
      });
      server.middlewares.use("/promptlens-api/chips", (req, res) => {
        void handleChips(req, res);
      });
    }
  };
}

import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "niche-house-renovation",
    compatibilityDate: "2026-06-01",
    entrypoint,
    workersDev: true,
    previewUrls: false,
    assets: { runWorkerFirst: true, htmlHandling: "auto-trailing-slash" },
    env: { ASSETS: bindings.assets(), LOGIN_DIGESTS: bindings.secret() },
  },
});

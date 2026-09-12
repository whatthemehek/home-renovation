import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        kitchen: resolve(projectRoot, "index.html"),
        bathroom: resolve(projectRoot, "bathroom/index.html"),
        livingRoom: resolve(projectRoot, "living-room/index.html"),
      },
    },
  },
});

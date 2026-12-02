import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: { fs: { allow: [".", "../docs/assets/review-walkthrough.gif", "../docs/assets/rebuttalflow-features.png", "../docs/assets/rebuttalflow-features.excalidraw"] } },
  build: { license: { fileName: "third-party-licenses.txt" } },
});

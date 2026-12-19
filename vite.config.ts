import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { dstatusThemePlugin } from "dstatus/theme-vite";

export default defineConfig({
  base: "./",
  plugins: [react(), dstatusThemePlugin()],
  css: { postcss: {} },
  build: {
    outDir: "dist",
    minify: "terser",
    terserOptions: {compress:{passes:2},format:{comments:/@license/}},
    rollupOptions: { output: { chunkFileNames: "assets/[name].js" } },
    modulePreload: false,
    sourcemap: false,
  },
});

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from "@tailwindcss/vite"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import type { Plugin } from "vite"

function offlineApp(): Plugin {
  return {
    name: "our-little-world-offline",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const files = ["/index.html", "/manifest.webmanifest", "/app-icon.svg", "/apple-touch-icon.png", ...Object.keys(bundle).filter((name) => name.startsWith("assets/")).map((name) => `/${name}`)]
      const worker = readFileSync(new URL("./src/offline/service-worker.js", import.meta.url), "utf8")
      const fingerprint = createHash("sha256").update(files.join("|")).update(worker)
      for (const output of Object.values(bundle)) fingerprint.update(output.type === "chunk" ? output.code : output.source)
      this.emitFile({ type: "asset", fileName: "sw.js", source: worker.replace("__PRECACHE_MANIFEST__", JSON.stringify(files)).replace("__BUILD_VERSION__", fingerprint.digest("hex").slice(0, 16)) })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    offlineApp()
  ],
});

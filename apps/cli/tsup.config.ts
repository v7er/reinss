import { defineConfig } from "tsup";

// Bundle workspace and third-party code so dist/serve.js runs from a Tauri
// resource directory with no node_modules.
export default defineConfig({
  entry: ["src/main.ts", "src/serve.ts"],
  format: ["esm"],
  clean: true,
  noExternal: [/.*/],
  splitting: false,
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
});

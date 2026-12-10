import { defineConfig } from "vite"

// @docframes/journey reads process.env.NODE_ENV, which Next.js fills in and Vite does not
export default defineConfig(({ mode }) => ({ define: { "process.env.NODE_ENV": JSON.stringify(mode) }, esbuild: { jsx: "automatic" }, resolve: { dedupe: ["react", "react-dom", "three"] } }))

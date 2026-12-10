import type { NextConfig } from "next"

const config: NextConfig = {
  // Docframes packages ship TypeScript source; Next compiles them.
  transpilePackages: [
    "@docframes/content",
    "@docframes/diagram",
    "@docframes/flow",
    "@docframes/i18n",
    "@docframes/icons",
    "@docframes/journey",
    "@docframes/learn",
    "@docframes/motion",
    "@docframes/notebook",
    "@docframes/tokens",
    "@docframes/ui",
    "@docframes/video",
  ],
  serverExternalPackages: ["shiki"],
  async redirects() {
    return [{ source: "/", destination: "/vi", permanent: false }]
  },
}

export default config

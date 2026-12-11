import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://reins.20plus.app",
  integrations: [
    starlight({
      title: "Reins",
      description:
        "Local-first code intelligence: graph, surfaces, semantic diff, and the intent behind the code. CLI, MCP, desktop, and embeddable React components.",
      favicon: "/favicon.png",
      logo: {
        light: "./public/reins_white_320.png",
        dark: "./public/reins_black_320.png",
        replacesTitle: false,
      },
      customCss: ["./src/styles/starlight.css"],
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/v7er/reinss",
        },
      ],
      sidebar: [
        {
          label: "Start",
          items: [
            { label: "What is Reins", slug: "docs" },
            { label: "Install", slug: "docs/install" },
            { label: "Quickstart", slug: "docs/quickstart" },
            { label: "Desktop app", slug: "docs/desktop" },
          ],
        },
        {
          label: "Use",
          items: [
            { label: "CLI", slug: "docs/cli" },
            { label: "MCP for agents", slug: "docs/mcp" },
            { label: "Skills", slug: "docs/skills" },
            { label: "Knowledge", slug: "docs/knowledge" },
          ],
        },
        {
          label: "Build with Reins",
          items: [
            { label: "Embed React components", slug: "docs/embed" },
            { label: "Architecture", slug: "docs/architecture" },
            { label: "Downloads", slug: "docs/downloads" },
          ],
        },
      ],
      head: [
        {
          tag: "meta",
          attrs: { property: "og:image", content: "/og.png" },
        },
      ],
    }),
    react(),
  ],
});

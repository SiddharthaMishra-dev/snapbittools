import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import viteTsConfigPaths from "vite-tsconfig-paths";
import { fileURLToPath, URL } from "url";
import { nitro } from "nitro/vite";

import tailwindcss from "@tailwindcss/vite";
import { CANONICAL_TARGETS } from "./src/lib/seo.ts";
import { lastmodFor } from "./sitemap-lastmod.ts";

/** Paths that stay reachable but must not be advertised in sitemap.xml. */
const SITEMAP_EXCLUDED_PATHS = [...Object.keys(CANONICAL_TARGETS), "/privacy"];

/** Dev-only pages (e.g. /dev/icons). They 404 in production, so never prerender or list them. */
const DEV_ONLY_PATHS = ["/dev/icons"];

function prerenderPath(path: string) {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

const config = defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  worker: {
    format: "es",
  },
  optimizeDeps: {
    exclude: ["@imgly/background-removal", "onnxruntime-web"],
  },

  plugins: [
    devtools(),
    viteTsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tailwindcss(),
    tanstackStart({
      server: {
        build: {
          inlineCss: true,
        },
      },
      pages: [
        ...SITEMAP_EXCLUDED_PATHS.map((path) => ({
          path,
          sitemap: { exclude: true },
        })),
        // The file counter is read from Redis. A static homepage would keep the
        // count from the last build until the next deploy.
        // Not prerendered, so onSuccess below never sees it: set its lastmod here.
        { path: "/", prerender: { enabled: false }, sitemap: { lastmod: lastmodFor("/") } },
        ...DEV_ONLY_PATHS.map((path) => ({
          path,
          prerender: { enabled: false },
          sitemap: { exclude: true },
        })),
      ],
      prerender: {
        enabled: true,
        crawlLinks: true,
        // /privacy would follow the 301 and ship as 200. / is rendered per request.
        // /dev/* pages only exist in development.
        filter: (page) => {
          const path = prerenderPath(page.path);
          return path !== "/privacy" && path !== "/" && !path.startsWith("/dev/");
        },
        // Without a lastmod, TanStack writes the build date for every page on every deploy.
        // Use the date of the last commit that touched the page's route file instead.
        onSuccess: ({ page }) => {
          const lastmod = lastmodFor(prerenderPath(page.path));
          return lastmod ? { sitemap: { ...page.sitemap, lastmod } } : undefined;
        },
      },
      sitemap: {
        enabled: true,
        host: "https://snapbittools.com",
      },
    }),
    nitro({
      preset: "vercel",
      routeRules: {
        "/privacy": { redirect: { to: "/privacy-policy", status: 301 } },
      },
      // A config `hooks` object replaces the Vercel preset hook that fills in `{format}`.
      // A module appends instead, so the preset entry still resolves.
      modules: [
        {
          setup(nitroApp) {
            nitroApp.hooks.hook("compiled", async () => {
              const { readFile, writeFile } = await import("node:fs/promises");
              const { resolve } = await import("node:path");
              const configPath = resolve(nitroApp.options.output.dir, "config.json");
              const config = JSON.parse(await readFile(configPath, "utf8")) as {
                routes?: Array<{ src?: string; headers?: { Location?: string } }>;
              };
              let changed = false;
              for (const route of config.routes ?? []) {
                if (route.src === "/privacy" && route.headers?.Location === "/privacy-policy") {
                  route.src = "^/privacy$";
                  changed = true;
                }
              }
              if (changed) await writeFile(configPath, JSON.stringify(config, null, 2));
            });
          },
        },
      ],
    }),
    viteReact(),
  ],
});

export default config;

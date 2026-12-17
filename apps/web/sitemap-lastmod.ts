import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Sitemap <lastmod> from git history.
 *
 * TanStack Start writes the build date as <lastmod> for any page that has none, so every
 * deploy marked every page as changed. Here each URL gets the date of the last commit that
 * touched its route file instead.
 */

const APP_DIR = fileURLToPath(new URL(".", import.meta.url));
const ROUTES_DIR = resolve(APP_DIR, "src/routes");

function git(args: string[]): string {
  try {
    return execFileSync("git", args, {
      cwd: APP_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

let historyChecked = false;

/**
 * Vercel clones with limited depth, so files untouched in recent commits would have no
 * history. Fetch the full history once. Setting VERCEL_DEEP_CLONE=true in the project's
 * environment variables avoids the fetch.
 */
function ensureFullHistory() {
  if (historyChecked) return;
  historyChecked = true;
  if (git(["rev-parse", "--is-shallow-repository"]) !== "true") return;
  git(["fetch", "--unshallow", "--quiet"]);
  if (git(["rev-parse", "--is-shallow-repository"]) === "true") {
    console.warn(
      "[sitemap] Shallow git clone: <lastmod> may be wrong for older pages. " +
        "Set VERCEL_DEEP_CLONE=true in the Vercel project settings.",
    );
  }
}

/** URL path -> route file, following the flat file naming in src/routes. */
function routeFileFor(path: string): string | undefined {
  const slug = path.replace(/^\/+|\/+$/g, "");
  const candidates =
    slug === ""
      ? ["index.tsx"]
      : [`_wrap.${slug.replaceAll("/", ".")}.tsx`, `${slug.replaceAll("/", ".")}.tsx`];
  return candidates.map((file) => resolve(ROUTES_DIR, file)).find((file) => existsSync(file));
}

const cache = new Map<string, string | undefined>();

/** Date (YYYY-MM-DD) of the last commit touching the page's route file, if known. */
export function lastmodFor(path: string): string | undefined {
  if (cache.has(path)) return cache.get(path);
  ensureFullHistory();
  const file = routeFileFor(path);
  // %cI is the committer date in strict ISO 8601. A file that was never committed gives
  // nothing back, and TanStack then uses the build date, which is right for a new page.
  const date = file ? git(["log", "-1", "--format=%cI", "--", file]).slice(0, 10) : "";
  const result = date || undefined;
  cache.set(path, result);
  return result;
}

import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";

import { HERO_ICON_COLORS } from "@/components/HeroCategoryIcon";
import { TOOL_ICONS, TOOL_ICON_NAMES, ToolIcon, type IconPlay } from "@/components/icons/toolIcons";
import { tools } from "@/data/tools";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

/** Dev-only gallery for the custom tool icons. Returns 404 in production builds. */
export const Route = createFileRoute("/_wrap/dev/icons")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  head: () => ({ meta: [{ title: "Tool icons (dev)" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: IconGallery,
});

const SIZES = [16, 20, 24, 48];
const SQUIRCLE_PATH = "M50 0C88 0 100 12 100 50S88 100 50 100 0 88 0 50 12 0 50 0Z";

function IconGallery() {
  const [mode, setMode] = useState<IconPlay>("hover");
  // Changing the key remounts the icons, which replays "mount" animations.
  const [replay, setReplay] = useState(0);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 w-full">
      <h1 className="text-3xl font-bold text-theme-heading mb-2">Tool icons</h1>
      <p className="text-theme-muted mb-6 text-sm">
        Every icon in <code>src/components/icons/toolIcons.tsx</code>. Hover or focus a row to play its animation, or pick a mode.
      </p>

      <div className="flex flex-wrap gap-2 mb-10">
        {(["hover", "mount", "loop", "none"] as IconPlay[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setReplay((r) => r + 1);
            }}
            className={cn(m === mode ? tc.btnPrimary : tc.btnSecondary, "px-3 py-1.5 text-sm font-semibold")}
          >
            {m === "hover" ? "On hover" : m === "mount" ? "Play once" : m === "loop" ? "Loop" : "Static"}
          </button>
        ))}
        {mode === "mount" ? (
          <button type="button" onClick={() => setReplay((r) => r + 1)} className={cn(tc.btnSecondary, "px-3 py-1.5 text-sm")}>
            Replay
          </button>
        ) : null}
      </div>

      <div className="space-y-4" key={replay}>
        {TOOL_ICON_NAMES.map((name, i) => {
          const tool = tools.find((t) => t.slug === name);
          return (
            <div
              key={name}
              tabIndex={0}
              className="group grid grid-cols-1 md:grid-cols-[180px_1fr_1fr] items-center gap-6 p-5 rounded-xl border border-theme-border bg-theme-card outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <div>
                <p className="font-semibold text-theme-heading text-sm">{tool?.name ?? name}</p>
                <p className="text-xs text-theme-muted">{TOOL_ICONS[name].label}</p>
              </div>

              {/* At real UI sizes */}
              <div className="flex items-end gap-3 text-theme-heading">
                {SIZES.map((s) => (
                  <ToolIcon key={s} name={name} size={s} play={mode} />
                ))}
              </div>

              {/* In context: tool card tile and hero squircle */}
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-lg bg-linear-to-b from-brand-primary to-brand-hover ring-2 ring-brand-primary/80 shadow-lg flex items-center justify-center">
                  <ToolIcon name={name} className="text-white" size={24} play={mode} />
                </div>
                <div className="w-11 h-11 rounded-lg border border-theme-border flex items-center justify-center text-theme-heading">
                  <ToolIcon name={name} size={18} play={mode} />
                </div>
                <span className="relative inline-flex size-16 items-center justify-center">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
                    <path d={SQUIRCLE_PATH} fill={HERO_ICON_COLORS[i % HERO_ICON_COLORS.length]} />
                  </svg>
                  <ToolIcon name={name} className="relative text-white size-[55%]" play={mode} />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

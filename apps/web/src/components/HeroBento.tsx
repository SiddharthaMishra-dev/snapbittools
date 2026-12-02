import type { ReactNode } from "react";

import {
  IconArrowRight,
  IconCheck,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconLockFilled,
  IconPhotoFilled,
  IconPlant2,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { MotionConfig, motion } from "motion/react";

/**
 * Homepage bento: one tile per kind of tool, each with a small coded graphic.
 * Graphics are decorative (aria-hidden); the tile title and sentence carry the meaning.
 */

type Tile = {
  to: string;
  title: string;
  desc: string;
  art: ReactNode;
  className?: string;
};

const ease = [0.22, 1, 0.36, 1] as const;

/** Plays once when the grid scrolls into view. */
const inView = { initial: "hidden", whileInView: "shown", viewport: { once: true, amount: 0.4 } } as const;

const card = "rounded-xl border border-theme-border bg-theme-surface shadow-sm";

function Bar({ w, className = "" }: { w: number; className?: string }) {
  return <span className={`block h-1.5 rounded-full bg-theme-border ${className}`} style={{ width: w }} />;
}

/* ── Graphics ─────────────────────────────────────────── */

function CompressArt() {
  return (
    <motion.div {...inView} className={`${card} w-64 p-3`}>
      <div className="flex items-center gap-3">
        <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-brand-primary/10">
          <IconPhotoFilled size={18} className="text-brand-primary" />
        </span>
        <div className="min-w-0 flex-1 text-left leading-tight">
          <div className="text-[13px] font-medium text-theme-heading">beach.jpg</div>
          <div className="mt-0.5 text-xs tabular-nums text-theme-muted">4.2 MB → 612 KB</div>
        </div>
        <motion.span
          variants={{ hidden: { opacity: 0, scale: 0.9 }, shown: { opacity: 1, scale: 1 } }}
          transition={{ delay: 1.1, duration: 0.3, ease }}
          className="flex-none rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400"
        >
          −85%
        </motion.span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-theme-surface-muted">
        <motion.div
          variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
          transition={{ delay: 0.3, duration: 0.9, ease }}
          className="h-full origin-left rounded-full bg-brand-primary"
        />
      </div>
    </motion.div>
  );
}

function MergeArt() {
  return (
    <div className="relative h-36 w-44">
      <div className={`${card} absolute inset-x-3 top-3 h-32 -rotate-6`} />
      <div className={`${card} absolute inset-x-3 top-1.5 h-32 rotate-3`} />
      <div className={`${card} absolute inset-x-1 top-0 h-32 p-3 text-left`}>
        <div className="flex items-center gap-1.5">
          <IconFileTypePdf size={16} className="flex-none text-red-500" />
          <span className="text-[11px] text-theme-muted">report.pdf</span>
        </div>
        <div className="mt-2 text-[13px] font-medium leading-snug text-theme-heading">Q3 Report</div>
        <div className="mt-2.5 space-y-1.75">
          <Bar w={118} />
          <Bar w={96} />
          <Bar w={108} />
        </div>
      </div>
      <span className="absolute -right-4 bottom-3 -rotate-3 rounded-md bg-theme-heading px-2.5 py-1 text-[11px] font-medium text-theme-page shadow-md">
        3 files → 1
      </span>
    </div>
  );
}

function FormatArt() {
  const chip = "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium shadow-sm";
  const quiet = "border-theme-border bg-theme-surface";
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-2">
        <span className={`${chip} ${quiet} text-theme-body`}>
          <span className="size-1.5 rounded-full bg-amber-500" />
          PNG
        </span>
        <IconArrowRight size={14} className="text-theme-subtle" />
        <span className={`${chip} border-brand-primary bg-brand-primary text-white`}>
          <IconCheck size={12} stroke={3} />
          WebP
        </span>
      </div>
      <div className="flex items-center gap-2">
        {["JPEG", "AVIF", "HEIC"].map((label) => (
          <span key={label} className={`${chip} ${quiet} text-theme-muted`}>
            <span className="text-theme-subtle">#</span>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function BackgroundArt() {
  const checker = {
    backgroundColor: "var(--theme-surface)",
    backgroundImage: "conic-gradient(var(--theme-surface-muted) 25%, transparent 0 50%, var(--theme-surface-muted) 0 75%, transparent 0)",
    backgroundSize: "14px 14px",
  };
  return (
    <div className={`${card} relative h-32 w-48 overflow-hidden`}>
      <div className="absolute inset-y-0 left-0 w-1/2 bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900" />
      <div className="absolute inset-y-0 right-0 w-1/2" style={checker} />
      <IconPlant2
        size={72}
        stroke={1.5}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-700 dark:text-emerald-300"
      />
      <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white shadow" />
      <div className="absolute left-1/2 top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md">
        <span className="h-2.5 w-1 rounded-full border-x border-gray-400" />
      </div>
    </div>
  );
}

function JsonArt() {
  const key = "text-brand-primary";
  const str = "text-emerald-600 dark:text-emerald-400";
  const lit = "text-amber-600 dark:text-amber-400";
  return (
    <div className={`${card} w-60 overflow-hidden text-left`}>
      <div className="flex items-center justify-between border-b border-theme-border px-3 py-2">
        <span className="text-[11px] text-theme-muted">data.json</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
          <IconCheck size={10} stroke={3} />
          Valid
        </span>
      </div>
      <pre className="px-3 py-2.5 font-mono text-[12px] leading-[1.6] text-theme-body">
        {"{\n  "}
        <span className={key}>"name"</span>: <span className={str}>"snapbit"</span>
        {",\n  "}
        <span className={key}>"private"</span>: <span className={lit}>true</span>
        {",\n  "}
        <span className={key}>"uploads"</span>: <span className={lit}>0</span>
        {"\n}"}
      </pre>
    </div>
  );
}

function PrivacyArt() {
  return (
    <div className="flex flex-col items-center">
      <span className="mb-3 flex size-9 items-center justify-center rounded-full bg-brand-primary/10">
        <IconLockFilled size={18} className="text-brand-primary" />
      </span>
      <div className="whitespace-nowrap text-6xl font-semibold tracking-tight text-theme-heading">0 bytes</div>
      <div className="mt-2 text-sm text-theme-muted">sent to a server</div>
    </div>
  );
}

function OcrArt() {
  return (
    <div className="relative">
      <motion.div {...inView} className={`${card} relative w-44 overflow-hidden p-3 text-left`}>
        <div className="space-y-1.75">
          <Bar w={72} className="bg-theme-subtle/60" />
          <Bar w={128} />
          <Bar w={104} />
        </div>
        <div className="-mx-1 mt-2.5 rounded-sm px-1 py-0.5 ring-1 ring-brand-primary">
          <Bar w={140} className="bg-theme-subtle/70" />
        </div>
        <div className="mt-2.5 space-y-1.75">
          <Bar w={92} />
          <Bar w={116} />
        </div>
        <motion.div
          variants={{ hidden: { y: 0, opacity: 0 }, shown: { y: 104, opacity: [0, 1, 1, 0] } }}
          transition={{ delay: 0.3, duration: 1.4, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-brand-primary shadow-[0_0_8px_var(--brand-primary)]"
        />
      </motion.div>
      <span className="absolute -right-10 top-11.5 whitespace-nowrap rounded-md bg-theme-heading px-2.5 py-1 text-[11px] font-medium text-theme-page shadow-md">
        Total: $48.20
      </span>
    </div>
  );
}

function SheetArt() {
  const cols = ["A", "B", "C", "D"];
  const widths = [
    [34, 22, 28, 18],
    [26, 30, 20, 24],
    [38, 18, 26, 20],
  ];
  return (
    <div className="relative">
      <div className={`${card} w-56 overflow-hidden`}>
        <div className="grid grid-cols-[20px_repeat(4,1fr)] border-b border-theme-border bg-theme-surface-muted text-[10px] font-medium text-theme-muted">
          <span />
          {cols.map((c) => (
            <span
              key={c}
              className={`border-l border-theme-border py-1 text-center ${c === "C" ? "bg-brand-primary/10 text-brand-primary" : ""}`}
            >
              {c}
            </span>
          ))}
        </div>
        {widths.map((row, r) => (
          <div key={r} className="grid grid-cols-[20px_repeat(4,1fr)] border-b border-theme-border last:border-b-0">
            <span className="py-1.5 text-center text-[10px] text-theme-subtle">{r + 1}</span>
            {row.map((w, c) => (
              <span key={c} className={`flex items-center border-l border-theme-border px-1.5 py-2 ${c === 2 ? "bg-brand-primary/5" : ""}`}>
                <Bar w={w} />
              </span>
            ))}
          </div>
        ))}
      </div>
      <span className="absolute -bottom-3 -right-6 inline-flex items-center gap-1 rounded-full border border-theme-border bg-theme-surface px-2.5 py-1 text-[11px] font-medium text-theme-body shadow-sm">
        <IconFileSpreadsheet size={13} className="text-emerald-600 dark:text-emerald-400" />
        CSV → XLSX
      </span>
    </div>
  );
}

function DiffArt() {
  const line = "grid grid-cols-[14px_1fr] items-center gap-2 px-3 py-1 font-mono text-[12px]";
  return (
    <div className={`${card} w-60 overflow-hidden py-2 text-left`}>
      <div className={line}>
        <span />
        <Bar w={110} />
      </div>
      <div className={`${line} bg-red-500/10 text-red-700 dark:text-red-300`}>
        <span>−</span>
        <span>color: blue;</span>
      </div>
      <div className={`${line} bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`}>
        <span>+</span>
        <span>color: #2563eb;</span>
      </div>
      <div className={line}>
        <span />
        <Bar w={84} />
      </div>
    </div>
  );
}

/* ── Grid ─────────────────────────────────────────────── */

const tiles: Tile[] = [
  {
    to: "/image-compressor",
    title: "Compress images",
    desc: "Shrink JPG, PNG and WebP files without visible quality loss.",
    art: <CompressArt />,
  },
  {
    to: "/merge-pdf",
    title: "Merge & split PDFs",
    desc: "Combine, split and reorder pages in a few clicks.",
    art: <MergeArt />,
  },
  {
    to: "/image-format-converter",
    title: "Convert any format",
    desc: "Switch between PNG, JPEG, WebP and AVIF instantly.",
    art: <FormatArt />,
  },
  {
    to: "/image-background-remover",
    title: "Remove backgrounds",
    desc: "Cut out the subject with on-device AI and get a transparent PNG.",
    art: <BackgroundArt />,
  },
  {
    to: "/json-formatter",
    title: "Format JSON",
    desc: "Beautify, validate and minify JSON with clear error messages.",
    art: <JsonArt />,
  },
  {
    to: "/privacy-first-tools",
    title: "Private by design",
    desc: "Every tool runs in your browser. No uploads, no accounts.",
    art: <PrivacyArt />,
  },
  {
    to: "/image-to-text",
    title: "Image to text",
    desc: "Copy text from photos, scans and screenshots with on-device OCR.",
    art: <OcrArt />,
  },
  {
    to: "/csv-xlsx-converter",
    title: "CSV, JSON & Excel",
    desc: "Convert spreadsheets and data files in one step.",
    art: <SheetArt />,
  },
  {
    to: "/diff-checker",
    title: "Spot every change",
    desc: "Compare two texts or code snippets side by side.",
    art: <DiffArt />,
    className: "md:col-span-2 lg:col-span-1",
  },
];

export function HeroBento() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid w-full grid-cols-1 gap-2.5 text-left md:grid-cols-2 lg:grid-cols-3">
        {tiles.map((tile, index) => (
          <motion.div
            key={tile.to}
            className={tile.className}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, delay: (index % 3) * 0.1, ease }}
          >
            <Link
              to={tile.to}
              className="group flex h-full flex-col rounded-2xl bg-theme-surface-muted/70 p-5 no-underline ring-1 ring-transparent transition hover:ring-brand-primary/30"
            >
              <div aria-hidden="true" className="pointer-events-none flex h-44 md:h-52 select-none items-center justify-center">
                {tile.art}
              </div>
              <h3 className="mt-4 text-lg font-medium text-theme-heading">{tile.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-theme-muted">{tile.desc}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </MotionConfig>
  );
}

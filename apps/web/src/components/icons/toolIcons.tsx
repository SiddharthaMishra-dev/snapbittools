import type { CSSProperties, ReactNode, SVGProps } from "react";

/**
 * SnapBit's own icons for tools and tool categories: every icon lives in this one file.
 *
 * Each icon is a list of parts drawn on a 24×24 grid with a round 2px stroke in
 * `currentColor`, so icons inherit text colour and work in light and dark themes.
 * A part may carry an animation; the keyframes live in `tool-icons.css`.
 *
 * Adding an icon: add an entry to `TOOL_ICONS`, keyed by the tool's slug.
 *
 * Shared visual language:
 * - picture = rounded frame with a mountain and sun
 * - document = page with a folded top-right corner
 * - conversion = source top-left, result bottom-right, joined by a curved arrow
 */

/** Animations a part can play. See `tool-icons.css` for the keyframes. */
export type IconAnimation =
  /** Stroke draws itself from start to end. */
  | "draw"
  /** Grows from nothing with a small overshoot. */
  | "pop"
  /** Hidden line that sweeps from top to bottom, like a scanner. */
  | "sweep"
  /** Moves by (dx, dy) and back. */
  | "nudge"
  /** Slides in from (dx, dy) to its resting place. */
  | "enter"
  /** Moves to (dx, dy) and stays: for identical parts that swap places. */
  | "travel"
  /** Shrinks towards the icon's centre and springs back. */
  | "squeeze"
  /** Grows from `origin` and settles back. */
  | "grow"
  /** Grows and turns a quarter, for sparkles and plus signs. */
  | "twinkle"
  /** Hidden part that fades in, holds, and fades out. */
  | "reveal";

export type IconPart = {
  /** SVG path data on the 24×24 grid. */
  d: string;
  anim?: IconAnimation;
  /** Start delay in ms, for staggering parts. */
  delay?: number;
  /** Offset for "nudge", "enter" and "travel", in grid units. */
  dx?: number;
  dy?: number;
  /** Transform origin within the part's own box, e.g. "0% 100%" for bottom-left. */
  origin?: string;
  /** Filled shape instead of a stroked line. */
  fill?: boolean;
  /** Overrides the icon's stroke width for this part. */
  strokeWidth?: number;
};

export type ToolIconDefinition = {
  /** Accessible name, used when the icon is not decorative. */
  label: string;
  parts: IconPart[];
  /** Length of one play-through in ms. */
  duration?: number;
};

/** Rounded rectangle on the grid. */
function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
}

/** Circle as a path. */
function circle(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0`;
}

/** Page with a folded top-right corner of size `f`. Returns [outline, fold]. */
function page(x: number, y: number, w: number, h: number, f = 4, r = 2): [string, string] {
  return [
    `M${x + r} ${y}h${w - r - f}l${f} ${f}v${h - f - r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`,
    `M${x + w - f} ${y}v${f - 1}a1 1 0 0 0 1 1h${f - 1}`,
  ];
}

/** Four-point sparkle centred on (cx, cy) with radius r. */
function sparkle(cx: number, cy: number, r: number) {
  const k = r * 0.17;
  return `M${cx} ${cy - r}q${k} ${r - k} ${r} ${r}q-${r - k} ${k} -${r} ${r}q-${k} -${r - k} -${r} -${r}q${r - k} -${k} ${r} -${r}z`;
}

/** Curly brace, opening left (`{`) or right (`}`), spanning y 4–20 with its point at x. */
function brace(x: number, side: "left" | "right") {
  return side === "left"
    ? `M${x + 5} 4h-1a2 2 0 0 0 -2 2v4l-2 2l2 2v4a2 2 0 0 0 2 2h1`
    : `M${x - 5} 4h1a2 2 0 0 1 2 2v4l2 2l-2 2v4a2 2 0 0 1 -2 2h-1`;
}

/** A single round dot (a zero-length line with round caps). */
const dot = (x: number, y: number) => `M${x} ${y}h.01`;

const [docOutline, docFold] = page(5, 3, 14, 18);

/** Scan-frame corners used by the OCR and background icons. */
const scanCorners = ["M4 8v-2a2 2 0 0 1 2 -2h2", "M16 4h2a2 2 0 0 1 2 2v2", "M20 16v2a2 2 0 0 1 -2 2h-2", "M8 20h-2a2 2 0 0 1 -2 -2v-2"];

export const TOOL_ICONS = {
  // ─── Images ──────────────────────────────────────────────────────────────
  "image-to-base64": {
    label: "Image to Base64",
    duration: 1000,
    parts: [
      { d: roundedRect(3, 3, 18, 12, 2) },
      { d: "M4 14l4.5 -4.5l3 3l2 -2l3.5 3.5" },
      { d: dot(16.5, 7.5) },
      // Encoded output types itself out
      { d: "M3 19.5h4", anim: "pop", delay: 0 },
      { d: dot(10, 19.5), anim: "pop", delay: 120 },
      { d: "M13 19.5h3", anim: "pop", delay: 240 },
      { d: "M19 19.5h2", anim: "pop", delay: 360 },
    ],
  },
  "image-format-converter": {
    label: "Convert image format",
    duration: 1000,
    parts: [
      { d: roundedRect(3, 3, 8, 8, 2), anim: "pop" },
      { d: "M14 5h1.5a3 3 0 0 1 3 3v2", anim: "draw", delay: 150 },
      { d: "M16.5 8.5l2 2l2 -2", anim: "draw", delay: 150 },
      { d: "M10 19h-1.5a3 3 0 0 1 -3 -3v-2", anim: "draw", delay: 150 },
      { d: "M7.5 15.5l-2 -2l-2 2", anim: "draw", delay: 150 },
      { d: circle(17, 17, 4), anim: "pop", delay: 300 },
    ],
  },
  "image-compressor": {
    label: "Compress image",
    duration: 900,
    parts: [
      // Picture in the middle squeezes as the arrows push in
      { d: roundedRect(8, 8, 8, 8, 1.5), anim: "squeeze" },
      { d: "M8.5 14.5l2 -2l3 3", anim: "squeeze" },
      { d: dot(13.5, 11), anim: "squeeze" },
      // Four corner arrows pointing inwards
      { d: "M3.5 3.5l3 3", anim: "nudge", dx: 1.5, dy: 1.5 },
      { d: "M3.5 6.5h3v-3", anim: "nudge", dx: 1.5, dy: 1.5 },
      { d: "M20.5 3.5l-3 3", anim: "nudge", dx: -1.5, dy: 1.5 },
      { d: "M20.5 6.5h-3v-3", anim: "nudge", dx: -1.5, dy: 1.5 },
      { d: "M3.5 20.5l3 -3", anim: "nudge", dx: 1.5, dy: -1.5 },
      { d: "M3.5 17.5h3v3", anim: "nudge", dx: 1.5, dy: -1.5 },
      { d: "M20.5 20.5l-3 -3", anim: "nudge", dx: -1.5, dy: -1.5 },
      { d: "M20.5 17.5h-3v3", anim: "nudge", dx: -1.5, dy: -1.5 },
    ],
  },
  "image-background-remover": {
    label: "Remove background",
    duration: 1000,
    parts: [
      // Transparency checkerboard, only visible while animating
      { d: "M5.5 10h2v2h-2z", anim: "reveal", fill: true, delay: 150 },
      { d: "M16.5 10h2v2h-2z", anim: "reveal", fill: true, delay: 220 },
      { d: "M5.5 14h2v2h-2z", anim: "reveal", fill: true, delay: 290 },
      { d: "M16.5 14h2v2h-2z", anim: "reveal", fill: true, delay: 360 },
      { d: "M11 4.5h2v1.5h-2z", anim: "reveal", fill: true, delay: 80 },
      // Cut-out frame corners
      { d: "M4 9v-3a2 2 0 0 1 2 -2h3", anim: "draw" },
      { d: "M20 15v3a2 2 0 0 1 -2 2h-3", anim: "draw", delay: 120 },
      { d: "M9 20h-3a2 2 0 0 1 -2 -2v-3", anim: "draw", delay: 240 },
      // AI sparkle
      { d: sparkle(18, 5.5, 3), anim: "twinkle", strokeWidth: 1.5 },
      // Subject
      { d: circle(12, 10, 2.5) },
      { d: "M7.5 18.5a4.5 4.5 0 0 1 9 0" },
    ],
  },
  "image-to-text": {
    label: "Image to text",
    duration: 1100,
    parts: [
      ...scanCorners.map((d) => ({ d })),
      { d: "M8 9h8", anim: "draw", delay: 150 },
      { d: "M8 12h8", anim: "draw", delay: 300 },
      { d: "M8 15h5", anim: "draw", delay: 450 },
      { d: "M2 12h20", anim: "sweep", strokeWidth: 1.5 },
    ],
  },
  "image-cropper": {
    label: "Crop image",
    duration: 900,
    parts: [
      // The two crop handles close in, then settle
      { d: "M6 2v14a2 2 0 0 0 2 2h14", anim: "nudge", dx: 1.5, dy: -1.5 },
      { d: "M2 6h14a2 2 0 0 1 2 2v14", anim: "nudge", dx: -1.5, dy: 1.5 },
    ],
  },
  "image-resizer": {
    label: "Resize image",
    duration: 900,
    parts: [
      { d: "M3 9v-4a2 2 0 0 1 2 -2h4" },
      { d: "M15 3h4a2 2 0 0 1 2 2v4" },
      { d: "M21 15v4a2 2 0 0 1 -2 2h-4" },
      { d: roundedRect(3, 13, 8, 8, 1.5), anim: "grow", origin: "0% 100%" },
      { d: "M11 13l6 -6", anim: "nudge", dx: 1, dy: -1 },
      { d: "M13 7h4v4", anim: "nudge", dx: 1, dy: -1 },
    ],
  },
  "favicon-generator": {
    label: "Favicon",
    duration: 1000,
    parts: [
      { d: roundedRect(3, 4, 18, 16, 2) },
      { d: "M3 9h18" },
      { d: dot(6, 6.5), anim: "pop", delay: 0 },
      { d: dot(8.5, 6.5), anim: "pop", delay: 100 },
      { d: sparkle(12, 14.5, 3.5), anim: "twinkle", delay: 150 },
    ],
  },

  // ─── PDF ─────────────────────────────────────────────────────────────────
  "image-to-pdf": {
    label: "Image to PDF",
    duration: 900,
    parts: [
      { d: docOutline },
      { d: docFold },
      // Picture drops into the page
      { d: "M7 18l3.5 -3.5l2.5 2.5l1.5 -1.5l2.5 2.5", anim: "enter", dy: -5 },
      { d: dot(14, 11.5), anim: "enter", dy: -5, delay: 80 },
    ],
  },
  "merge-pdf": {
    label: "Merge PDF",
    duration: 1000,
    parts: [
      // Back page slides left, front page slides right, then they meet
      { d: "M5 16v-10a2 2 0 0 1 2 -2h6", anim: "nudge", dx: -2.5 },
      { d: "M9 9a2 2 0 0 1 2 -2h4l4 4v8a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2z", anim: "nudge", dx: 2.5 },
      { d: "M15 7v3a1 1 0 0 0 1 1h3", anim: "nudge", dx: 2.5 },
      // Text lines write themselves once the pages have merged
      { d: "M12 14.5h4", anim: "draw", delay: 450 },
      { d: "M12 17.5h2.5", anim: "draw", delay: 600 },
    ],
  },
  "split-pdf": {
    label: "Split PDF",
    duration: 900,
    parts: [
      { d: "M5 10v-5a2 2 0 0 1 2 -2h7l5 5v2", anim: "nudge", dy: -1.5 },
      { d: "M14 3v4a1 1 0 0 0 1 1h4", anim: "nudge", dy: -1.5 },
      { d: "M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-5", anim: "nudge", dy: 1.5 },
      { d: "M3 12h2", anim: "pop", delay: 0 },
      { d: "M8 12h2", anim: "pop", delay: 80 },
      { d: "M14 12h2", anim: "pop", delay: 160 },
      { d: "M19 12h2", anim: "pop", delay: 240 },
    ],
  },
  "reorder-pdf": {
    label: "Reorder PDF pages",
    duration: 1000,
    parts: [
      // Two identical pages trade places along the arrow
      { d: roundedRect(3, 10, 7, 11, 1.5), anim: "travel", dx: 11 },
      { d: "M5.5 14h2", anim: "travel", dx: 11 },
      { d: roundedRect(14, 10, 7, 11, 1.5), anim: "travel", dx: -11 },
      { d: "M16.5 14h2", anim: "travel", dx: -11 },
      { d: "M6.5 6.5c1.5 -3 9.5 -3 11 0", anim: "draw" },
      { d: "M15.5 6l2 .5l.5 -2", anim: "draw" },
    ],
  },
  "pdf-to-jpg": {
    label: "PDF to JPG",
    duration: 1000,
    parts: [
      ...page(3, 3, 8, 10, 3, 1.5).map((d) => ({ d })),
      { d: "M13.5 5h1.5a3 3 0 0 1 3 3v2.5", anim: "draw" },
      { d: "M16.5 9l2 2l2 -2", anim: "draw" },
      { d: roundedRect(10, 14, 11, 7, 1.5), anim: "pop", delay: 350 },
      { d: "M10.5 20.5l3 -3l2 2l1.5 -1.5l3.5 3.5", anim: "pop", delay: 350 },
      { d: dot(17.5, 16.5), anim: "pop", delay: 350 },
    ],
  },
  "pdf-extract-images": {
    label: "Extract images from PDF",
    duration: 900,
    parts: [
      { d: "M8 21h-1a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l4 4v3" },
      { d: "M14 3v3a1 1 0 0 0 1 1h3" },
      // Picture slides out of the page
      { d: roundedRect(11, 12, 10, 9, 1.5), anim: "enter", dx: -3, dy: -3 },
      { d: "M11.5 19.5l3 -3l4 4", anim: "enter", dx: -3, dy: -3 },
      { d: dot(17.5, 15.5), anim: "enter", dx: -3, dy: -3 },
    ],
  },
  "pdf-compressor": {
    label: "Compress PDF",
    duration: 900,
    parts: [
      ...page(7.5, 3, 9, 18, 3, 1.5).map((d) => ({ d, anim: "squeeze" as const })),
      { d: "M10 13h4", anim: "squeeze" },
      { d: "M10 16.5h2.5", anim: "squeeze" },
      // Arrows push in from both sides
      { d: "M1.5 12h3", anim: "nudge", dx: 1.5 },
      { d: "M3 10l2 2l-2 2", anim: "nudge", dx: 1.5 },
      { d: "M22.5 12h-3", anim: "nudge", dx: -1.5 },
      { d: "M21 10l-2 2l2 2", anim: "nudge", dx: -1.5 },
    ],
  },

  // ─── Data ────────────────────────────────────────────────────────────────
  "base64-to-file": {
    label: "Base64 to file",
    duration: 1000,
    parts: [
      { d: docOutline },
      { d: docFold },
      { d: "M8.5 12h3", anim: "pop", delay: 0 },
      { d: dot(15, 12), anim: "pop", delay: 100 },
      { d: dot(8.5, 16), anim: "pop", delay: 200 },
      { d: "M11.5 16h4", anim: "pop", delay: 300 },
    ],
  },
  "json-formatter": {
    label: "Format JSON",
    duration: 1000,
    parts: [
      { d: brace(3, "left"), anim: "nudge", dx: -1.5 },
      { d: brace(21, "right"), anim: "nudge", dx: 1.5 },
      { d: "M9.5 9h3", anim: "draw", delay: 200 },
      { d: "M11 12h3.5", anim: "draw", delay: 320 },
      { d: "M9.5 15h4", anim: "draw", delay: 440 },
    ],
  },
  "csv-xlsx-converter": {
    label: "CSV and Excel",
    duration: 1000,
    parts: [
      { d: roundedRect(3, 4, 18, 16, 2) },
      { d: "M3 9.5h18", anim: "draw", delay: 0 },
      { d: "M3 14.5h18", anim: "draw", delay: 150 },
      { d: "M9 4v16", anim: "draw", delay: 300 },
    ],
  },
  "json-to-csv": {
    label: "JSON to CSV",
    duration: 1000,
    parts: [
      { d: brace(2, "left"), anim: "nudge", dx: 1.5 },
      { d: roundedRect(10, 4, 11, 16, 2) },
      { d: "M10 9.5h11", anim: "draw", delay: 250 },
      { d: "M10 14.5h11", anim: "draw", delay: 400 },
      { d: "M15.5 4v16", anim: "draw", delay: 550 },
    ],
  },
  "csv-to-json": {
    label: "CSV to JSON",
    duration: 1000,
    parts: [
      { d: roundedRect(3, 4, 11, 16, 2) },
      { d: "M3 9.5h11" },
      { d: "M3 14.5h11" },
      { d: "M8.5 4v16" },
      { d: brace(22, "right"), anim: "enter", dx: -3, delay: 150 },
    ],
  },
  "hash-generator": {
    label: "Hash",
    duration: 900,
    parts: [
      // The four strokes shuffle like characters being scrambled
      { d: "M10 4l-2 16", anim: "nudge", dy: -1.5 },
      { d: "M16 4l-2 16", anim: "nudge", dy: 1.5 },
      { d: "M5 9h15", anim: "nudge", dx: 1.5 },
      { d: "M4 15h15", anim: "nudge", dx: -1.5 },
    ],
  },
  "curl-runner": {
    label: "cURL",
    duration: 1000,
    parts: [
      { d: roundedRect(2, 4, 20, 16, 2) },
      // Prompt chevron nudges forward, then the cursor blinks in
      { d: "M6 9l3 3l-3 3", anim: "nudge", dx: 1 },
      { d: "M12 15h5", anim: "draw", delay: 250 },
    ],
  },
  "html-minifier": {
    label: "Minify HTML",
    duration: 900,
    parts: [
      { d: "M8 7l-5 5l5 5", anim: "nudge", dx: 2 },
      { d: "M16 7l5 5l-5 5", anim: "nudge", dx: -2 },
      { d: "M14 4l-4 16", anim: "squeeze" },
    ],
  },

  // ─── Utility ─────────────────────────────────────────────────────────────
  "qr-code-generator": {
    label: "QR code",
    duration: 1100,
    parts: [
      // Finder squares in three corners
      { d: roundedRect(4, 4, 5, 5, 1), anim: "pop" },
      { d: roundedRect(15, 4, 5, 5, 1), anim: "pop", delay: 60 },
      { d: roundedRect(4, 15, 5, 5, 1), anim: "pop", delay: 120 },
      // Data modules appear as the scan line passes
      { d: dot(12.5, 4.5), anim: "pop", delay: 180 },
      { d: dot(12.5, 8), anim: "pop", delay: 260 },
      { d: dot(4.5, 12.5), anim: "pop", delay: 360 },
      { d: dot(8, 12.5), anim: "pop", delay: 380 },
      { d: dot(12.5, 12.5), anim: "pop", delay: 400 },
      { d: "M16 12.5h3.5", anim: "pop", delay: 420 },
      { d: "M15.5 16v3.5", anim: "pop", delay: 520 },
      { d: "M12.5 16v3.5", anim: "pop", delay: 540 },
      { d: dot(19.5, 16), anim: "pop", delay: 560 },
      { d: dot(19.5, 19.5), anim: "pop", delay: 640 },
      // Scan line, only visible while animating
      { d: "M2 12h20", anim: "sweep", strokeWidth: 1.5 },
    ],
  },
  "bulk-file-renamer": {
    label: "Rename files",
    duration: 1000,
    parts: [
      { d: roundedRect(3, 3.5, 4, 4, 1) },
      { d: roundedRect(3, 10, 4, 4, 1) },
      { d: roundedRect(3, 16.5, 4, 4, 1) },
      { d: "M10.5 5.5h10.5", anim: "draw", delay: 0 },
      { d: "M10.5 12h8", anim: "draw", delay: 150 },
      { d: "M10.5 18.5h9.5", anim: "draw", delay: 300 },
    ],
  },
  "color-palette-generator": {
    label: "Color palette",
    duration: 900,
    parts: [
      { d: circle(7.5, 7.5, 3.75), fill: true, anim: "pop", delay: 0 },
      { d: circle(16.5, 7.5, 2.75), anim: "pop", delay: 100 },
      { d: circle(16.5, 16.5, 3.75), fill: true, anim: "pop", delay: 200 },
      { d: circle(7.5, 16.5, 2.75), anim: "pop", delay: 300 },
    ],
  },
  "word-counter": {
    label: "Word count",
    duration: 1000,
    parts: [
      { d: "M3 6h18", anim: "draw", delay: 0 },
      { d: "M3 11h12", anim: "draw", delay: 120 },
      { d: "M3 16h7", anim: "draw", delay: 240 },
      // Tally marks count up
      { d: "M14 15v5", anim: "pop", delay: 360 },
      { d: "M17.5 15v5", anim: "pop", delay: 460 },
      { d: "M21 15v5", anim: "pop", delay: 560 },
    ],
  },
  "diff-checker": {
    label: "Compare text",
    duration: 900,
    parts: [
      { d: roundedRect(3, 4, 8, 16, 1.5), anim: "nudge", dx: -1 },
      { d: "M5.5 12h3", anim: "pop", delay: 250 },
      { d: roundedRect(13, 4, 8, 16, 1.5), anim: "nudge", dx: 1 },
      { d: "M17 10.5v3", anim: "pop", delay: 350 },
      { d: "M15.5 12h3", anim: "pop", delay: 350 },
    ],
  },
  "lorem-ipsum-generator": {
    label: "Placeholder text",
    duration: 1000,
    parts: [
      // Pilcrow (¶), the paragraph mark
      { d: "M19 4h-9.5a4.5 4.5 0 0 0 0 9h3.5", anim: "draw" },
      { d: "M13 4v16", anim: "draw", delay: 200 },
      { d: "M17 4v16", anim: "draw", delay: 320 },
    ],
  },

  // ─── Categories ──────────────────────────────────────────────────────────
  "category-images": {
    label: "Image tools",
    duration: 900,
    parts: [
      { d: roundedRect(3, 4, 18, 16, 2) },
      { d: "M3.5 18l5 -5l4 4l2 -2l5.5 5", anim: "draw" },
      { d: dot(15.5, 9), anim: "pop", delay: 300 },
    ],
  },
  "category-pdf": {
    label: "PDF tools",
    duration: 900,
    parts: [{ d: docOutline }, { d: docFold }, { d: "M9 13h6", anim: "draw", delay: 100 }, { d: "M9 17h4", anim: "draw", delay: 250 }],
  },
  "category-data": {
    label: "Data tools",
    duration: 900,
    parts: [
      { d: "M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0" },
      { d: "M4 6v12a8 3 0 0 0 16 0v-12" },
      { d: "M4 12a8 3 0 0 0 16 0", anim: "draw", delay: 100 },
    ],
  },
  "category-utility": {
    label: "Utility tools",
    duration: 900,
    parts: [
      { d: roundedRect(4, 4, 6, 6, 1.5), anim: "pop", delay: 0 },
      { d: circle(17, 7, 3), anim: "pop", delay: 100 },
      { d: roundedRect(4, 14, 6, 6, 1.5), anim: "pop", delay: 200 },
      { d: "M17 14v6", anim: "twinkle", delay: 300 },
      { d: "M14 17h6", anim: "twinkle", delay: 300 },
    ],
  },

  // ─── Other ───────────────────────────────────────────────────────────────
  privacy: {
    label: "Private",
    duration: 900,
    parts: [
      { d: roundedRect(5, 11, 14, 10, 2) },
      { d: "M8 11v-4a4 4 0 1 1 8 0v4", anim: "nudge", dy: -1.5 },
      { d: "M12 15v2", anim: "pop", delay: 250 },
    ],
  },
} satisfies Record<string, ToolIconDefinition>;

export type ToolIconName = keyof typeof TOOL_ICONS;

export const TOOL_ICON_NAMES = Object.keys(TOOL_ICONS) as ToolIconName[];

/** When the animation plays. */
export type IconPlay =
  /** On hover or keyboard focus of the icon or its nearest `.group` ancestor. */
  | "hover"
  /** Once, when the icon first appears. */
  | "mount"
  /** Continuously. Use sparingly. */
  | "loop"
  /** Never. */
  | "none";

export type ToolIconProps = Omit<SVGProps<SVGSVGElement>, "stroke" | "ref" | "name"> & {
  /** Width and height. Numbers are pixels. */
  size?: number | string;
  /** Line width on the 24×24 grid. */
  stroke?: number | string;
  play?: IconPlay;
  /** Gives the icon an accessible name. Without it the icon is decorative. */
  title?: string;
};

export function ToolIcon({
  name,
  size = 24,
  stroke = 2,
  play = "hover",
  title,
  className,
  style,
  ...rest
}: ToolIconProps & { name: ToolIconName }) {
  const icon: ToolIconDefinition = TOOL_ICONS[name];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ? `ti ${className}` : "ti"}
      data-play={play}
      style={{ "--ti-dur": `${icon.duration ?? 900}ms`, ...style } as CSSProperties}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {icon.parts.map((part, i) => (
        <path
          key={i}
          d={part.d}
          className="ti-part"
          data-anim={part.anim}
          pathLength={part.anim === "draw" ? 1 : undefined}
          fill={part.fill ? "currentColor" : undefined}
          stroke={part.fill ? "none" : undefined}
          strokeWidth={part.strokeWidth}
          opacity={part.anim === "sweep" || part.anim === "reveal" ? 0 : undefined}
          style={partStyle(part)}
        />
      ))}
    </svg>
  );
}

function partStyle(part: IconPart): CSSProperties | undefined {
  if (!part.delay && !part.dx && !part.dy && !part.origin) return undefined;
  return {
    "--ti-delay": part.delay ? `${part.delay}ms` : undefined,
    "--ti-dx": part.dx ? `${part.dx}px` : undefined,
    "--ti-dy": part.dy ? `${part.dy}px` : undefined,
    transformOrigin: part.origin,
  } as CSSProperties;
}

export type ToolIconComponent = (props: ToolIconProps) => ReactNode;

/**
 * Returns a component with the same props as a Tabler icon (`size`, `stroke`,
 * `className`), so it can replace one at existing call sites.
 */
export function toolIcon(name: ToolIconName): ToolIconComponent {
  const Component = (props: ToolIconProps) => <ToolIcon name={name} {...props} />;
  Component.displayName = `ToolIcon(${name})`;
  return Component;
}

/** Resting outline of an icon as stroke paths only (no hidden or filled parts), e.g. for the hero morph. */
export function toolIconPaths(name: ToolIconName): string[] {
  const icon: ToolIconDefinition = TOOL_ICONS[name];
  return icon.parts.filter((p) => p.anim !== "sweep" && p.anim !== "reveal" && !p.fill).map((p) => p.d);
}

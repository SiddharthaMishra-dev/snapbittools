import QRCode from "qrcode";

import { normalizeHex } from "./favicon";

/* ------------------------------------------------------------------ */
/* Content payloads                                                    */
/* ------------------------------------------------------------------ */

export type QrContentType = "url" | "text" | "wifi" | "email" | "phone" | "sms" | "vcard";

export type WifiEncryption = "WPA" | "WEP" | "nopass";

export type QrContent =
  | { type: "url"; url: string }
  | { type: "text"; text: string }
  | { type: "wifi"; ssid: string; password: string; encryption: WifiEncryption; hidden: boolean }
  | { type: "email"; to: string; subject: string; body: string }
  | { type: "phone"; phone: string }
  | { type: "sms"; phone: string; message: string }
  | {
      type: "vcard";
      firstName: string;
      lastName: string;
      phone: string;
      email: string;
      company: string;
      title: string;
      url: string;
    };

/** Adds https:// when the user typed a bare domain like "example.com". */
export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Wi-Fi QR fields must escape \ ; , : and " with a backslash. */
export function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

/** vCard text values escape backslash, comma, semicolon, and newlines. */
export function escapeVcard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function cleanPhone(phone: string): string {
  return phone.replace(/[^\d+*#]/g, "");
}

/** Builds the exact string that gets encoded. Returns "" when there is nothing to encode yet. */
export function buildPayload(content: QrContent): string {
  switch (content.type) {
    case "url":
      return normalizeUrl(content.url);
    case "text":
      return content.text;
    case "wifi": {
      if (!content.ssid) return "";
      const parts = [`T:${content.encryption}`, `S:${escapeWifi(content.ssid)}`];
      if (content.encryption !== "nopass") parts.push(`P:${escapeWifi(content.password)}`);
      if (content.hidden) parts.push("H:true");
      return `WIFI:${parts.join(";")};;`;
    }
    case "email": {
      const to = content.to.trim();
      if (!to) return "";
      const params = new URLSearchParams();
      if (content.subject) params.set("subject", content.subject);
      if (content.body) params.set("body", content.body);
      // URLSearchParams encodes spaces as "+", which mail apps show literally.
      const query = params.toString().replace(/\+/g, "%20");
      return `mailto:${to}${query ? `?${query}` : ""}`;
    }
    case "phone": {
      const phone = cleanPhone(content.phone);
      return phone ? `tel:${phone}` : "";
    }
    case "sms": {
      const phone = cleanPhone(content.phone);
      if (!phone) return "";
      return `SMSTO:${phone}:${content.message}`;
    }
    case "vcard": {
      const first = content.firstName.trim();
      const last = content.lastName.trim();
      const fullName = [first, last].filter(Boolean).join(" ");
      if (!fullName && !content.phone.trim() && !content.email.trim()) return "";
      const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${escapeVcard(last)};${escapeVcard(first)};;;`, `FN:${escapeVcard(fullName)}`];
      if (content.company.trim()) lines.push(`ORG:${escapeVcard(content.company.trim())}`);
      if (content.title.trim()) lines.push(`TITLE:${escapeVcard(content.title.trim())}`);
      if (content.phone.trim()) lines.push(`TEL;TYPE=CELL:${cleanPhone(content.phone)}`);
      if (content.email.trim()) lines.push(`EMAIL:${content.email.trim()}`);
      if (content.url.trim()) lines.push(`URL:${normalizeUrl(content.url)}`);
      lines.push("END:VCARD");
      return lines.join("\r\n");
    }
  }
}

/* ------------------------------------------------------------------ */
/* Matrix                                                              */
/* ------------------------------------------------------------------ */

export type ErrorCorrection = "L" | "M" | "Q" | "H";

export type QrMatrix = {
  size: number;
  version: number;
  isDark: (row: number, col: number) => boolean;
};

/** Encodes text into a module grid. Throws a readable error when the text does not fit. */
export function createMatrix(text: string, errorCorrection: ErrorCorrection): QrMatrix {
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: errorCorrection });
    const { size } = qr.modules;
    return { size, version: qr.version, isDark: (row, col) => qr.modules.get(row, col) === 1 };
  } catch {
    throw new Error(
      errorCorrection === "L"
        ? "This is too much content for one QR code. Shorten it."
        : "This is too much content for one QR code. Shorten it or lower the error correction.",
    );
  }
}

/* ------------------------------------------------------------------ */
/* SVG rendering                                                       */
/* ------------------------------------------------------------------ */

export type DotStyle = "square" | "rounded" | "dots";
export type EyeStyle = "square" | "rounded" | "circle";

export type QrLogo = {
  /** A data: URL so the SVG stays self-contained. */
  href: string;
  /** Logo width as a fraction of the code width (without the quiet zone). */
  scale: number;
  /** Remove dots behind the logo and draw a plate under it. */
  clearBehind: boolean;
};

export type QrStyle = {
  foreground: string;
  /** null = transparent */
  background: string | null;
  dotStyle: DotStyle;
  eyeStyle: EyeStyle;
  /** Quiet zone in modules. */
  margin: number;
};

export const MIN_MARGIN = 2;
export const MAX_LOGO_SCALE = 0.3;

const FINDER = 7;

function isInFinder(row: number, col: number, size: number): boolean {
  const nearTop = row < FINDER;
  const nearLeft = col < FINDER;
  const nearRight = col >= size - FINDER;
  const nearBottom = row >= size - FINDER;
  return (nearTop && nearLeft) || (nearTop && nearRight) || (nearBottom && nearLeft);
}

/**
 * Top-left corners of the 5x5 alignment patterns (ISO 18004 Annex E).
 * They are drawn as solid shapes rather than styled dots, because decoders
 * rely on them to correct perspective and fail more often when they are dotted.
 */
export function alignmentOrigins(version: number): [number, number][] {
  if (version < 2) return [];
  const size = 17 + 4 * version;
  const count = Math.floor(version / 7) + 2;
  const step = size === 145 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2;
  const centers = [size - 7];
  for (let i = 1; i < count - 1; i++) centers.push(centers[i - 1] - step);
  centers.push(6);
  centers.reverse();

  const origins: [number, number][] = [];
  const last = centers.length - 1;
  for (let i = 0; i <= last; i++) {
    for (let j = 0; j <= last; j++) {
      // These three overlap the finder patterns.
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      origins.push([centers[i] - 2, centers[j] - 2]);
    }
  }
  return origins;
}

type Box = { start: number; end: number };

function overlapsBox(row: number, col: number, span: number, box: Box | null): boolean {
  return box !== null && row < box.end && row + span > box.start && col < box.end && col + span > box.start;
}

/** Alignment patterns not hidden under the logo. */
function visibleAlignments(version: number, cleared: Box | null): [number, number][] {
  return alignmentOrigins(version).filter(([row, col]) => !overlapsBox(row, col, 5, cleared));
}

/** Module-space box cleared for the logo, or null. */
export function logoBox(size: number, logo: QrLogo | null): { start: number; end: number; inner: number } | null {
  if (!logo) return null;
  const scale = Math.min(Math.max(logo.scale, 0), MAX_LOGO_SCALE);
  const inner = size * scale;
  // Snap the cleared area to whole modules so no dot is cut in half.
  const pad = logo.clearBehind ? 1 : 0;
  const start = Math.floor((size - inner) / 2) - pad;
  const end = Math.ceil((size + inner) / 2) + pad;
  return { start, end, inner };
}

const n = (v: number) => Number(v.toFixed(3)).toString();

function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  if (rr <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
  return (
    `M${n(x + rr)} ${n(y)}h${n(w - 2 * rr)}a${n(rr)} ${n(rr)} 0 0 1 ${n(rr)} ${n(rr)}` +
    `v${n(h - 2 * rr)}a${n(rr)} ${n(rr)} 0 0 1 ${n(-rr)} ${n(rr)}` +
    `h${n(-(w - 2 * rr))}a${n(rr)} ${n(rr)} 0 0 1 ${n(-rr)} ${n(-rr)}` +
    `v${n(-(h - 2 * rr))}a${n(rr)} ${n(rr)} 0 0 1 ${n(rr)} ${n(-rr)}Z`
  );
}

/** A circle drawn as two arcs, so it can share one <path> with everything else. */
function circle(cx: number, cy: number, r: number): string {
  return `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
}

/** A unit module with each corner rounded only where it does not touch a neighbour. */
function blobModule(x: number, y: number, tl: boolean, tr: boolean, br: boolean, bl: boolean): string {
  const r = 0.5;
  let d = `M${x + (tl ? r : 0)} ${y}`;
  d += `H${x + 1 - (tr ? r : 0)}`;
  if (tr) d += `A${r} ${r} 0 0 1 ${x + 1} ${y + r}`;
  d += `V${y + 1 - (br ? r : 0)}`;
  if (br) d += `A${r} ${r} 0 0 1 ${x + 1 - r} ${y + 1}`;
  d += `H${x + (bl ? r : 0)}`;
  if (bl) d += `A${r} ${r} 0 0 1 ${x} ${y + 1 - r}`;
  d += `V${y + (tl ? r : 0)}`;
  if (tl) d += `A${r} ${r} 0 0 1 ${x + r} ${y}`;
  return `${d}Z`;
}

function dataPath(matrix: QrMatrix, style: Pick<QrStyle, "dotStyle">, cleared: Box | null): string {
  const { size } = matrix;
  const alignments = visibleAlignments(matrix.version, cleared);
  const inAlignment = (row: number, col: number) =>
    alignments.some(([r, c]) => row >= r && row < r + 5 && col >= c && col < c + 5);
  const skip = (row: number, col: number) =>
    isInFinder(row, col, size) || overlapsBox(row, col, 1, cleared) || inAlignment(row, col);
  const on = (row: number, col: number) =>
    row >= 0 && col >= 0 && row < size && col < size && !skip(row, col) && matrix.isDark(row, col);

  const parts: string[] = [];

  if (style.dotStyle === "square") {
    // Merge horizontal runs into one rectangle each: smaller file, no hairline seams.
    for (let row = 0; row < size; row++) {
      let col = 0;
      while (col < size) {
        if (!on(row, col)) {
          col++;
          continue;
        }
        const start = col;
        while (col < size && on(row, col)) col++;
        parts.push(`M${start} ${row}h${col - start}v1h${start - col}Z`);
      }
    }
    return parts.join("");
  }

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (!on(row, col)) continue;
      if (style.dotStyle === "dots") {
        parts.push(circle(col + 0.5, row + 0.5, 0.45));
      } else {
        const up = on(row - 1, col);
        const down = on(row + 1, col);
        const left = on(row, col - 1);
        const right = on(row, col + 1);
        parts.push(blobModule(col, row, !up && !left, !up && !right, !down && !right, !down && !left));
      }
    }
  }
  return parts.join("");
}

function eyePaths(matrix: QrMatrix, eyeStyle: EyeStyle, cleared: Box | null): { outer: string; inner: string } {
  const { size } = matrix;
  const corners: [number, number][] = [
    [0, 0],
    [size - FINDER, 0],
    [0, size - FINDER],
  ];
  let outer = "";
  let inner = "";
  for (const [x, y] of corners) {
    if (eyeStyle === "circle") {
      outer += circle(x + 3.5, y + 3.5, 3.5) + circle(x + 3.5, y + 3.5, 2.5);
      inner += circle(x + 3.5, y + 3.5, 1.5);
    } else {
      const r = eyeStyle === "rounded" ? 1 : 0;
      // Outer ring is a 7x7 shape with a 5x5 hole, filled with evenodd.
      outer += roundedRect(x, y, 7, 7, r * 2) + roundedRect(x + 1, y + 1, 5, 5, r);
      inner += roundedRect(x + 2, y + 2, 3, 3, r * 0.8);
    }
  }
  // Alignment patterns: a 5x5 ring with a centre module, echoing the eye style.
  for (const [row, col] of visibleAlignments(matrix.version, cleared)) {
    if (eyeStyle === "circle") {
      outer += circle(col + 2.5, row + 2.5, 2.5) + circle(col + 2.5, row + 2.5, 1.5);
      inner += circle(col + 2.5, row + 2.5, 0.5);
    } else {
      const r = eyeStyle === "rounded" ? 0.8 : 0;
      outer += roundedRect(col, row, 5, 5, r * 1.5) + roundedRect(col + 1, row + 1, 3, 3, r * 0.6);
      inner += roundedRect(col + 2, row + 2, 1, 1, r * 0.4);
    }
  }
  return { outer, inner };
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/** Everything about the drawing except its colors. */
export type QrShape = Pick<QrStyle, "dotStyle" | "eyeStyle" | "margin">;
export type QrColors = Pick<QrStyle, "foreground" | "background">;

/**
 * The expensive, color-independent part of a render: path data and logo placement,
 * in module units. Build it once per content/shape change and repaint it with any
 * colors, so dragging a color picker never re-traces thousands of modules.
 */
export type QrGeometry = {
  /** viewBox origin (negative quiet zone) and full width in modules. */
  origin: number;
  total: number;
  data: string;
  crisp: boolean;
  eyesOuter: string;
  eyesInner: string;
  plate: { x: number; y: number; size: number; rx: number } | null;
  image: { x: number; y: number; size: number; href: string } | null;
};

export function buildQrGeometry(matrix: QrMatrix, shape: QrShape, logo: QrLogo | null): QrGeometry {
  const { size } = matrix;
  const margin = Math.max(MIN_MARGIN, Math.round(shape.margin));
  const box = logoBox(size, logo);
  const cleared = box && logo?.clearBehind ? box : null;
  const { outer, inner } = eyePaths(matrix, shape.eyeStyle, cleared);

  let plate: QrGeometry["plate"] = null;
  let image: QrGeometry["image"] = null;
  if (logo && box) {
    const center = size / 2;
    if (logo.clearBehind) {
      const plateSize = box.end - box.start - 0.5;
      plate = { x: center - plateSize / 2, y: center - plateSize / 2, size: plateSize, rx: plateSize * 0.18 };
    }
    image = { x: center - box.inner / 2, y: center - box.inner / 2, size: box.inner, href: logo.href };
  }

  return {
    origin: -margin,
    total: size + margin * 2,
    data: dataPath(matrix, shape, cleared),
    crisp: shape.dotStyle === "square",
    eyesOuter: outer,
    eyesInner: inner,
    plate,
    image,
  };
}

/** Paints a geometry as a standalone SVG string. `pixelSize` sets width/height; the viewBox is in modules. */
export function geometryToSvg(geo: QrGeometry, colors: QrColors, pixelSize = 1024): string {
  const fg = escapeAttr(colors.foreground);
  const { origin, total } = geo;
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${pixelSize}" height="${pixelSize}" viewBox="${origin} ${origin} ${total} ${total}">`,
  ];
  if (colors.background) {
    out.push(`<rect x="${origin}" y="${origin}" width="${total}" height="${total}" fill="${escapeAttr(colors.background)}"/>`);
  }
  out.push(`<path fill="${fg}"${geo.crisp ? ' shape-rendering="crispEdges"' : ""} d="${geo.data}"/>`);
  out.push(`<path fill="${fg}" fill-rule="evenodd" d="${geo.eyesOuter}"/>`);
  out.push(`<path fill="${fg}" d="${geo.eyesInner}"/>`);
  if (geo.plate) {
    const p = geo.plate;
    out.push(
      `<rect x="${n(p.x)}" y="${n(p.y)}" width="${n(p.size)}" height="${n(p.size)}" rx="${n(p.rx)}" fill="${escapeAttr(colors.background ?? "#ffffff")}"/>`,
    );
  }
  if (geo.image) {
    const i = geo.image;
    const href = escapeAttr(i.href);
    out.push(
      `<image x="${n(i.x)}" y="${n(i.y)}" width="${n(i.size)}" height="${n(i.size)}" preserveAspectRatio="xMidYMid meet" href="${href}" xlink:href="${href}"/>`,
    );
  }
  out.push("</svg>");
  return out.join("");
}

/** Renders the QR code as a standalone SVG string in one step. */
export function renderQrSvg(matrix: QrMatrix, style: QrStyle, logo: QrLogo | null, pixelSize = 1024): string {
  return geometryToSvg(buildQrGeometry(matrix, style, logo), style, pixelSize);
}

/* ------------------------------------------------------------------ */
/* Scannability                                                        */
/* ------------------------------------------------------------------ */

function luminance(hex: string): number {
  const value = normalizeHex(hex) ?? "#000000";
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(value.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export type QrWarning = { id: string; message: string };

/** Static checks that catch the common reasons a styled QR code fails to scan. */
export function styleWarnings(style: QrStyle, matrix: QrMatrix | null): QrWarning[] {
  const warnings: QrWarning[] = [];
  if (style.background) {
    const ratio = contrastRatio(style.foreground, style.background);
    if (ratio < 3) {
      warnings.push({
        id: "contrast",
        message: `Low contrast (${ratio.toFixed(1)}:1). Use a darker foreground or a lighter background. 4:1 or more is safest.`,
      });
    }
    if (luminance(style.foreground) > luminance(style.background)) {
      warnings.push({
        id: "inverted",
        message: "Light dots on a dark background are inverted. Many phone cameras read them, but some scanners do not.",
      });
    }
  } else {
    warnings.push({
      id: "transparent",
      message: "Transparent background: place the code on a light, plain surface so it stays readable.",
    });
  }
  if (matrix && matrix.version >= 15) {
    warnings.push({
      id: "dense",
      message: `This code is very dense (${matrix.size}×${matrix.size} modules). Shorten the content or print it larger.`,
    });
  }
  return warnings;
}

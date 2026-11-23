/**
 * Favicon generation helpers. Pure functions (ICO encoding, manifest, HTML
 * snippet) are kept separate from the canvas renderer so they can be tested.
 */

export const ICO_SIZES = [16, 32, 48] as const;

export type FaviconShape = "square" | "rounded" | "circle";
export type FaviconFit = "contain" | "cover";
export type FaviconFont = "sans" | "serif" | "mono";

export type FaviconSource =
  | { kind: "image"; image: CanvasImageSource; width: number; height: number }
  | { kind: "text"; text: string; color: string; font: FaviconFont };

export type FaviconStyle = {
  shape: FaviconShape;
  /** Hex color, or null for a transparent background. */
  background: string | null;
  /** Inner padding as a fraction of the icon size, 0 to 0.4. */
  padding: number;
  fit: FaviconFit;
};

export type FaviconFile = { name: string; size: number; purpose: string };

/** Every PNG the generator writes, besides favicon.ico. */
export const PNG_OUTPUTS: FaviconFile[] = [
  { name: "favicon-16x16.png", size: 16, purpose: "Browser tab" },
  { name: "favicon-32x32.png", size: 32, purpose: "Browser tab (high DPI)" },
  { name: "apple-touch-icon.png", size: 180, purpose: "iOS home screen" },
  { name: "android-chrome-192x192.png", size: 192, purpose: "Android / PWA" },
  { name: "android-chrome-512x512.png", size: 512, purpose: "Android splash / PWA" },
];

/**
 * Packs PNG images into a single .ico file. Each entry stores the PNG bytes
 * as-is, which every browser since IE Vista-era supports.
 */
export function buildIco(images: { size: number; png: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  if (images.length === 0) throw new Error("ICO needs at least one image");

  const headerSize = 6;
  const entrySize = 16;
  const dataStart = headerSize + entrySize * images.length;
  const total = dataStart + images.reduce((sum, img) => sum + img.png.byteLength, 0);

  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);

  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, images.length, true);

  let offset = dataStart;
  images.forEach((img, i) => {
    if (img.size < 1 || img.size > 256) throw new Error(`ICO sizes must be 1-256px, got ${img.size}`);
    const entry = headerSize + i * entrySize;
    view.setUint8(entry, img.size === 256 ? 0 : img.size); // width
    view.setUint8(entry + 1, img.size === 256 ? 0 : img.size); // height
    view.setUint8(entry + 2, 0); // palette colors
    view.setUint8(entry + 3, 0); // reserved
    view.setUint16(entry + 4, 1, true); // color planes
    view.setUint16(entry + 6, 32, true); // bits per pixel
    view.setUint32(entry + 8, img.png.byteLength, true);
    view.setUint32(entry + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.byteLength;
  });

  return out;
}

export function normalizeHex(value: string): string | null {
  const v = value.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(v)) {
    return `#${v
      .split("")
      .map((c) => c + c)
      .join("")
      .toLowerCase()}`;
  }
  if (/^[0-9a-f]{6}$/i.test(v)) return `#${v.toLowerCase()}`;
  return null;
}

export function buildManifest(opts: { name: string; shortName: string; themeColor: string; backgroundColor: string }): string {
  const name = opts.name.trim() || "My Website";
  const manifest = {
    name,
    short_name: opts.shortName.trim() || name,
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    theme_color: opts.themeColor,
    background_color: opts.backgroundColor,
    display: "standalone",
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function buildHtmlSnippet(themeColor: string): string {
  return [
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    `<meta name="theme-color" content="${themeColor}">`,
  ].join("\n");
}

const FONT_STACKS: Record<FaviconFont, string> = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};

function shapePath(ctx: CanvasRenderingContext2D, size: number, shape: FaviconShape) {
  ctx.beginPath();
  if (shape === "circle") {
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  } else if (shape === "rounded") {
    ctx.roundRect(0, 0, size, size, size * 0.22);
  } else {
    ctx.rect(0, 0, size, size);
  }
}

/** Draws the icon onto a square canvas of the given size. */
function drawIcon(ctx: CanvasRenderingContext2D, size: number, source: FaviconSource, style: FaviconStyle) {
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  shapePath(ctx, size, style.shape);
  ctx.clip();

  if (style.background) {
    ctx.fillStyle = style.background;
    ctx.fillRect(0, 0, size, size);
  }

  const pad = Math.round(size * Math.min(0.4, Math.max(0, style.padding)));
  const box = size - pad * 2;

  if (source.kind === "image") {
    const { width, height } = source;
    const scale = style.fit === "cover" ? Math.max(box / width, box / height) : Math.min(box / width, box / height);
    const w = width * scale;
    const h = height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, box, box);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.image, pad + (box - w) / 2, pad + (box - h) / 2, w, h);
    ctx.restore();
  } else {
    const text = source.text.trim();
    if (text) {
      const family = FONT_STACKS[source.font];
      const probe = 100;
      ctx.font = `700 ${probe}px ${family}`;
      const m = ctx.measureText(text);
      const textW = m.width || probe;
      const textH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || probe;
      const fontSize = probe * Math.min(box / textW, box / textH);
      ctx.font = `700 ${fontSize}px ${family}`;
      const fm = ctx.measureText(text);
      ctx.fillStyle = source.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      // Center on the glyphs' real bounding box rather than the font's line box.
      const y = size / 2 + (fm.actualBoundingBoxAscent - fm.actualBoundingBoxDescent) / 2;
      ctx.fillText(text, size / 2, y);
    }
  }

  ctx.restore();
}

function createCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser");
  return { canvas, ctx };
}

/**
 * Renders the icon at `size`. Large sources are drawn at 512px first and then
 * halved step by step, which keeps 16px and 32px icons crisp instead of aliased.
 */
export function renderFavicon(size: number, source: FaviconSource, style: FaviconStyle): HTMLCanvasElement {
  const master = createCanvas(512);
  drawIcon(master.ctx, 512, source, style);
  if (size === 512) return master.canvas;

  let current = master.canvas;
  let currentSize = 512;
  while (currentSize / 2 >= size * 2) {
    const next = createCanvas(Math.round(currentSize / 2));
    next.ctx.imageSmoothingQuality = "high";
    next.ctx.drawImage(current, 0, 0, next.canvas.width, next.canvas.height);
    current = next.canvas;
    currentSize = next.canvas.width;
  }

  const out = createCanvas(size);
  out.ctx.imageSmoothingQuality = "high";
  out.ctx.drawImage(current, 0, 0, size, size);
  return out.canvas;
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode PNG"))), "image/png");
  });
}

/** Helpers for showing an HTTP response body that may be text, JSON, or binary. */

export type ResponseKind = "empty" | "json" | "html" | "xml" | "text" | "image" | "audio" | "video" | "pdf" | "binary";

const SIGNATURES: { mime: string; bytes: (number | null)[]; offset?: number }[] = [
  { mime: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { mime: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50] },
  { mime: "image/bmp", bytes: [0x42, 0x4d] },
  { mime: "image/x-icon", bytes: [0x00, 0x00, 0x01, 0x00] },
  { mime: "application/pdf", bytes: [0x25, 0x50, 0x44, 0x46] },
  { mime: "application/zip", bytes: [0x50, 0x4b, 0x03, 0x04] },
  { mime: "application/gzip", bytes: [0x1f, 0x8b] },
  { mime: "audio/mpeg", bytes: [0x49, 0x44, 0x33] },
  { mime: "audio/ogg", bytes: [0x4f, 0x67, 0x67, 0x53] },
  { mime: "video/webm", bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  { mime: "video/mp4", bytes: [0x66, 0x74, 0x79, 0x70], offset: 4 },
];

/** Guess a MIME type from the first bytes of a body. */
export function sniffMime(head: Uint8Array): string | null {
  for (const sig of SIGNATURES) {
    const offset = sig.offset ?? 0;
    if (head.length < offset + sig.bytes.length) continue;
    if (sig.bytes.every((b, i) => b === null || head[offset + i] === b)) return sig.mime;
  }
  return null;
}

/** True if the bytes decode as UTF-8 and contain no unexpected control characters. */
export function looksLikeText(head: Uint8Array): boolean {
  if (head.length === 0) return true;
  // The sample may end in the middle of a multi-byte character, so trim up to 3 bytes.
  for (let trim = 0; trim <= 3 && trim < head.length; trim += 1) {
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(head.subarray(0, head.length - trim));
      // eslint-disable-next-line no-control-regex
      return !/[\x00-\x08\x0e-\x1a\x1c-\x1f]/.test(text);
    } catch {
      // try a shorter slice
    }
  }
  return false;
}

export function kindFromMime(mime: string): ResponseKind | null {
  const m = mime.toLowerCase().split(";")[0].trim();
  if (!m) return null;
  if (m === "application/json" || m.endsWith("+json") || m === "text/json" || m === "application/x-ndjson") return "json";
  if (m === "text/html" || m === "application/xhtml+xml") return "html";
  if (m === "image/svg+xml") return "image";
  if (m.endsWith("/xml") || m.endsWith("+xml")) return "xml";
  if (m.startsWith("text/") || m === "application/javascript" || m === "application/x-www-form-urlencoded" || m === "application/graphql")
    return "text";
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("audio/")) return "audio";
  if (m.startsWith("video/")) return "video";
  if (m === "application/pdf") return "pdf";
  if (m === "application/octet-stream" || m === "binary/octet-stream") return null;
  return "binary";
}

export function isTextKind(kind: ResponseKind): boolean {
  return kind === "json" || kind === "html" || kind === "xml" || kind === "text";
}

/** Decide how to show a body from its Content-Type and, when that is missing or vague, its first bytes. */
export async function classifyBody(blob: Blob, contentType: string): Promise<{ kind: ResponseKind; mime: string }> {
  if (blob.size === 0) return { kind: "empty", mime: contentType };
  const declared = kindFromMime(contentType);
  if (declared && declared !== "binary") return { kind: declared, mime: contentType };

  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
  const sniffed = sniffMime(head);
  if (sniffed) return { kind: kindFromMime(sniffed) ?? "binary", mime: sniffed };
  if (declared === "binary") return { kind: "binary", mime: contentType };
  if (looksLikeText(head)) {
    const start = new TextDecoder().decode(head).trimStart();
    if (start.startsWith("{") || start.startsWith("[")) return { kind: "json", mime: "application/json" };
    if (/^<!doctype html|^<html/i.test(start)) return { kind: "html", mime: "text/html" };
    if (start.startsWith("<?xml")) return { kind: "xml", mime: "application/xml" };
    return { kind: "text", mime: "text/plain" };
  }
  return { kind: "binary", mime: contentType || "application/octet-stream" };
}

const EXTENSIONS: Record<string, string> = {
  "application/json": "json",
  "text/html": "html",
  "text/plain": "txt",
  "text/csv": "csv",
  "text/css": "css",
  "application/javascript": "js",
  "text/javascript": "js",
  "application/xml": "xml",
  "text/xml": "xml",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/bmp": "bmp",
  "image/x-icon": "ico",
  "application/pdf": "pdf",
  "application/zip": "zip",
  "application/gzip": "gz",
  "audio/mpeg": "mp3",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

/** Pick a download name from Content-Disposition, then the URL path, then the MIME type. */
export function responseFileName(url: string, contentDisposition: string | null, mime: string): string {
  if (contentDisposition) {
    const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(contentDisposition);
    if (star) {
      try {
        return decodeURIComponent(star[1].trim());
      } catch {
        // fall through
      }
    }
    const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(contentDisposition);
    if (plain) return plain[1].trim();
  }
  const ext = EXTENSIONS[mime.toLowerCase().split(";")[0].trim()];
  let last = "";
  try {
    last = decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() ?? "");
  } catch {
    // ignore
  }
  if (last && /\.[a-z0-9]{1,5}$/i.test(last)) return last;
  const stem = last || "response";
  return ext ? `${stem}.${ext}` : stem;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** First bytes of a body as a hex dump, 16 bytes a line. */
export function hexDump(bytes: Uint8Array): string {
  const lines: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 16) {
    const row = bytes.subarray(offset, offset + 16);
    const hex = [...row].map((b) => b.toString(16).padStart(2, "0")).join(" ");
    const ascii = [...row].map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${offset.toString(16).padStart(8, "0")}  ${hex.padEnd(47)}  ${ascii}`);
  }
  return lines.join("\n");
}

/** Convert any image the browser can draw to PNG, since the clipboard only accepts PNG images. */
export async function imageBlobToPng(blob: Blob): Promise<Blob> {
  if (blob.type === "image/png") return blob;
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 512;
    canvas.height = img.naturalHeight || 512;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((png) => (png ? resolve(png) : reject(new Error("Could not convert image"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

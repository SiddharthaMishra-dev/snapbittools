import { describe, expect, it } from "vitest";

import { buildHtmlSnippet, buildIco, buildManifest, normalizeHex } from "./favicon";

describe("buildIco", () => {
  it("writes a valid header and directory pointing at each PNG", () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([4, 5, 6, 7, 8]);
    const ico = buildIco([
      { size: 16, png: a },
      { size: 256, png: b },
    ]);
    const view = new DataView(ico.buffer);

    expect(view.getUint16(0, true)).toBe(0);
    expect(view.getUint16(2, true)).toBe(1);
    expect(view.getUint16(4, true)).toBe(2);

    // First entry: 16x16, 32bpp, points just past the directory.
    expect(view.getUint8(6)).toBe(16);
    expect(view.getUint8(7)).toBe(16);
    expect(view.getUint16(10, true)).toBe(1);
    expect(view.getUint16(12, true)).toBe(32);
    expect(view.getUint32(14, true)).toBe(3);
    expect(view.getUint32(18, true)).toBe(6 + 16 * 2);

    // 256px is stored as 0.
    expect(view.getUint8(22)).toBe(0);
    expect(view.getUint32(30, true)).toBe(5);
    expect(view.getUint32(34, true)).toBe(38 + 3);

    expect(Array.from(ico.slice(38))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("rejects empty input and oversized images", () => {
    expect(() => buildIco([])).toThrow();
    expect(() => buildIco([{ size: 512, png: new Uint8Array(1) }])).toThrow();
  });
});

describe("normalizeHex", () => {
  it("expands short hex and lowercases", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex("FF8800")).toBe("#ff8800");
    expect(normalizeHex("nope")).toBeNull();
  });
});

describe("buildManifest", () => {
  it("falls back to sensible names", () => {
    const manifest = JSON.parse(buildManifest({ name: " ", shortName: "", themeColor: "#000000", backgroundColor: "#ffffff" }));
    expect(manifest.name).toBe("My Website");
    expect(manifest.short_name).toBe("My Website");
    expect(manifest.icons).toHaveLength(2);
  });
});

describe("buildHtmlSnippet", () => {
  it("includes the theme color and all link tags", () => {
    const html = buildHtmlSnippet("#123456");
    expect(html).toContain('href="/favicon.ico"');
    expect(html).toContain('href="/site.webmanifest"');
    expect(html).toContain('content="#123456"');
  });
});

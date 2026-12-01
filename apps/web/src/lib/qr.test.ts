import { describe, expect, it } from "vitest";

import {
  alignmentOrigins,
  buildPayload,
  contrastRatio,
  createMatrix,
  escapeWifi,
  logoBox,
  normalizeUrl,
  renderQrSvg,
  styleWarnings,
  type QrStyle,
} from "./qr";

const baseStyle: QrStyle = { foreground: "#000000", background: "#ffffff", dotStyle: "square", eyeStyle: "square", margin: 4 };

describe("normalizeUrl", () => {
  it("adds https to bare domains and keeps existing schemes", () => {
    expect(normalizeUrl(" example.com/path ")).toBe("https://example.com/path");
    expect(normalizeUrl("http://example.com")).toBe("http://example.com");
    expect(normalizeUrl("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(normalizeUrl("  ")).toBe("");
  });
});

describe("buildPayload", () => {
  it("escapes special characters in Wi-Fi fields", () => {
    expect(escapeWifi('a;b,c:d\\e"f')).toBe('a\\;b\\,c\\:d\\\\e\\"f');
    expect(buildPayload({ type: "wifi", ssid: "Cafe;Net", password: "p:ss", encryption: "WPA", hidden: false })).toBe(
      "WIFI:T:WPA;S:Cafe\\;Net;P:p\\:ss;;",
    );
  });

  it("omits the password for open networks and flags hidden ones", () => {
    expect(buildPayload({ type: "wifi", ssid: "Guest", password: "ignored", encryption: "nopass", hidden: true })).toBe(
      "WIFI:T:nopass;S:Guest;H:true;;",
    );
    expect(buildPayload({ type: "wifi", ssid: "", password: "x", encryption: "WPA", hidden: false })).toBe("");
  });

  it("builds mailto links with %20 for spaces", () => {
    expect(buildPayload({ type: "email", to: "hi@example.com", subject: "Hello there", body: "" })).toBe(
      "mailto:hi@example.com?subject=Hello%20there",
    );
  });

  it("strips formatting from phone numbers", () => {
    expect(buildPayload({ type: "phone", phone: "+91 (98) 765-43210" })).toBe("tel:+919876543210");
    expect(buildPayload({ type: "sms", phone: "555 0100", message: "On my way" })).toBe("SMSTO:5550100:On my way");
  });

  it("builds an escaped vCard 3.0", () => {
    const vcard = buildPayload({
      type: "vcard",
      firstName: "Ada",
      lastName: "Lovelace",
      phone: "+44 20 7946 0000",
      email: "ada@example.com",
      company: "Engines, Ltd; R&D",
      title: "",
      url: "example.com",
    });
    expect(vcard.split("\r\n")).toEqual([
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Lovelace;Ada;;;",
      "FN:Ada Lovelace",
      "ORG:Engines\\, Ltd\\; R&D",
      "TEL;TYPE=CELL:+442079460000",
      "EMAIL:ada@example.com",
      "URL:https://example.com",
      "END:VCARD",
    ]);
  });
});

describe("createMatrix", () => {
  it("encodes text and reports a readable error when it is too long", () => {
    const matrix = createMatrix("https://snapbittools.com", "M");
    expect(matrix.size).toBe(17 + 4 * matrix.version);
    expect(() => createMatrix("x".repeat(5000), "H")).toThrow(/too much content/);
  });
});

describe("logoBox", () => {
  it("caps the logo at 30% and pads the cleared area by one module", () => {
    const box = logoBox(25, { href: "data:,", scale: 0.9, clearBehind: true });
    expect(box?.inner).toBeCloseTo(7.5);
    expect(box?.start).toBe(Math.floor((25 - 7.5) / 2) - 1);
    expect(box?.end).toBe(Math.ceil((25 + 7.5) / 2) + 1);
  });
});

describe("renderQrSvg", () => {
  const matrix = createMatrix("hello", "H");

  it("produces a standalone SVG with the quiet zone in the viewBox", () => {
    const svg = renderQrSvg(matrix, baseStyle, null, 512);
    const total = matrix.size + 8;
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain(`viewBox="-4 -4 ${total} ${total}"`);
    expect(svg).toContain('width="512"');
    expect(svg).toContain('fill="#ffffff"');
  });

  it("enforces the minimum quiet zone and skips the background when transparent", () => {
    const svg = renderQrSvg(matrix, { ...baseStyle, margin: 0, background: null }, null);
    expect(svg).toContain(`viewBox="-2 -2 `);
    expect(svg).not.toContain("<rect");
  });

  it("removes dots behind the logo and embeds it", () => {
    const withLogo = renderQrSvg(matrix, baseStyle, { href: "data:image/png;base64,AAA", scale: 0.25, clearBehind: true });
    const without = renderQrSvg(matrix, baseStyle, null);
    expect(withLogo).toContain('href="data:image/png;base64,AAA"');
    const dataLength = (svg: string) => svg.match(/<path fill="#000000" shape-rendering="crispEdges" d="([^"]*)"/)?.[1].length ?? 0;
    expect(dataLength(withLogo)).toBeLessThan(dataLength(without));
  });

  it("renders every dot and eye style", () => {
    for (const dotStyle of ["square", "rounded", "dots"] as const) {
      for (const eyeStyle of ["square", "rounded", "circle"] as const) {
        const svg = renderQrSvg(matrix, { ...baseStyle, dotStyle, eyeStyle }, null);
        expect(svg).not.toContain("NaN");
        expect(svg.match(/<path/g)).toHaveLength(3);
      }
    }
  });
});

describe("styleWarnings", () => {
  it("flags low contrast and inverted colors", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    const ids = styleWarnings({ ...baseStyle, foreground: "#dddddd", background: "#ffffff" }, null).map((w) => w.id);
    expect(ids).toContain("contrast");
    expect(styleWarnings({ ...baseStyle, foreground: "#ffffff", background: "#000000" }, null).map((w) => w.id)).toEqual([
      "inverted",
    ]);
    expect(styleWarnings(baseStyle, null)).toEqual([]);
  });
});

describe("alignmentOrigins", () => {
  it("matches the ISO 18004 positions", () => {
    expect(alignmentOrigins(1)).toEqual([]);
    expect(alignmentOrigins(2)).toEqual([[16, 16]]);
    // Version 7: centres 6, 22, 38 → 9 positions minus the 3 under finders.
    const v7 = alignmentOrigins(7);
    expect(v7).toHaveLength(6);
    expect(v7).toContainEqual([20, 20]);
    expect(v7).toContainEqual([36, 36]);
    expect(v7).not.toContainEqual([4, 4]);
  });
});

import { describe, expect, it } from "vitest";
import { classifyBody, hexDump, responseFileName } from "./httpResponse";

const bytes = (...b: number[]) => new Blob([new Uint8Array(b)]);

describe("classifyBody", () => {
  it("trusts a clear Content-Type", async () => {
    expect((await classifyBody(new Blob(["{}"]), "application/json; charset=utf-8")).kind).toBe("json");
    expect((await classifyBody(new Blob(["{}"]), "application/problem+json")).kind).toBe("json");
    expect((await classifyBody(new Blob(["<p>"]), "text/html")).kind).toBe("html");
  });

  it("sniffs images sent as octet-stream", async () => {
    const r = await classifyBody(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a), "application/octet-stream");
    expect(r).toEqual({ kind: "image", mime: "image/png" });
  });

  it("detects JSON with no Content-Type", async () => {
    expect((await classifyBody(new Blob([' [1,2]']), "")).kind).toBe("json");
  });

  it("falls back to binary for non-text bytes", async () => {
    expect((await classifyBody(bytes(0x00, 0x01, 0x02, 0xff), "")).kind).toBe("binary");
  });

  it("reports an empty body", async () => {
    expect((await classifyBody(new Blob([]), "application/json")).kind).toBe("empty");
  });
});

describe("responseFileName", () => {
  it("prefers Content-Disposition", () => {
    expect(responseFileName("https://x.test/a", `attachment; filename="report.csv"`, "text/csv")).toBe("report.csv");
    expect(responseFileName("https://x.test/a", `attachment; filename*=UTF-8''r%C3%A9sum%C3%A9.pdf`, "")).toBe("résumé.pdf");
  });

  it("adds an extension from the MIME type", () => {
    expect(responseFileName("https://httpbin.org/image/png", null, "image/png")).toBe("png.png");
    expect(responseFileName("https://x.test/", null, "application/json")).toBe("response.json");
    expect(responseFileName("https://x.test/files/cat.jpg?x=1", null, "image/jpeg")).toBe("cat.jpg");
  });
});

describe("hexDump", () => {
  it("prints offset, hex and ASCII", () => {
    expect(hexDump(new Uint8Array([0x48, 0x69, 0x00]))).toBe(`00000000  48 69 00${" ".repeat(39)}  Hi.`);
  });
});

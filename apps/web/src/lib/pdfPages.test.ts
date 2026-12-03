import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { mergeSelectedPdfPages } from "./pdfPages";

/** A PDF whose pages have the given widths, so each page can be identified after merging. */
async function pdfWithPageWidths(widths: number[]): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (const width of widths) doc.addPage([width, 500]);
  const bytes = await doc.save();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function widthsOf(bytes: Uint8Array): Promise<number[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => Math.round(page.getWidth()));
}

describe("mergeSelectedPdfPages", () => {
  it("merges chosen pages from several PDFs in the given order", async () => {
    const a = await pdfWithPageWidths([101, 102, 103]);
    const b = await pdfWithPageWidths([201, 202]);

    const bytes = await mergeSelectedPdfPages(
      [a, b],
      [
        { source: 1, page: 1 },
        { source: 0, page: 2 },
        { source: 0, page: 0 },
        { source: 1, page: 0 },
      ],
    );

    expect(await widthsOf(bytes)).toEqual([202, 103, 101, 201]);
  });

  it("leaves out pages that were not picked and sources with no picks", async () => {
    const a = await pdfWithPageWidths([101, 102]);
    const b = await pdfWithPageWidths([201]);
    const c = await pdfWithPageWidths([301, 302]);

    const bytes = await mergeSelectedPdfPages([a, b, c], [{ source: 2, page: 1 }, { source: 0, page: 1 }]);

    expect(await widthsOf(bytes)).toEqual([302, 102]);
  });

  it("reports progress once per source used", async () => {
    const a = await pdfWithPageWidths([101]);
    const b = await pdfWithPageWidths([201]);
    const calls: [number, number][] = [];

    await mergeSelectedPdfPages([a, b], [{ source: 1, page: 0 }, { source: 0, page: 0 }], (current, total) =>
      calls.push([current, total]),
    );

    expect(calls).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it("rejects an empty selection and missing pages", async () => {
    const a = await pdfWithPageWidths([101]);
    await expect(mergeSelectedPdfPages([a], [])).rejects.toThrow("Select at least one page");
    await expect(mergeSelectedPdfPages([a], [{ source: 0, page: 3 }])).rejects.toThrow("missing");
    await expect(mergeSelectedPdfPages([a], [{ source: 4, page: 0 }])).rejects.toThrow("missing");
  });
});

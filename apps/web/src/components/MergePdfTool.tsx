import { IconCircleX, IconFileTypePdf, IconFiles, IconLayoutGrid, IconStack2 } from "@tabler/icons-react";
import { Reorder } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FileDropzone } from "@/components/FileDropzone";
import { fileTag, PageGrid, PageViewer, type FileTag, type MergePage } from "@/components/MergePdfPages";
import {
  downloadBlob,
  formatBytes,
  isPdfFile,
  mergePdfBuffers,
  mergeSelectedPdfPages,
  pdfBaseName,
  pdfBytesToBlob,
  readPdfPageCount,
} from "@/lib/pdfPages";
import { renderPdfPageImage, renderPdfPagePreviews } from "@/lib/pdfThumbnails";
import { reportProcessedFiles } from "@/lib/reportProcessed";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

type MergeFile = {
  id: string;
  name: string;
  size: number;
  data: ArrayBuffer;
};

type FileRead = { state: "loading" } | { state: "ready"; pages: number } | { state: "error"; message: string };

/** "files": merge whole PDFs in file order. "pages": pick, reorder, and delete individual pages. */
type MergeMode = "files" | "pages";

type Viewer = { id: string; image: string | null; error: string | null };

const pageId = (fileId: string, index: number) => `${fileId}:${index}`;

function allPagesOf(file: MergeFile, read: FileRead | undefined): MergePage[] {
  if (read?.state !== "ready") return [];
  return Array.from({ length: read.pages }, (_, index) => ({
    id: pageId(file.id, index),
    fileId: file.id,
    index,
    selected: true,
    deleted: false,
  }));
}

/**
 * Keeps the page list in step with the uploaded files. Until the user edits
 * pages, the list simply mirrors the file order. After that, edits are kept:
 * pages of removed files drop out and newly read files are added at the end.
 */
function syncPages(current: MergePage[], files: MergeFile[], reads: Record<string, FileRead>, edited: boolean): MergePage[] {
  if (!edited) return files.flatMap((file) => allPagesOf(file, reads[file.id]));
  const present = new Set(files.map((file) => file.id));
  const kept = current.filter((page) => present.has(page.fileId));
  const known = new Set(kept.map((page) => page.fileId));
  const added = files.filter((file) => !known.has(file.id)).flatMap((file) => allPagesOf(file, reads[file.id]));
  return [...kept, ...added];
}

function samePages(a: MergePage[], b: MergePage[]) {
  return a.length === b.length && a.every((page, i) => page === b[i] || page.id === b[i].id);
}

export function MergePdfTool() {
  const [files, setFiles] = useState<MergeFile[]>([]);
  const [reads, setReads] = useState<Record<string, FileRead>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const started = useRef(new Set<string>());
  const mounted = useRef(true);

  const [mode, setMode] = useState<MergeMode>("files");
  const [pages, setPages] = useState<MergePage[]>([]);
  const [edited, setEdited] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [thumbNote, setThumbNote] = useState<string | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);

  const filesRef = useRef(files);
  filesRef.current = files;
  const thumbStarted = useRef(new Set<string>());
  const thumbQueue = useRef<Promise<void>>(Promise.resolve());
  const objectUrls = useRef(new Map<string, string[]>());
  const largeImages = useRef(new Map<string, string>());
  const viewerReturnFocus = useRef<HTMLElement | null>(null);

  const trackUrl = (fileId: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const list = objectUrls.current.get(fileId) ?? [];
    list.push(url);
    objectUrls.current.set(fileId, list);
    return url;
  };

  const releaseFile = (fileId: string) => {
    for (const url of objectUrls.current.get(fileId) ?? []) URL.revokeObjectURL(url);
    objectUrls.current.delete(fileId);
    thumbStarted.current.delete(fileId);
    for (const key of largeImages.current.keys()) if (key.startsWith(`${fileId}:`)) largeImages.current.delete(key);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      for (const list of objectUrls.current.values()) for (const url of list) URL.revokeObjectURL(url);
      objectUrls.current.clear();
    };
  }, []);

  useEffect(() => {
    for (const file of files) {
      if (started.current.has(file.id)) continue;
      started.current.add(file.id);
      void readPdfPageCount(file.data).then(
        (count) => {
          if (!mounted.current) return;
          setReads((current) => ({
            ...current,
            [file.id]: count > 0 ? { state: "ready", pages: count } : { state: "error", message: "This PDF has no pages." },
          }));
        },
        (err: unknown) => {
          if (!mounted.current) return;
          setReads((current) => ({
            ...current,
            [file.id]: { state: "error", message: err instanceof Error ? err.message : "Could not read this PDF." },
          }));
        },
      );
    }
  }, [files]);

  // Page list follows the files.
  useEffect(() => {
    setPages((current) => {
      const next = syncPages(current, files, reads, edited);
      return samePages(current, next) ? current : next;
    });
  }, [files, reads, edited]);

  // Thumbnails are drawn only once page mode is in use, one PDF at a time.
  useEffect(() => {
    if (mode !== "pages") return;
    for (const file of files) {
      if (reads[file.id]?.state !== "ready" || thumbStarted.current.has(file.id)) continue;
      thumbStarted.current.add(file.id);
      const alive = () => mounted.current && filesRef.current.some((f) => f.id === file.id);
      thumbQueue.current = thumbQueue.current.then(() => {
        if (!alive()) return;
        return renderPdfPagePreviews(
          file.data,
          (index, blob) => {
            if (!alive()) return;
            const url = trackUrl(file.id, blob);
            setThumbs((current) => ({ ...current, [pageId(file.id, index)]: url }));
          },
          alive,
        ).catch((err: unknown) => {
          if (!alive()) return;
          setThumbNote(
            `${file.name}: ${err instanceof Error ? err.message : "Page previews could not be loaded."} You can still pick pages by number.`,
          );
        });
      });
    }
  }, [mode, files, reads]);

  const addFiles = async (list: FileList | File[]) => {
    const incoming = Array.from(list);
    const pdfs = incoming.filter(isPdfFile);
    const skipped = incoming.length - pdfs.length;
    setNotice(skipped > 0 ? `Skipped ${skipped} ${skipped === 1 ? "file that isn’t" : "files that aren’t"} a PDF.` : null);
    setError(null);
    if (pdfs.length === 0) return;

    const next: MergeFile[] = [];
    for (const file of pdfs) {
      const data = await file.arrayBuffer();
      next.push({
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        data,
      });
    }
    setFiles((current) => [...current, ...next]);
  };

  const removeFile = (id: string) => {
    releaseFile(id);
    setFiles((current) => current.filter((file) => file.id !== id));
    setThumbs((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(`${id}:`))));
    setViewer((current) => (current?.id.startsWith(`${id}:`) ? null : current));
    setError(null);
  };

  const clearAll = () => {
    for (const file of files) releaseFile(file.id);
    setFiles([]);
    setReads({});
    started.current.clear();
    setPages([]);
    setEdited(false);
    setThumbs({});
    setThumbNote(null);
    setViewer(null);
    setNotice(null);
    setError(null);
    setProgress({ current: 0, total: 0 });
  };

  // ── Page editing ──────────────────────────────────────────────────────────
  const editPages = (update: (current: MergePage[]) => MergePage[]) => {
    setEdited(true);
    setPages(update);
  };

  const togglePage = (id: string) =>
    editPages((current) => current.map((page) => (page.id === id ? { ...page, selected: !page.selected } : page)));

  const deletePage = (id: string) => {
    editPages((current) => current.map((page) => (page.id === id ? { ...page, deleted: true, selected: false } : page)));
  };

  const setFileSelected = (fileId: string, selected: boolean) =>
    editPages((current) => current.map((page) => (page.fileId === fileId && !page.deleted ? { ...page, selected } : page)));

  const movePage = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    editPages((current) => {
      const from = current.findIndex((page) => page.id === fromId);
      const to = current.findIndex((page) => page.id === toId);
      if (from < 0 || to < 0) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const visiblePages = useMemo(() => pages.filter((page) => !page.deleted), [pages]);

  const movePageBy = (id: string, direction: -1 | 1) => {
    const at = visiblePages.findIndex((page) => page.id === id);
    const neighbour = visiblePages[at + direction];
    if (at >= 0 && neighbour) movePage(id, neighbour.id);
  };

  const resetPages = () => {
    setEdited(false);
    setPages(files.flatMap((file) => allPagesOf(file, reads[file.id])));
  };

  // ── Large preview ─────────────────────────────────────────────────────────
  const openViewer = useCallback(
    (id: string) => {
      const [fileId, rawIndex] = id.split(":");
      const file = filesRef.current.find((f) => f.id === fileId);
      if (!file) return;
      if (!viewer && document.activeElement instanceof HTMLElement) viewerReturnFocus.current = document.activeElement;

      const cached = largeImages.current.get(id);
      setViewer({ id, image: cached ?? null, error: null });
      if (cached) return;

      void renderPdfPageImage(file.data, Number(rawIndex), Math.min(2400, Math.round(1400 * (window.devicePixelRatio || 1)))).then(
        (blob) => {
          if (!mounted.current || !filesRef.current.some((f) => f.id === fileId)) return;
          const url = trackUrl(fileId, blob);
          largeImages.current.set(id, url);
          setViewer((current) => (current?.id === id ? { ...current, image: url } : current));
        },
        (err: unknown) => {
          if (!mounted.current) return;
          setViewer((current) =>
            current?.id === id
              ? { ...current, error: err instanceof Error ? err.message : "This page could not be shown." }
              : current,
          );
        },
      );
    },
    [viewer],
  );

  const closeViewer = useCallback(() => {
    setViewer(null);
    viewerReturnFocus.current?.focus();
    viewerReturnFocus.current = null;
  }, []);

  const stepViewer = useCallback(
    (direction: -1 | 1) => {
      if (!viewer) return;
      const at = visiblePages.findIndex((page) => page.id === viewer.id);
      const next = visiblePages[at + direction];
      if (next) openViewer(next.id);
    },
    [viewer, visiblePages, openViewer],
  );

  // ── Derived state ─────────────────────────────────────────────────────────
  const readyFiles = files.filter((file) => reads[file.id]?.state === "ready");
  const pending = files.some((file) => !reads[file.id] || reads[file.id].state === "loading");
  const broken = files.filter((file) => reads[file.id]?.state === "error");
  const totalPages = readyFiles.reduce((sum, file) => {
    const read = reads[file.id];
    return sum + (read?.state === "ready" ? read.pages : 0);
  }, 0);
  const selectedPages = visiblePages.filter((page) => page.selected);
  const canMerge =
    !pending &&
    broken.length === 0 &&
    !merging &&
    (mode === "files" ? files.length >= 2 : selectedPages.length > 0);

  const tags = useMemo(() => {
    const result: Record<string, FileTag> = {};
    files.forEach((file, i) => {
      result[file.id] = fileTag(i, file.name);
    });
    return result;
  }, [files]);

  const merge = async () => {
    if (!canMerge) return;
    setMerging(true);
    setError(null);

    try {
      let bytes: Uint8Array;
      let used: number;
      if (mode === "files") {
        setProgress({ current: 0, total: files.length });
        bytes = await mergePdfBuffers(
          files.map((file) => file.data),
          (current, total) => setProgress({ current, total }),
        );
        used = files.length;
      } else {
        const position = new Map(files.map((file, i) => [file.id, i]));
        const picks = selectedPages.map((page) => ({ source: position.get(page.fileId) ?? -1, page: page.index }));
        used = new Set(picks.map((pick) => pick.source)).size;
        setProgress({ current: 0, total: used });
        bytes = await mergeSelectedPdfPages(
          files.map((file) => file.data),
          picks,
          (current, total) => setProgress({ current, total }),
        );
      }
      const first = mode === "files" ? files[0] : files.find((file) => file.id === selectedPages[0]?.fileId) ?? files[0];
      downloadBlob(pdfBytesToBlob(bytes), `${pdfBaseName(first.name)}-merged.pdf`);
      reportProcessedFiles("merge-pdf", used);
    } catch (err) {
      setError(err instanceof Error ? err.message : "These PDFs could not be merged.");
    } finally {
      setMerging(false);
    }
  };

  const viewerPage = viewer ? visiblePages.find((page) => page.id === viewer.id) : undefined;
  const hint =
    mode === "files"
      ? files.length < 2
        ? "Add at least one more PDF, or switch to Pick pages to work with this one."
        : "Drag to set the order. Text and images stay in the PDF."
      : `${selectedPages.length} of ${visiblePages.length} ${visiblePages.length === 1 ? "page" : "pages"} selected. Click a page to include or exclude it.`;

  return (
    <div className="w-full max-w-5xl flex-1 flex flex-col items-center mx-auto">
      <div className="rounded-xl shadow-lg mb-6 w-full max-w-5xl border border-theme-border bg-theme-surface px-0 py-4 sm:p-8">
        <FileDropzone
          title="Upload PDFs"
          description="Drag and drop your PDFs here. Merge whole files, or pick the pages you want. Everything happens in your browser."
          buttonLabel="Select PDFs"
          accept="application/pdf,.pdf"
          multiple
          disabled={merging}
          onFiles={addFiles}
          className={files.length > 0 ? "mb-6 p-8" : undefined}
        />

        {files.length > 0 && (
          <div className="space-y-6 px-4 sm:px-0">
            {notice && <p className="text-sm text-theme-body">{notice}</p>}
            {error && <div className={cn(tc.alertError, "rounded-lg px-4 py-3 text-sm")}>{error}</div>}

            <div className="flex flex-col gap-4 bg-theme-surface/50 p-4 rounded-lg border border-theme-border">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-theme-heading font-medium">
                    {files.length} {files.length === 1 ? "PDF" : "PDFs"}
                    {totalPages > 0 ? ` · ${totalPages} ${totalPages === 1 ? "page" : "pages"}` : ""}
                  </p>
                  <p className="text-xs text-theme-muted mt-1">{hint}</p>
                </div>
                <div className="flex gap-3 shrink-0">
                  <button type="button" onClick={clearAll} disabled={merging} className={cn(tc.btnDanger, "px-4 py-2 text-sm")}>
                    <IconCircleX className="w-4 h-4" />
                    Clear
                  </button>
                  <button type="button" onClick={merge} disabled={!canMerge} data-ga-download className={cn(tc.btnPrimary, "px-6 py-2")}>
                    {merging ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {progress.current > 0 ? `Merging ${progress.current} of ${progress.total}` : "Merging…"}
                      </>
                    ) : (
                      <>
                        <IconStack2 className="w-5 h-5" />
                        {mode === "pages" && selectedPages.length > 0
                          ? `Merge ${selectedPages.length} ${selectedPages.length === 1 ? "page" : "pages"}`
                          : "Merge PDF"}
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div role="radiogroup" aria-label="How to merge" className="grid grid-cols-2 gap-2 sm:w-fit">
                {(
                  [
                    ["files", "Whole files", IconFiles],
                    ["pages", "Pick pages", IconLayoutGrid],
                  ] as const
                ).map(([value, label, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={mode === value}
                    onClick={() => setMode(value)}
                    disabled={merging}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200",
                      mode === value ? tc.toggleActive : tc.toggleInactive,
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {broken.length > 0 && (
              <div className={cn(tc.alertError, "rounded-lg px-4 py-3 text-sm")}>Remove the PDF that could not be read before merging.</div>
            )}

            {mode === "files" ? (
              <div className="bg-theme-surface/30 rounded-xl p-4 border border-theme-border">
                <p className="text-theme-muted text-xs mb-3 text-center uppercase tracking-wider font-semibold">Drag to reorder</p>
                <Reorder.Group axis="y" values={files} onReorder={setFiles} className="space-y-2">
                  {files.map((file) => {
                    const read = reads[file.id];
                    return (
                      <Reorder.Item
                        key={file.id}
                        value={file}
                        className="bg-theme-surface rounded-lg border border-theme-border p-3 flex items-center gap-4 cursor-grab active:cursor-grabbing shadow-sm"
                      >
                        <div className="w-6 flex flex-col items-center justify-center gap-1 text-theme-muted" aria-hidden>
                          <div className="w-1 h-1 rounded-full bg-current" />
                          <div className="w-1 h-1 rounded-full bg-current" />
                          <div className="w-1 h-1 rounded-full bg-current" />
                        </div>
                        <div className="w-10 h-10 rounded-lg bg-brand-primary/15 flex items-center justify-center shrink-0">
                          <IconFileTypePdf className="w-5 h-5 text-brand-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-theme-heading text-sm font-medium truncate">{file.name}</p>
                          <p className="text-theme-muted text-xs mt-0.5">
                            {formatBytes(file.size)}
                            {read?.state === "ready" ? ` · ${read.pages} ${read.pages === 1 ? "page" : "pages"}` : ""}
                            {read?.state === "loading" || !read ? " · Reading…" : ""}
                            {read?.state === "error" ? ` · ${read.message}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(file.id)}
                          disabled={merging}
                          className={cn(tc.btnDanger, "p-2 rounded-full")}
                          aria-label={`Remove ${file.name}`}
                        >
                          <IconCircleX className="w-5 h-5" />
                        </button>
                      </Reorder.Item>
                    );
                  })}
                </Reorder.Group>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Per-file selection */}
                <ul className="grid gap-2 sm:grid-cols-2" aria-label="Uploaded PDFs">
                  {files.map((file) => {
                    const tag = tags[file.id];
                    const read = reads[file.id];
                    const own = visiblePages.filter((page) => page.fileId === file.id);
                    const picked = own.filter((page) => page.selected).length;
                    return (
                      <li key={file.id} className="flex items-center gap-3 rounded-lg border border-theme-border bg-theme-surface p-3">
                        <span
                          className="flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white"
                          style={{ backgroundColor: tag.color }}
                          aria-hidden
                        >
                          {tag.label}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-theme-heading" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-xs text-theme-muted">
                            {read?.state === "ready"
                              ? `${picked} of ${own.length} ${own.length === 1 ? "page" : "pages"} selected`
                              : read?.state === "error"
                                ? read.message
                                : "Reading…"}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => setFileSelected(file.id, true)}
                            disabled={merging || own.length === 0 || picked === own.length}
                            className={cn(tc.btnSecondary, "px-2 py-1 text-xs")}
                            aria-label={`Select all pages of ${file.name}`}
                          >
                            All
                          </button>
                          <button
                            type="button"
                            onClick={() => setFileSelected(file.id, false)}
                            disabled={merging || picked === 0}
                            className={cn(tc.btnSecondary, "px-2 py-1 text-xs")}
                            aria-label={`Deselect all pages of ${file.name}`}
                          >
                            None
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFile(file.id)}
                            disabled={merging}
                            className={cn(tc.btnDanger, "p-1.5 rounded-full")}
                            aria-label={`Remove ${file.name}`}
                          >
                            <IconCircleX className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {thumbNote && <p className="text-sm text-theme-body">{thumbNote}</p>}

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-theme-body">
                    Drag a page, or use the arrows, to change the order. Numbers on the pages show their place in the merged PDF.
                  </p>
                  <button
                    type="button"
                    onClick={resetPages}
                    disabled={!edited || merging}
                    className={cn(tc.btnSecondary, "px-4 py-2 text-sm shrink-0")}
                  >
                    Reset pages
                  </button>
                </div>

                {visiblePages.length > 0 ? (
                  <PageGrid
                    pages={visiblePages}
                    tags={tags}
                    thumbs={thumbs}
                    disabled={merging}
                    onToggle={togglePage}
                    onDelete={deletePage}
                    onMove={movePage}
                    onMoveBy={movePageBy}
                    onView={openViewer}
                  />
                ) : (
                  <p className="rounded-lg border border-dashed border-theme-border p-8 text-center text-sm text-theme-muted">
                    {pending ? "Reading your PDFs…" : "No pages left. Use Reset pages to bring them back, or add more PDFs."}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {viewer && viewerPage && tags[viewerPage.fileId] ? (
        <PageViewer
          page={viewerPage}
          tag={tags[viewerPage.fileId]}
          image={viewer.image}
          thumb={thumbs[viewerPage.id] ?? null}
          error={viewer.error}
          position={{ current: visiblePages.indexOf(viewerPage) + 1, total: visiblePages.length }}
          disabled={merging}
          onClose={closeViewer}
          onStep={stepViewer}
          onToggle={() => togglePage(viewerPage.id)}
        />
      ) : null}
    </div>
  );
}

import { IconCheck, IconChevronLeft, IconChevronRight, IconEye, IconGripVertical, IconTrash, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

/** One page of one uploaded PDF in the page-by-page merge. */
export type MergePage = {
  /** `${fileId}:${index}` */
  id: string;
  fileId: string;
  /** 0-based page index in its PDF. */
  index: number;
  /** Included in the merged PDF. */
  selected: boolean;
  /** Removed from the grid. Kept in state so new files can be told apart from emptied ones, and so Reset can restore it. */
  deleted: boolean;
};

/** Short label and colour that tie a page back to its PDF. */
export type FileTag = { label: string; color: string; name: string };

const FILE_COLORS = ["#2563eb", "#db2777", "#059669", "#d97706", "#7c3aed", "#0891b2", "#dc2626", "#65a30d"];

export function fileTag(position: number, name: string): FileTag {
  return {
    label: position < 26 ? String.fromCharCode(65 + position) : String(position + 1),
    color: FILE_COLORS[position % FILE_COLORS.length],
    name,
  };
}

type PageGridProps = {
  pages: MergePage[];
  tags: Record<string, FileTag>;
  thumbs: Record<string, string>;
  disabled: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onMove: (fromId: string, toId: string) => void;
  onMoveBy: (id: string, direction: -1 | 1) => void;
  onView: (id: string) => void;
};

/** Thumbnail grid: click to include or exclude, drag or use the arrows to reorder. */
export function PageGrid({ pages, tags, thumbs, disabled, onToggle, onDelete, onMove, onMoveBy, onView }: PageGridProps) {
  const dragId = useRef<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  let position = 0;

  return (
    <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3" aria-label="Pages to merge">
      {pages.map((page, index) => {
        const tag = tags[page.fileId];
        if (!tag) return null;
        if (page.selected) position += 1;
        const name = `${tag.label}, page ${page.index + 1}`;
        return (
          <li
            key={page.id}
            onDragOver={(event) => {
              if (!dragId.current) return;
              event.preventDefault();
              setOverId(page.id);
            }}
            onDragLeave={() => setOverId((current) => (current === page.id ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              if (dragId.current) onMove(dragId.current, page.id);
              dragId.current = null;
              setOverId(null);
            }}
            className={cn(
              "relative flex flex-col rounded-lg border bg-theme-surface overflow-hidden transition-shadow",
              overId === page.id
                ? "border-brand-primary ring-2 ring-brand-primary/30"
                : page.selected
                  ? "border-theme-border"
                  : "border-dashed border-theme-border",
            )}
          >
            <button
              type="button"
              draggable={!disabled}
              disabled={disabled}
              onDragStart={(event) => {
                dragId.current = page.id;
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => {
                dragId.current = null;
                setOverId(null);
              }}
              onClick={() => onToggle(page.id)}
              aria-pressed={page.selected}
              aria-label={`${page.selected ? "Exclude" : "Include"} ${name}`}
              className="relative aspect-[3/4] bg-theme-surface-muted cursor-grab active:cursor-grabbing flex items-center justify-center p-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
            >
              {thumbs[page.id] ? (
                <img
                  src={thumbs[page.id]}
                  alt=""
                  draggable={false}
                  className={cn(
                    "max-h-full max-w-full object-contain shadow-sm pointer-events-none transition",
                    !page.selected && "opacity-35 grayscale",
                  )}
                />
              ) : (
                <div className="h-full w-full animate-pulse rounded bg-theme-border/40" />
              )}
              <span
                aria-hidden
                className={cn(
                  "absolute left-2 top-2 flex size-6 items-center justify-center rounded-full border-2 shadow-sm",
                  page.selected ? "border-brand-primary bg-brand-primary text-white" : "border-theme-muted bg-theme-surface",
                )}
              >
                {page.selected ? <IconCheck className="size-3.5" stroke={3} /> : null}
              </span>
              {page.selected ? (
                <span
                  aria-hidden
                  className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  {position}
                </span>
              ) : null}
            </button>

            <div className="absolute right-2 top-2 flex gap-1">
              <button
                type="button"
                onClick={() => onView(page.id)}
                aria-label={`View ${name}`}
                className={cn(tc.btnSecondary, "p-1.5 rounded-full shadow-sm")}
              >
                <IconEye className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(page.id)}
                disabled={disabled}
                aria-label={`Delete ${name}`}
                className={cn(tc.btnDanger, "p-1.5 rounded-full shadow-sm")}
              >
                <IconTrash className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-1 px-1.5 py-2">
              <button
                type="button"
                onClick={() => onMoveBy(page.id, -1)}
                disabled={index === 0 || disabled}
                aria-label={`Move ${name} earlier`}
                className={cn(tc.btnSecondary, "p-1.5")}
              >
                <IconChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex min-w-0 items-center gap-1.5">
                <IconGripVertical className="w-3.5 h-3.5 shrink-0 text-theme-muted" aria-hidden />
                <span
                  className="flex size-5 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white"
                  style={{ backgroundColor: tag.color }}
                  title={tag.name}
                  aria-hidden
                >
                  {tag.label}
                </span>
                <span className="truncate text-xs font-semibold text-theme-heading">Page {page.index + 1}</span>
              </div>
              <button
                type="button"
                onClick={() => onMoveBy(page.id, 1)}
                disabled={index === pages.length - 1 || disabled}
                aria-label={`Move ${name} later`}
                className={cn(tc.btnSecondary, "p-1.5")}
              >
                <IconChevronRight className="w-4 h-4" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type PageViewerProps = {
  page: MergePage;
  tag: FileTag;
  /** Sharp render, once ready. */
  image: string | null;
  /** Low-resolution thumbnail shown while the sharp render loads. */
  thumb: string | null;
  error: string | null;
  position: { current: number; total: number };
  disabled: boolean;
  onClose: () => void;
  onStep: (direction: -1 | 1) => void;
  onToggle: () => void;
};

/** Full-screen view of one page, with previous/next and include/exclude. */
export function PageViewer({ page, tag, image, thumb, error, position, disabled, onClose, onStep, onToggle }: PageViewerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowLeft") onStep(-1);
      else if (event.key === "ArrowRight") onStep(1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, onStep]);

  const src = image ?? thumb;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${tag.name}, page ${page.index + 1}`}
      className="fixed inset-0 z-[100] flex flex-col bg-black/85 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded text-xs font-bold"
            style={{ backgroundColor: tag.color }}
            aria-hidden
          >
            {tag.label}
          </span>
          <p className="truncate text-sm font-medium">
            {tag.name} · Page {page.index + 1}
          </p>
          <span className="shrink-0 text-xs text-white/60">
            {position.current} of {position.total}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            disabled={disabled}
            aria-pressed={page.selected}
            className={cn(page.selected ? tc.btnPrimary : tc.btnSecondary, "px-3 py-1.5 text-sm")}
          >
            {page.selected ? <IconCheck className="w-4 h-4" /> : null}
            {page.selected ? "Included" : "Include page"}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-full p-2 text-white hover:bg-white/15"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-14 pb-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <button
          type="button"
          onClick={() => onStep(-1)}
          disabled={position.current <= 1}
          aria-label="Previous page"
          className="absolute left-2 rounded-full p-2 text-white hover:bg-white/15 disabled:opacity-30"
        >
          <IconChevronLeft className="w-7 h-7" />
        </button>

        {error ? (
          <p className="max-w-sm text-center text-sm text-white/80">{error}</p>
        ) : src ? (
          <img
            src={src}
            alt={`${tag.name}, page ${page.index + 1}`}
            className={cn(
              "max-h-full max-w-full rounded bg-white object-contain shadow-2xl transition-[filter]",
              !image && "blur-[1px]",
            )}
          />
        ) : (
          <div className="size-8 animate-spin rounded-full border-2 border-white border-t-transparent" />
        )}

        <button
          type="button"
          onClick={() => onStep(1)}
          disabled={position.current >= position.total}
          aria-label="Next page"
          className="absolute right-2 rounded-full p-2 text-white hover:bg-white/15 disabled:opacity-30"
        >
          <IconChevronRight className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
}

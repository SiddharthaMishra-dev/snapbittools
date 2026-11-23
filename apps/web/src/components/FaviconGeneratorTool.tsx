import { IconCheck, IconCircleX, IconCopy, IconDownload, IconFileZip, IconLetterCase, IconPhoto } from "@tabler/icons-react";
import JSZip from "jszip";
import { useEffect, useMemo, useState } from "react";

import { FileDropzone } from "@/components/FileDropzone";
import {
  ICO_SIZES,
  PNG_OUTPUTS,
  buildHtmlSnippet,
  buildIco,
  buildManifest,
  canvasToPng,
  normalizeHex,
  renderFavicon,
  type FaviconFit,
  type FaviconFont,
  type FaviconShape,
  type FaviconSource,
  type FaviconStyle,
} from "@/lib/favicon";
import { reportProcessedFiles } from "@/lib/reportProcessed";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

type SourceMode = "image" | "text";
type LoadedImage = { file: File; url: string; image: HTMLImageElement; width: number; height: number };

const PREVIEW_SIZES = [16, 32, 48, 180, 192, 512];

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-theme-muted uppercase tracking-wider">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200",
              value === o.value ? tc.toggleActive : cn(tc.toggleInactive, "bg-theme-surface-muted"),
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-theme-muted uppercase tracking-wider">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} picker`}
          className="w-10 h-9 shrink-0 rounded-lg border border-theme-border bg-theme-surface-muted cursor-pointer p-0.5"
        />
        <input
          type="text"
          value={draft}
          spellCheck={false}
          aria-label={`${label} hex value`}
          onChange={(e) => {
            setDraft(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex) onChange(hex);
          }}
          onBlur={() => setDraft(value)}
          className={cn(tc.field, "w-full min-w-0 px-3 py-2 text-sm font-mono")}
        />
      </div>
    </div>
  );
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FaviconGeneratorTool() {
  const [mode, setMode] = useState<SourceMode>("image");
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [text, setText] = useState("S");
  const [textColor, setTextColor] = useState("#ffffff");
  const [font, setFont] = useState<FaviconFont>("sans");

  const [shape, setShape] = useState<FaviconShape>("rounded");
  const [transparent, setTransparent] = useState(true);
  const [background, setBackground] = useState("#f59e0b");
  const [padding, setPadding] = useState(0.08);
  const [fit, setFit] = useState<FaviconFit>("contain");

  const [appName, setAppName] = useState("");
  const [themeColor, setThemeColor] = useState("#ffffff");

  const [previews, setPreviews] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [copied, setCopied] = useState(false);

  // Text mode always needs a background, otherwise the letter floats on nothing.
  const effectiveTransparent = mode === "image" && transparent;

  const source: FaviconSource | null = useMemo(() => {
    if (mode === "text") return text.trim() ? { kind: "text", text, color: textColor, font } : null;
    if (!loaded) return null;
    return { kind: "image", image: loaded.image, width: loaded.width, height: loaded.height };
  }, [mode, text, textColor, font, loaded]);

  const style: FaviconStyle = useMemo(
    () => ({ shape, background: effectiveTransparent ? null : background, padding, fit }),
    [shape, effectiveTransparent, background, padding, fit],
  );

  // Re-render previews when anything changes, debounced for sliders and typing.
  useEffect(() => {
    if (!source) {
      setPreviews({});
      return;
    }
    const handle = setTimeout(() => {
      try {
        const next: Record<number, string> = {};
        for (const size of PREVIEW_SIZES) {
          const s = size === 180 ? appleStyle(style) : style;
          next[size] = renderFavicon(size, source, s).toDataURL("image/png");
        }
        setPreviews(next);
        setError(null);
      } catch (err) {
        setError((err as Error).message || "Could not render the icon");
      }
    }, 80);
    return () => clearTimeout(handle);
  }, [source, style]);

  useEffect(() => {
    return () => {
      if (loaded) URL.revokeObjectURL(loaded.url);
    };
  }, [loaded]);

  const handleFiles = (files: FileList | File[]) => {
    const file = Array.from(files)[0];
    if (!file || !file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG, WebP, SVG, or GIF).");
      return;
    }
    setError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // SVGs without width/height report 0, so give them a square canvas to fill.
      const width = img.naturalWidth || 512;
      const height = img.naturalHeight || 512;
      setLoaded({ file, url, image: img, width, height });
      if (!appName) setAppName(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This image could not be read. Try a PNG or JPG instead.");
    };
    img.src = url;
  };

  // Paste an image from the clipboard while on the image tab.
  useEffect(() => {
    if (mode !== "image") return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) handleFiles([file]);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  const snippet = buildHtmlSnippet(themeColor);

  const buildFiles = async () => {
    if (!source) throw new Error("Add an image or some text first");
    const files: { name: string; blob: Blob }[] = [];

    const icoPngs = await Promise.all(
      ICO_SIZES.map(async (size) => ({
        size,
        png: new Uint8Array(await (await canvasToPng(renderFavicon(size, source, style))).arrayBuffer()),
      })),
    );
    files.push({ name: "favicon.ico", blob: new Blob([buildIco(icoPngs)], { type: "image/x-icon" }) });

    for (const out of PNG_OUTPUTS) {
      const s = out.name === "apple-touch-icon.png" ? appleStyle(style) : style;
      files.push({ name: out.name, blob: await canvasToPng(renderFavicon(out.size, source, s)) });
    }

    const manifest = buildManifest({
      name: appName,
      shortName: appName,
      themeColor,
      backgroundColor: style.background ?? "#ffffff",
    });
    files.push({ name: "site.webmanifest", blob: new Blob([manifest], { type: "application/manifest+json" }) });
    files.push({ name: "favicon-head.html", blob: new Blob([`${snippet}\n`], { type: "text/html" }) });
    return files;
  };

  const downloadZip = async () => {
    setIsBuilding(true);
    setError(null);
    try {
      const files = await buildFiles();
      const zip = new JSZip();
      for (const f of files) zip.file(f.name, f.blob);
      downloadBlob(await zip.generateAsync({ type: "blob" }), "favicon.zip");
      reportProcessedFiles("favicon-generator", 1);
    } catch (err) {
      setError((err as Error).message || "Could not build the favicon package");
    } finally {
      setIsBuilding(false);
    }
  };

  const downloadIcoOnly = async () => {
    setError(null);
    try {
      if (!source) return;
      const icoPngs = await Promise.all(
        ICO_SIZES.map(async (size) => ({
          size,
          png: new Uint8Array(await (await canvasToPng(renderFavicon(size, source, style))).arrayBuffer()),
        })),
      );
      downloadBlob(new Blob([buildIco(icoPngs)], { type: "image/x-icon" }), "favicon.ico");
      reportProcessedFiles("favicon-generator", 1);
    } catch (err) {
      setError((err as Error).message || "Could not build favicon.ico");
    }
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Clipboard is blocked. Select the code and copy it manually.");
    }
  };

  const clearImage = () => {
    setLoaded(null);
    setPreviews({});
  };

  const showEditor = mode === "text" || loaded;

  return (
    <div className="w-full max-w-5xl flex-1 flex flex-col items-center mx-auto">
      <div className="rounded-xl shadow-lg mb-6 w-full max-w-5xl border border-theme-border bg-theme-surface px-4 py-4 sm:p-8 space-y-6">
        <div className="flex justify-center">
          <div className="inline-flex gap-1.5 rounded-xl border border-theme-border bg-theme-surface-muted/40 p-1" role="tablist">
            {(
              [
                { value: "image", label: "From image", Icon: IconPhoto },
                { value: "text", label: "From text or emoji", Icon: IconLetterCase },
              ] as const
            ).map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
                  mode === value ? tc.toggleActive : tc.toggleInactive,
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {mode === "image" && !loaded ? (
          <FileDropzone
            title="Upload your logo"
            description="Drop a square PNG or SVG for the best result. JPG, WebP, and GIF work too. You can also paste with Ctrl+V."
            buttonLabel="Select Image"
            accept="image/*"
            onFiles={handleFiles}
          />
        ) : null}

        {showEditor ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6">
            {/* Controls */}
            <div className="rounded-lg border border-theme-border bg-theme-surface-muted/30 p-5 space-y-5">
              {mode === "image" && loaded ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={loaded.url} alt="" className="w-10 h-10 rounded object-contain border border-theme-border bg-theme-surface" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-theme-heading truncate">{loaded.file.name}</p>
                      <p className="text-xs text-theme-muted">
                        {loaded.image.naturalWidth || "?"} × {loaded.image.naturalHeight || "?"}px
                        {loaded.width !== loaded.height ? " · not square" : ""}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={clearImage} className={cn(tc.btnDanger, "px-3 py-2 text-sm shrink-0")}>
                    <IconCircleX className="w-4 h-4" />
                    Remove
                  </button>
                </div>
              ) : null}

              {mode === "text" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="favicon-text" className="block text-xs font-semibold text-theme-muted uppercase tracking-wider">
                      Letters or emoji
                    </label>
                    <input
                      id="favicon-text"
                      type="text"
                      value={text}
                      maxLength={4}
                      placeholder="e.g. S, AB, or 🚀"
                      onChange={(e) => setText(e.target.value)}
                      className={cn(tc.field, "w-full px-3 py-2 text-lg")}
                    />
                    <p className="text-xs text-theme-muted">1 to 3 characters read best at 16px.</p>
                  </div>
                  <ColorField label="Text color" value={textColor} onChange={setTextColor} />
                  <Segmented
                    label="Font"
                    value={font}
                    onChange={setFont}
                    options={[
                      { value: "sans", label: "Sans" },
                      { value: "serif", label: "Serif" },
                      { value: "mono", label: "Mono" },
                    ]}
                  />
                </div>
              ) : null}

              <Segmented
                label="Shape"
                value={shape}
                onChange={setShape}
                options={[
                  { value: "square", label: "Square" },
                  { value: "rounded", label: "Rounded" },
                  { value: "circle", label: "Circle" },
                ]}
              />

              {mode === "image" ? (
                <Segmented
                  label="Fit"
                  value={fit}
                  onChange={setFit}
                  options={[
                    { value: "contain", label: "Fit whole image" },
                    { value: "cover", label: "Fill and crop" },
                  ]}
                />
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                {mode === "image" ? (
                  <label className="flex items-center gap-2 text-sm text-theme-body cursor-pointer select-none pb-2">
                    <input
                      type="checkbox"
                      checked={transparent}
                      onChange={(e) => setTransparent(e.target.checked)}
                      className="w-4 h-4 accent-amber-500"
                    />
                    Transparent background
                  </label>
                ) : null}
                {!effectiveTransparent ? <ColorField label="Background" value={background} onChange={setBackground} /> : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="favicon-padding"
                  className="flex justify-between text-xs font-semibold text-theme-muted uppercase tracking-wider"
                >
                  <span>Padding</span>
                  <span className="font-mono normal-case">{Math.round(padding * 100)}%</span>
                </label>
                <input
                  id="favicon-padding"
                  type="range"
                  min={0}
                  max={30}
                  value={Math.round(padding * 100)}
                  onChange={(e) => setPadding(Number(e.target.value) / 100)}
                  className="w-full favicon-slider"
                />
              </div>

              <div className="border-t border-theme-border pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="favicon-name" className="block text-xs font-semibold text-theme-muted uppercase tracking-wider">
                    Site name
                  </label>
                  <input
                    id="favicon-name"
                    type="text"
                    value={appName}
                    placeholder="My Website"
                    onChange={(e) => setAppName(e.target.value)}
                    className={cn(tc.field, "w-full px-3 py-2 text-sm")}
                  />
                </div>
                <ColorField label="Theme color" value={themeColor} onChange={setThemeColor} />
              </div>
            </div>

            {/* Preview */}
            <div className="space-y-4 min-w-0">
              <BrowserTabPreview icon={previews[32]} title={appName || "My Website"} />

              <div className="rounded-lg border border-theme-border bg-theme-surface-muted/30 p-4">
                <p className="text-xs font-semibold text-theme-muted uppercase tracking-wider mb-3">All sizes</p>
                <div className="flex flex-wrap items-end gap-4">
                  {PREVIEW_SIZES.map((size) => (
                    <figure key={size} className="flex flex-col items-center gap-1.5">
                      <div
                        className="checkerboard rounded flex items-center justify-center"
                        style={{ width: Math.min(size, 96), height: Math.min(size, 96) }}
                      >
                        {previews[size] ? (
                          <img
                            src={previews[size]}
                            alt={`${size}px favicon preview`}
                            width={Math.min(size, 96)}
                            height={Math.min(size, 96)}
                            style={{ imageRendering: size <= 48 ? "pixelated" : "auto" }}
                          />
                        ) : null}
                      </div>
                      <figcaption className="text-[11px] font-mono text-theme-muted">{size}</figcaption>
                    </figure>
                  ))}
                </div>
                <p className="mt-3 text-xs text-theme-muted">
                  The 180px Apple icon always gets a solid, square background because iOS adds its own rounded corners.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={downloadZip}
                  disabled={!source || isBuilding}
                  title="favicon.ico, PNG icons, site.webmanifest, and HTML snippet"
                  className={cn(tc.btnPrimary, "px-4 py-2 text-sm font-semibold whitespace-nowrap")}
                >
                  <IconFileZip className="w-4 h-4" />
                  {isBuilding ? "Building…" : "Download ZIP"}
                </button>
                <button
                  type="button"
                  onClick={downloadIcoOnly}
                  disabled={!source}
                  className={cn(tc.btnSecondary, "px-4 py-2 text-sm font-semibold whitespace-nowrap")}
                >
                  <IconDownload className="w-4 h-4" />
                  favicon.ico
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {error ? <p className={cn(tc.alertError, "text-sm rounded-lg px-3 py-2")}>{error}</p> : null}

        {showEditor ? (
          <div className="rounded-lg border border-theme-border bg-theme-surface-muted/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-theme-heading">Add this to your &lt;head&gt;</p>
                <p className="text-xs text-theme-muted">Put the files from the ZIP in your site's root folder.</p>
              </div>
              <button type="button" onClick={copySnippet} className={cn(tc.btnSecondary, "px-3 py-2 text-sm shrink-0")}>
                {copied ? <IconCheck className="w-4 h-4" /> : <IconCopy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className={cn(tc.code, "rounded-lg p-3 text-xs overflow-x-auto")}>
              <code>{snippet}</code>
            </pre>
            <ul className="text-xs text-theme-muted grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              <li>
                <span className="font-mono text-theme-body">favicon.ico</span> · 16, 32, 48px in one file
              </li>
              {PNG_OUTPUTS.map((o) => (
                <li key={o.name}>
                  <span className="font-mono text-theme-body">{o.name}</span> · {o.purpose}
                </li>
              ))}
              <li>
                <span className="font-mono text-theme-body">site.webmanifest</span> · PWA manifest
              </li>
            </ul>
          </div>
        ) : null}
      </div>

      <style>{`
        .checkerboard {
          background-color: #fff;
          background-image: linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%);
          background-size: 8px 8px;
          background-position: 0 0, 0 4px, 4px -4px, -4px 0;
        }
        .favicon-slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--brand-primary);
          cursor: pointer;
        }
        .favicon-slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--brand-primary);
          cursor: pointer;
          border: none;
        }
      `}</style>
    </div>
  );
}

/** iOS masks the icon itself and shows transparency as black, so use a full square with a solid fill. */
function appleStyle(style: FaviconStyle): FaviconStyle {
  return { ...style, shape: "square", background: style.background ?? "#ffffff" };
}

function BrowserTabPreview({ icon, title }: { icon?: string; title: string }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-label="Browser tab preview">
      {(["light", "dark"] as const).map((theme) => (
        <div
          key={theme}
          className={cn(
            "flex items-end gap-3 rounded-lg border pl-3 pr-2 pt-2",
            theme === "light" ? "bg-[#dee1e6] border-[#c8ccd2]" : "bg-[#1f2023] border-[#3a3b3f]",
          )}
        >
          <div className="flex shrink-0 items-center gap-1.5 self-center pb-0.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div
            className={cn(
              "flex flex-1 min-w-0 items-center gap-2 rounded-t-lg px-3 py-2 text-xs max-w-50",
              theme === "light" ? "bg-white text-[#1f1f1f]" : "bg-[#35363a] text-[#e8eaed]",
            )}
          >
            {icon ? (
              <img src={icon} alt="" width={16} height={16} className="shrink-0" />
            ) : (
              <span className="w-4 h-4 shrink-0 rounded-sm bg-current opacity-20" />
            )}
            <span className="truncate">{title}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

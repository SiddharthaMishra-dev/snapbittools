import {
  IconAddressBook,
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
  IconCopy,
  IconDownload,
  IconLink,
  IconLoader2,
  IconMail,
  IconMessage,
  IconPhone,
  IconPhoto,
  IconQrcode,
  IconTextSize,
  IconWifi,
} from "@tabler/icons-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { ColorField, Segmented, downloadBlob } from "@/components/ToolControls";
import {
  MAX_LOGO_SCALE,
  buildPayload,
  createMatrix,
  buildQrGeometry,
  geometryToSvg,
  styleWarnings,
  type DotStyle,
  type ErrorCorrection,
  type EyeStyle,
  type QrContent,
  type QrContentType,
  type QrLogo,
  type QrMatrix,
  type QrColors,
  type QrGeometry,
  type QrStyle,
} from "@/lib/qr";
import { reportProcessedFiles } from "@/lib/reportProcessed";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

type ContentMap = { [K in QrContentType]: Extract<QrContent, { type: K }> };
type ScanStatus = "idle" | "checking" | "ok" | "fail";

const CONTENT_TABS: { value: QrContentType; label: string; Icon: typeof IconLink }[] = [
  { value: "url", label: "Link", Icon: IconLink },
  { value: "text", label: "Text", Icon: IconTextSize },
  { value: "wifi", label: "Wi-Fi", Icon: IconWifi },
  { value: "email", label: "Email", Icon: IconMail },
  { value: "phone", label: "Phone", Icon: IconPhone },
  { value: "sms", label: "SMS", Icon: IconMessage },
  { value: "vcard", label: "Contact", Icon: IconAddressBook },
];

const INITIAL_CONTENT: ContentMap = {
  url: { type: "url", url: "" },
  text: { type: "text", text: "" },
  wifi: { type: "wifi", ssid: "", password: "", encryption: "WPA", hidden: false },
  email: { type: "email", to: "", subject: "", body: "" },
  phone: { type: "phone", phone: "" },
  sms: { type: "sms", phone: "", message: "" },
  vcard: {
    type: "vcard",
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    company: "",
    title: "",
    url: "",
  },
};

const EXPORT_SIZES = [256, 512, 1024, 2048];
const CHECK_SIZE = 720;
const LOGO_MAX_PX = 512;

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handle);
  }, [value, delay]);
  return debounced;
}

function svgToCanvas(svg: string, size: number, fillWhite: boolean): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas is not available in this browser"));
        return;
      }
      if (fillWhite) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
      }
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not draw the QR code"));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not create the PNG"))),
      "image/png",
    ),
  );
}

/** Reads a logo as a data URL, shrinking large raster images so the SVG stays small. */
function readLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("This image could not be read"));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (file.type === "image/svg+xml") {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () =>
        reject(new Error("This image could not be read. Try a PNG or JPG instead."));
      img.onload = () => {
        const longest = Math.max(img.naturalWidth, img.naturalHeight);
        if (longest <= LOGO_MAX_PX && file.type === "image/png") {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, LOGO_MAX_PX / longest);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function Field({
  id,
  label,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-theme-muted uppercase tracking-wider"
      >
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-theme-muted">{hint}</p> : null}
    </div>
  );
}

const inputClass = cn(tc.field, "w-full px-3 py-2 text-sm");

function Slider({
  id,
  label,
  display,
  min,
  max,
  value,
  onChange,
}: {
  id: string;
  label: string;
  display: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="flex justify-between text-xs font-semibold text-theme-muted uppercase tracking-wider"
      >
        <span>{label}</span>
        <span className="font-mono normal-case">{display}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full qr-slider"
      />
    </div>
  );
}

export function QrCodeGeneratorTool() {
  const [type, setType] = useState<QrContentType>("url");
  const [contents, setContents] = useState<ContentMap>(INITIAL_CONTENT);

  const [foreground, setForeground] = useState("#111827");
  const [background, setBackground] = useState("#ffffff");
  const [transparent, setTransparent] = useState(false);
  const [dotStyle, setDotStyle] = useState<DotStyle>("square");
  const [eyeStyle, setEyeStyle] = useState<EyeStyle>("square");
  const [margin, setMargin] = useState(4);
  const [errorCorrection, setErrorCorrection] = useState<ErrorCorrection>("M");

  const [logoHref, setLogoHref] = useState<string | null>(null);
  const [logoName, setLogoName] = useState("");
  const [logoScale, setLogoScale] = useState(0.22);
  const [clearBehind, setClearBehind] = useState(true);

  const [exportSize, setExportSize] = useState(1024);
  const [scanStatus, setScanStatus] = useState<ScanStatus>("idle");
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);

  const update = <K extends QrContentType>(key: K, patch: Partial<ContentMap[K]>) =>
    setContents((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));

  const payload = useDebounced(buildPayload(contents[type]), 120);
  // A logo hides part of the code, so it needs the highest error correction.
  const effectiveEc: ErrorCorrection = logoHref ? "H" : errorCorrection;

  // Colors are kept apart from shape so a color change only repaints, never re-traces.
  const colors: QrColors = useMemo(
    () => ({ foreground, background: transparent ? null : background }),
    [foreground, background, transparent],
  );
  const style: QrStyle = useMemo(
    () => ({ ...colors, dotStyle, eyeStyle, margin }),
    [colors, dotStyle, eyeStyle, margin],
  );
  const logo: QrLogo | null = useMemo(
    () => (logoHref ? { href: logoHref, scale: logoScale, clearBehind } : null),
    [logoHref, logoScale, clearBehind],
  );

  const { matrix, encodeError } = useMemo((): {
    matrix: QrMatrix | null;
    encodeError: string | null;
  } => {
    if (!payload) return { matrix: null, encodeError: null };
    try {
      return { matrix: createMatrix(payload, effectiveEc), encodeError: null };
    } catch (err) {
      return { matrix: null, encodeError: (err as Error).message };
    }
  }, [payload, effectiveEc]);

  const geometry = useMemo(
    () => (matrix ? buildQrGeometry(matrix, { dotStyle, eyeStyle, margin }, logo) : null),
    [matrix, dotStyle, eyeStyle, margin, logo],
  );
  const warnings = useMemo(() => styleWarnings(style, matrix), [style, matrix]);

  // Decode the rendered code in the browser to confirm it scans back to the same text.
  useEffect(() => {
    if (!geometry || !payload) {
      setScanStatus("idle");
      return;
    }
    let cancelled = false;
    setScanStatus("checking");
    const handle = setTimeout(async () => {
      try {
        const svg = geometryToSvg(geometry, colors, CHECK_SIZE);
        const [{ default: jsQR }, canvas] = await Promise.all([
          import("jsqr"),
          svgToCanvas(svg, CHECK_SIZE, true),
        ]);
        const ctx = canvas.getContext("2d");
        if (!ctx || cancelled) return;
        const { data } = ctx.getImageData(0, 0, CHECK_SIZE, CHECK_SIZE);
        const result = jsQR(data, CHECK_SIZE, CHECK_SIZE, { inversionAttempts: "attemptBoth" });
        if (!cancelled) setScanStatus(result?.data === payload ? "ok" : "fail");
      } catch {
        if (!cancelled) setScanStatus("fail");
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [geometry, colors, payload]);

  const fileBase = `qr-code-${type}`;

  const downloadSvg = () => {
    if (!geometry) return;
    const svg = geometryToSvg(geometry, colors, exportSize);
    downloadBlob(
      new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`], { type: "image/svg+xml" }),
      `${fileBase}.svg`,
    );
    reportProcessedFiles("qr-code-generator", 1);
  };

  const pngBlob = async () => {
    if (!geometry) throw new Error("Nothing to export yet");
    return canvasToBlob(
      await svgToCanvas(geometryToSvg(geometry, colors, exportSize), exportSize, false),
    );
  };

  const downloadPng = async () => {
    setActionError(null);
    try {
      downloadBlob(await pngBlob(), `${fileBase}.png`);
      reportProcessedFiles("qr-code-generator", 1);
    } catch (err) {
      setActionError((err as Error).message || "Could not create the PNG");
    }
  };

  const copyImage = async () => {
    setActionError(null);
    try {
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        throw new Error("This browser can't copy images. Download the PNG instead.");
      }
      // Pass the promise straight in so Safari keeps the user gesture.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob() })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      reportProcessedFiles("qr-code-generator", 1);
    } catch (err) {
      setActionError((err as Error).message || "Clipboard is blocked. Download the PNG instead.");
    }
  };

  const handleLogo = async (file: File | undefined) => {
    if (!file) return;
    setActionError(null);
    if (!file.type.startsWith("image/")) {
      setActionError("Please choose an image file (PNG, JPG, WebP, or SVG).");
      return;
    }
    try {
      setLogoHref(await readLogo(file));
      setLogoName(file.name);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const removeLogo = () => {
    setLogoHref(null);
    setLogoName("");
    if (logoInput.current) logoInput.current.value = "";
  };

  const wifi = contents.wifi;
  const vcard = contents.vcard;

  return (
    <div className="w-full max-w-7xl flex-1 flex flex-col items-center mx-auto">
      <div className="rounded-xl shadow-lg mb-6 w-full max-w-7xl border border-theme-border bg-theme-surface px-4 py-4 sm:p-8 space-y-6">
        <div className="flex justify-center">
          <div
            className="inline-flex flex-wrap justify-center gap-1.5 rounded-xl border border-theme-border bg-theme-surface-muted/40 p-1"
            role="tablist"
            aria-label="QR code content type"
          >
            {CONTENT_TABS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={type === value}
                onClick={() => setType(value)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
                  type === value ? tc.toggleActive : tc.toggleInactive,
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-6">
          {/* Controls */}
          <div className="space-y-6 min-w-0">
            <div className="rounded-lg border border-theme-border bg-theme-surface-muted/30 p-6 space-y-6">
              {type === "url" ? (
                <Field
                  id="qr-url"
                  label="Website or link"
                  hint="Paste or type the web address you want people to open."
                >
                  <input
                    id="qr-url"
                    type="url"
                    inputMode="url"
                    value={contents.url.url}
                    placeholder="example.com/menu"
                    onChange={(e) => update("url", { url: e.target.value })}
                    className={inputClass}
                  />
                </Field>
              ) : null}

              {type === "text" ? (
                <Field
                  id="qr-text"
                  label="Text"
                  hint={`${contents.text.text.length} characters. Shorter text gives a simpler, easier-to-scan code.`}
                >
                  <textarea
                    id="qr-text"
                    rows={4}
                    value={contents.text.text}
                    placeholder="Any text, a coupon code, or a short note"
                    onChange={(e) => update("text", { text: e.target.value })}
                    className={cn(inputClass, "resize-y")}
                  />
                </Field>
              ) : null}

              {type === "wifi" ? (
                <div className="space-y-6">
                  <Field
                    id="qr-ssid"
                    label="Wi-Fi name"
                  >
                    <input
                      id="qr-ssid"
                      type="text"
                      autoComplete="off"
                      value={wifi.ssid}
                      placeholder="Cafe Guest"
                      onChange={(e) => update("wifi", { ssid: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  {wifi.encryption !== "nopass" ? (
                    <Field
                      id="qr-wifi-pass"
                      label="Password"
                    >
                      <input
                        id="qr-wifi-pass"
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        value={wifi.password}
                        onChange={(e) => update("wifi", { password: e.target.value })}
                        className={cn(inputClass, "font-mono")}
                      />
                    </Field>
                  ) : null}
                  <Segmented
                    label="Password type"
                    value={wifi.encryption}
                    onChange={(encryption) => update("wifi", { encryption })}
                    options={[
                      { value: "WPA", label: "Standard (most common)" },
                      { value: "WEP", label: "Older (WEP)" },
                      { value: "nopass", label: "No password" },
                    ]}
                  />
                  <label className="flex items-center gap-2 text-sm text-theme-body cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={wifi.hidden}
                      onChange={(e) => update("wifi", { hidden: e.target.checked })}
                      className="w-4 h-4 accent-amber-500"
                    />
                    Network is hidden
                  </label>
                  <p className="text-xs text-theme-muted">
                    Guests scan the code to join without typing the password. It stays on your
                    device: nothing is uploaded.
                  </p>
                </div>
              ) : null}

              {type === "email" ? (
                <div className="space-y-6">
                  <Field
                    id="qr-email-to"
                    label="Email address"
                  >
                    <input
                      id="qr-email-to"
                      type="email"
                      value={contents.email.to}
                      placeholder="hello@example.com"
                      onChange={(e) => update("email", { to: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    id="qr-email-subject"
                    label="Subject (optional)"
                  >
                    <input
                      id="qr-email-subject"
                      type="text"
                      value={contents.email.subject}
                      onChange={(e) => update("email", { subject: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    id="qr-email-body"
                    label="Message (optional)"
                  >
                    <textarea
                      id="qr-email-body"
                      rows={3}
                      value={contents.email.body}
                      onChange={(e) => update("email", { body: e.target.value })}
                      className={cn(inputClass, "resize-y")}
                    />
                  </Field>
                </div>
              ) : null}

              {type === "phone" ? (
                <Field
                  id="qr-phone"
                  label="Phone number"
                  hint="Include the country code, like +1 or +91, so it works anywhere."
                >
                  <input
                    id="qr-phone"
                    type="tel"
                    value={contents.phone.phone}
                    placeholder="+1 555 010 0100"
                    onChange={(e) => update("phone", { phone: e.target.value })}
                    className={inputClass}
                  />
                </Field>
              ) : null}

              {type === "sms" ? (
                <div className="space-y-6">
                  <Field
                    id="qr-sms-phone"
                    label="Phone number"
                  >
                    <input
                      id="qr-sms-phone"
                      type="tel"
                      value={contents.sms.phone}
                      placeholder="+1 555 010 0100"
                      onChange={(e) => update("sms", { phone: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    id="qr-sms-message"
                    label="Message (optional)"
                  >
                    <textarea
                      id="qr-sms-message"
                      rows={3}
                      value={contents.sms.message}
                      onChange={(e) => update("sms", { message: e.target.value })}
                      className={cn(inputClass, "resize-y")}
                    />
                  </Field>
                </div>
              ) : null}

              {type === "vcard" ? (
                <div className="space-y-6">
                  {(
                    [
                      { key: "firstName", label: "First name", type: "text" },
                      { key: "lastName", label: "Last name", type: "text" },
                      { key: "phone", label: "Phone", type: "tel" },
                      { key: "email", label: "Email", type: "email" },
                      { key: "company", label: "Company", type: "text" },
                      { key: "title", label: "Job title", type: "text" },
                      { key: "url", label: "Website", type: "url" },
                    ] as const
                  ).map((f) => (
                    <Field
                      key={f.key}
                      id={`qr-vcard-${f.key}`}
                      label={f.label}
                    >
                      <input
                        id={`qr-vcard-${f.key}`}
                        type={f.type}
                        value={vcard[f.key]}
                        onChange={(e) =>
                          update("vcard", { [f.key]: e.target.value } as Partial<
                            ContentMap["vcard"]
                          >)
                        }
                        className={inputClass}
                      />
                    </Field>
                  ))}
                  <p className="text-xs text-theme-muted">
                    Scanning saves you as a contact. Fewer fields make a simpler code.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="rounded-lg border border-theme-border bg-theme-surface-muted/30 p-6 space-y-6">
              <p className="text-sm font-semibold text-theme-heading">Look and feel</p>
              <ColorField
                label="QR code color"
                value={foreground}
                onChange={setForeground}
              />
              {transparent ? null : (
                <ColorField
                  label="Background color"
                  value={background}
                  onChange={setBackground}
                />
              )}
              <label className="flex items-center gap-2 text-sm text-theme-body cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                  className="w-4 h-4 accent-amber-500"
                />
                No background (see-through)
              </label>
              <Segmented
                label="Dot shape"
                value={dotStyle}
                onChange={setDotStyle}
                options={[
                  { value: "square", label: "Square" },
                  { value: "rounded", label: "Rounded" },
                  { value: "dots", label: "Dots" },
                ]}
              />
              <Segmented
                label="Corner shape"
                value={eyeStyle}
                onChange={setEyeStyle}
                options={[
                  { value: "square", label: "Square" },
                  { value: "rounded", label: "Rounded" },
                  { value: "circle", label: "Circle" },
                ]}
              />
              <div className="space-y-1.5">
                <Slider
                  id="qr-margin"
                  label="Border space"
                  display={String(margin)}
                  min={2}
                  max={10}
                  value={margin}
                  onChange={setMargin}
                />
                <p className="text-xs text-theme-muted">
                  Empty space around the code. Phones scan it more easily with some space.
                </p>
              </div>
              <div className="space-y-1.5">
                <Segmented
                  label="Scan safety"
                  value={effectiveEc}
                  onChange={setErrorCorrection}
                  options={(
                    [
                      ["L", "Low"],
                      ["M", "Medium"],
                      ["Q", "High"],
                      ["H", "Highest"],
                    ] as const
                  ).map(([level, label]) => ({
                    value: level,
                    label,
                    disabled: Boolean(logoHref) && level !== "H",
                  }))}
                />
                <p className="text-xs text-theme-muted">
                  {logoHref
                    ? "Set to Highest while you use a logo, so the code still scans."
                    : "Higher keeps the code working even if it gets scratched or partly covered, but adds more dots."}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-theme-border bg-theme-surface-muted/30 p-6 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-theme-heading">Logo</p>
                <input
                  ref={logoInput}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Upload a logo"
                  onChange={(e) => handleLogo(e.target.files?.[0])}
                />
                {logoHref ? (
                  <button
                    type="button"
                    onClick={removeLogo}
                    className={cn(tc.btnDanger, "px-3 py-1.5 text-sm shrink-0")}
                  >
                    <IconCircleX className="w-4 h-4" />
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => logoInput.current?.click()}
                    className={cn(tc.btnSecondary, "px-3 py-1.5 text-sm shrink-0")}
                  >
                    <IconPhoto className="w-4 h-4" />
                    Add logo
                  </button>
                )}
              </div>
              {logoHref ? (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={logoHref}
                      alt=""
                      className="w-10 h-10 rounded object-contain border border-theme-border bg-theme-surface"
                    />
                    <p className="text-sm text-theme-body truncate">{logoName}</p>
                  </div>
                  <div className="space-y-6">
                    <Slider
                      id="qr-logo-size"
                      label="Logo size"
                      display={`${Math.round(logoScale * 100)}%`}
                      min={12}
                      max={Math.round(MAX_LOGO_SCALE * 100)}
                      value={Math.round(logoScale * 100)}
                      onChange={(v) => setLogoScale(v / 100)}
                    />
                    <label className="flex items-center gap-2 text-sm text-theme-body cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={clearBehind}
                        onChange={(e) => setClearBehind(e.target.checked)}
                        className="w-4 h-4 accent-amber-500"
                      />
                      Remove dots behind the logo
                    </label>
                  </div>
                </>
              ) : (
                <p className="text-xs text-theme-muted">
                  Add your logo to the middle of the code. A square image works best.
                </p>
              )}
            </div>
          </div>

          {/* Preview */}
          <div className="space-y-4 min-w-0 lg:sticky lg:top-24 self-start w-full">
            <div
              className={cn(
                "rounded-lg border border-theme-border p-4 flex items-center justify-center aspect-square",
                transparent ? "qr-checkerboard" : "bg-theme-surface-muted/30",
              )}
            >
              {geometry ? (
                <QrPreview
                  geometry={geometry}
                  colors={colors}
                  label={`QR code for: ${payload.length > 120 ? `${payload.slice(0, 120)}…` : payload}`}
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-center text-theme-muted px-6">
                  <IconQrcode
                    className="w-16 h-16 opacity-40"
                    stroke={1.25}
                  />
                  <p className="text-sm">
                    {encodeError ?? "Fill in the details and your QR code appears here."}
                  </p>
                </div>
              )}
            </div>

            {matrix ? (
              <div
                className="space-y-2"
                aria-live="polite"
              >
                <ScanBadge status={scanStatus} />
                {warnings.map((w) => (
                  <p
                    key={w.id}
                    className={cn(tc.badgeWarn, "flex gap-2 text-xs rounded-lg px-3 py-2")}
                  >
                    <IconAlertTriangle className="w-4 h-4 shrink-0" />
                    {w.message}
                  </p>
                ))}
              </div>
            ) : null}

            <div className="space-y-3">
              <Segmented
                label="Image size"
                value={String(exportSize)}
                onChange={(v) => setExportSize(Number(v))}
                options={EXPORT_SIZES.map((s) => ({ value: String(s), label: `${s}px` }))}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={downloadPng}
                  disabled={!matrix}
                  className={cn(tc.btnPrimary, "px-4 py-2 text-sm font-semibold whitespace-nowrap")}
                >
                  <IconDownload className="w-4 h-4" />
                  PNG
                </button>
                <button
                  type="button"
                  onClick={downloadSvg}
                  disabled={!matrix}
                  title="Vector file that stays sharp at any print size"
                  className={cn(
                    tc.btnSecondary,
                    "px-4 py-2 text-sm font-semibold whitespace-nowrap",
                  )}
                >
                  <IconDownload className="w-4 h-4" />
                  SVG
                </button>
                <button
                  type="button"
                  onClick={copyImage}
                  disabled={!matrix}
                  className={cn(
                    tc.btnSecondary,
                    "px-4 py-2 text-sm font-semibold whitespace-nowrap",
                  )}
                >
                  {copied ? (
                    <IconCircleCheck className="w-4 h-4" />
                  ) : (
                    <IconCopy className="w-4 h-4" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-xs text-theme-muted">
                This code never expires. No sign-up, no tracking.
              </p>
            </div>
          </div>
        </div>

        {actionError ? (
          <p className={cn(tc.alertError, "text-sm rounded-lg px-3 py-2")}>{actionError}</p>
        ) : null}
      </div>

      <style>{`
        .qr-checkerboard {
          background-color: #fff;
          background-image: linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%);
          background-size: 16px 16px;
          background-position: 0 0, 0 8px, 8px -8px, -8px 0;
        }
        .qr-slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--brand-primary);
          cursor: pointer;
        }
        .qr-slider::-moz-range-thumb {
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

/**
 * Inline SVG preview. The large path strings only change with content or shape,
 * so React leaves them alone during a color drag and just updates the fills.
 */
function QrPreview({
  geometry: g,
  colors,
  label,
}: {
  geometry: QrGeometry;
  colors: QrColors;
  label: string;
}) {
  const fg = colors.foreground;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${g.origin} ${g.origin} ${g.total} ${g.total}`}
      className="w-full h-full max-w-[420px] max-h-[420px]"
    >
      {colors.background ? (
        <rect
          x={g.origin}
          y={g.origin}
          width={g.total}
          height={g.total}
          fill={colors.background}
        />
      ) : null}
      <path
        fill={fg}
        shapeRendering={g.crisp ? "crispEdges" : undefined}
        d={g.data}
      />
      <path
        fill={fg}
        fillRule="evenodd"
        d={g.eyesOuter}
      />
      <path
        fill={fg}
        d={g.eyesInner}
      />
      {g.plate ? (
        <rect
          x={g.plate.x}
          y={g.plate.y}
          width={g.plate.size}
          height={g.plate.size}
          rx={g.plate.rx}
          fill={colors.background ?? "#ffffff"}
        />
      ) : null}
      {g.image ? (
        <image
          x={g.image.x}
          y={g.image.y}
          width={g.image.size}
          height={g.image.size}
          preserveAspectRatio="xMidYMid meet"
          href={g.image.href}
        />
      ) : null}
    </svg>
  );
}

function ScanBadge({ status }: { status: ScanStatus }) {
  if (status === "idle") return null;
  if (status === "checking") {
    return (
      <p className="flex items-center gap-2 text-xs text-theme-muted px-1">
        <IconLoader2 className="w-4 h-4 animate-spin" />
        Checking that it scans…
      </p>
    );
  }
  if (status === "ok") {
    return (
      <p className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 px-1">
        <IconCircleCheck className="w-4 h-4" />
        Scans correctly. We tested it and it opens your exact content.
      </p>
    );
  }
  return (
    <p className={cn(tc.alertError, "flex gap-2 text-xs rounded-lg px-3 py-2")}>
      <IconAlertTriangle className="w-4 h-4 shrink-0" />
      May not scan. Try darker dots on a lighter background, a smaller logo, square dots, or
      higher scan safety, then test with your phone.
    </p>
  );
}

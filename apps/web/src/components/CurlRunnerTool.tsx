import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  IconAlertTriangle,
  IconCheck,
  IconCopy,
  IconDownload,
  IconPlayerPlayFilled,
  IconPlayerStopFilled,
  IconPlus,
  IconShieldLock,
  IconTerminal2,
  IconTrash,
  IconAdjustmentsHorizontal,
  IconChevronDown,
  IconX,
} from "@tabler/icons-react";

import {
  buildUrl,
  CurlParseError,
  isForbiddenHeader,
  kv,
  parseCurl,
  splitUrl,
  toCurl,
  type BodyMode,
  type CurlRequest,
  type FormField,
  type KeyValue,
} from "@/lib/curl";
import {
  blobToDataUrl,
  classifyBody,
  formatBytes,
  hexDump,
  imageBlobToPng,
  isTextKind,
  responseFileName,
  type ResponseKind,
} from "@/lib/httpResponse";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

const SAMPLES: { label: string; command: string }[] = [
  {
    label: "JSON GET",
    command: `curl 'https://jsonplaceholder.typicode.com/posts?userId=1&_limit=3' \\
  -H 'Accept: application/json'`,
  },
  {
    label: "JSON POST",
    command: `curl -X POST 'https://jsonplaceholder.typicode.com/posts' \\
  -H 'Content-Type: application/json' \\
  --data-raw '{"title":"Hello","body":"Sent from SnapBit","userId":1}'`,
  },
  {
    label: "Image (blob)",
    command: `curl 'https://httpbin.org/image/png' -H 'Accept: image/png'`,
  },
];

/** Bodies larger than this are shown without syntax colours to keep the page responsive. */
const HIGHLIGHT_LIMIT = 400_000;
/** Text bodies larger than this are cut in the viewer. Copy and Download still use the whole body. */
const DISPLAY_LIMIT = 2_000_000;

type RunResult = {
  ok: boolean;
  status: number;
  statusText: string;
  redirected: boolean;
  finalUrl: string;
  timeMs: number;
  size: number;
  headers: [string, string][];
  kind: ResponseKind;
  mime: string;
  blob: Blob;
  text: string | null;
  json: unknown;
  jsonError: boolean;
  objectUrl: string | null;
  hex: string | null;
  fileName: string;
};

type RunError = { title: string; detail: ReactNode };

type Tab = "params" | "headers" | "body";

function emptyRequest(): CurlRequest {
  return { method: "GET", url: "", params: [], headers: [], bodyMode: "none", rawBody: "", formFields: [], warnings: [] };
}

export function CurlRunnerTool() {
  const [command, setCommand] = useState("");
  const [request, setRequest] = useState<CurlRequest | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("params");
  const [includeCookies, setIncludeCookies] = useState(false);
  const [timeoutSec, setTimeoutSec] = useState(30);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<RunError | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  /** The command text the editor was last filled from, so Run knows whether the editor is current. */
  const [loadedCommand, setLoadedCommand] = useState<string | null>(null);
  const [pending, setPending] = useState<{ method: string; url: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const responseRef = useRef<HTMLDivElement>(null);

  const loadCommand = useCallback((text: string) => {
    try {
      const parsed = parseCurl(text);
      setRequest(parsed);
      setLoadedCommand(text);
      setParseError(null);
      setTab(parsed.bodyMode !== "none" ? "body" : parsed.params.length > 0 ? "params" : "headers");
      return parsed;
    } catch (error) {
      setParseError(error instanceof CurlParseError ? error.message : "Could not read that cURL command.");
      return null;
    }
  }, []);

  // Free the previous blob URL when a new response replaces it.
  useEffect(() => {
    const url = result?.objectUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [result]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Bring the response into view as soon as a request starts, so the loading state is visible.
  useEffect(() => {
    if (!running) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    responseRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [running]);

  const update = useCallback((patch: Partial<CurlRequest>) => {
    setRequest((current) => ({ ...(current ?? emptyRequest()), ...patch }));
  }, []);

  const req = request ?? emptyRequest();
  const fullUrl = buildUrl(req);
  const blockedHeaders = req.headers.filter((h) => h.enabled && h.key && isForbiddenHeader(h.key));
  const missingFiles = req.bodyMode === "multipart" ? req.formFields.filter((f) => f.enabled && f.type === "file" && !f.file) : [];
  const generatedCurl = useMemo(() => (request ? toCurl(request) : ""), [request]);

  const send = useCallback(
    async (target: CurlRequest) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      let timedOut = false;
      const timer = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutSec * 1000);

      const url = buildUrl(target);
      setRunning(true);
      setPending({ method: target.method, url });
      setRunError(null);
      setResult(null);

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch {
        setRunError({ title: "That URL is not valid", detail: "Check the URL field. It should start with https:// or http://." });
        setRunning(false);
        window.clearTimeout(timer);
        return;
      }

      const headers = new Headers();
      for (const h of target.headers) {
        if (!h.enabled || !h.key || isForbiddenHeader(h.key)) continue;
        if (target.bodyMode === "multipart" && h.key.toLowerCase() === "content-type") continue;
        try {
          headers.append(h.key, h.value);
        } catch {
          // Invalid header name or value; skip it rather than failing the whole request.
        }
      }

      let body: BodyInit | undefined;
      const canHaveBody = target.method !== "GET" && target.method !== "HEAD";
      if (canHaveBody) {
        if (target.bodyMode === "raw") body = target.rawBody;
        else if (target.bodyMode === "urlencoded") {
          const params = new URLSearchParams();
          for (const f of target.formFields) if (f.enabled && f.key) params.append(f.key, f.value);
          body = params;
        } else if (target.bodyMode === "multipart") {
          const form = new FormData();
          for (const f of target.formFields) {
            if (!f.enabled || !f.key) continue;
            if (f.type === "file") {
              if (f.file) form.append(f.key, f.file, f.file.name);
            } else form.append(f.key, f.value);
          }
          body = form;
        }
      }

      const started = performance.now();
      try {
        const response = await fetch(url, {
          method: target.method,
          headers,
          body,
          signal: controller.signal,
          credentials: includeCookies ? "include" : "omit",
          redirect: "follow",
          cache: "no-store",
        });
        const blob = await response.blob();
        const timeMs = performance.now() - started;
        const contentType = response.headers.get("content-type") ?? blob.type ?? "";
        const { kind, mime } = await classifyBody(blob, contentType);

        let text: string | null = null;
        let json: unknown = undefined;
        let jsonError = false;
        if (isTextKind(kind)) {
          text = await blob.text();
          if (kind === "json") {
            try {
              json = JSON.parse(text);
            } catch {
              jsonError = true;
            }
          }
        }

        let objectUrl: string | null = null;
        let hex: string | null = null;
        if (!isTextKind(kind) && kind !== "empty") {
          const typed = blob.type === mime ? blob : new Blob([blob], { type: mime });
          objectUrl = URL.createObjectURL(typed);
          if (kind === "binary") hex = hexDump(new Uint8Array(await blob.slice(0, 512).arrayBuffer()));
        }

        setResult({
          ok: response.ok,
          status: response.status,
          statusText: response.statusText,
          redirected: response.redirected,
          finalUrl: response.url || url,
          timeMs,
          size: blob.size,
          headers: [...response.headers.entries()],
          kind,
          mime,
          blob,
          text,
          json,
          jsonError,
          objectUrl,
          hex,
          fileName: responseFileName(response.url || url, response.headers.get("content-disposition"), mime),
        });
      } catch (error) {
        if (controller.signal.aborted) {
          setRunError(
            timedOut
              ? { title: `No response after ${timeoutSec} seconds`, detail: "The request was cancelled. Raise the timeout and try again." }
              : { title: "Request cancelled", detail: "You stopped the request before a response arrived." },
          );
        } else {
          setRunError(explainFetchError(parsedUrl, error));
        }
      } finally {
        window.clearTimeout(timer);
        if (abortRef.current === controller) {
          abortRef.current = null;
          setRunning(false);
        }
      }
    },
    [includeCookies, timeoutSec],
  );

  const runFromCommand = () => {
    // Keep the user's edits when the editor was filled from this exact command.
    if (request && loadedCommand === command) {
      void send(request);
      return;
    }
    const parsed = loadCommand(command);
    if (parsed) void send(parsed);
  };

  const toggleAdvanced = () => {
    if (showAdvanced) {
      setShowAdvanced(false);
      return;
    }
    if (!request || loadedCommand !== command) {
      if (!loadCommand(command)) return;
    }
    setShowAdvanced(true);
  };

  const cancel = () => abortRef.current?.abort();

  const clearAll = () => {
    abortRef.current?.abort();
    setCommand("");
    setRequest(null);
    setLoadedCommand(null);
    setShowAdvanced(false);
    setParseError(null);
    setResult(null);
    setRunError(null);
  };

  return (
    <main className="w-full max-w-6xl mx-auto space-y-6">
      {/* 1. Paste */}
      <section className="rounded-xl shadow-lg border border-theme-border bg-theme-surface p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-theme-heading flex items-center gap-2">
            <IconTerminal2 className="w-5 h-5 text-brand-primary" />
            Paste a cURL command
          </h2>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setCommand(sample.command);
                  loadCommand(sample.command);
                }}
                className={cn(tc.btnSecondary, "px-3 py-1 text-xs")}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
        <textarea
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData("text");
            const target = event.currentTarget;
            // Only auto-load when the paste replaces the whole box.
            if (target.selectionStart === 0 && target.selectionEnd === target.value.length) {
              window.setTimeout(() => loadCommand(pasted), 0);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              runFromCommand();
            }
          }}
          placeholder={`curl 'https://api.example.com/users?page=1' \\\n  -H 'Authorization: Bearer <token>'`}
          className={cn(tc.field, "w-full h-36 p-3 font-mono text-sm resize-y")}
          spellCheck={false}
          autoComplete="off"
          aria-label="cURL command"
        />
        {parseError && (
          <p className="text-sm text-red-500 flex items-center gap-1.5">
            <IconAlertTriangle className="w-4 h-4 shrink-0" />
            {parseError}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {running ? (
            <button type="button" onClick={cancel} className={cn(tc.btnDanger, "px-4 py-2")}>
              <IconPlayerStopFilled className="w-4 h-4" />
              Cancel
            </button>
          ) : (
            <button type="button" onClick={runFromCommand} disabled={!command.trim()} className={cn(tc.btnPrimary, "px-4 py-2")}>
              <IconPlayerPlayFilled className="w-4 h-4" />
              Run
            </button>
          )}
          <button
            type="button"
            onClick={toggleAdvanced}
            disabled={!command.trim() && !showAdvanced}
            aria-expanded={showAdvanced}
            aria-controls="curl-advanced"
            className={cn(tc.btn, "px-4 py-2", showAdvanced ? "theme-btn-primary" : "theme-btn-secondary")}
          >
            <IconAdjustmentsHorizontal className="w-4 h-4" />
            Advanced settings
            <IconChevronDown className={cn("w-4 h-4 transition-transform duration-200", showAdvanced && "rotate-180")} />
          </button>
          <button type="button" onClick={clearAll} className={cn(tc.btnDanger, "px-4 py-2")}>
            <IconTrash className="w-4 h-4" />
            Clear
          </button>
          <span className="self-center text-xs text-theme-muted hidden sm:inline">Ctrl/⌘ + Enter to run</span>
        </div>
      </section>

      {/* 2. Advanced settings: collapsed until the user opens it */}
      <div
        id="curl-advanced"
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
          showAdvanced && request ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 !mt-0",
        )}
        inert={!(showAdvanced && request)}
      >
        <div className="overflow-hidden min-h-0">
          {request && (
            <section className="rounded-xl border border-theme-border bg-theme-surface p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={METHODS.includes(req.method) ? req.method : "__custom"}
                  onChange={(event) => update({ method: event.target.value === "__custom" ? req.method : event.target.value })}
                  className={cn(tc.field, "px-3 py-2 font-mono text-sm font-semibold sm:w-32")}
                  aria-label="HTTP method"
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                  {!METHODS.includes(req.method) && <option value="__custom">{req.method}</option>}
                </select>
                <input
                  value={fullUrl}
                  onChange={(event) => {
                    const { base, params } = splitUrl(event.target.value);
                    update({ url: base, params: mergeParams(req.params, params) });
                  }}
                  className={cn(tc.field, "flex-1 min-w-0 px-3 py-2 font-mono text-sm")}
                  spellCheck={false}
                  autoComplete="off"
                  aria-label="Request URL"
                />
                {running ? (
                  <button type="button" onClick={cancel} className={cn(tc.btnDanger, "px-5 py-2")}>
                    <IconPlayerStopFilled className="w-4 h-4" />
                    Cancel
                  </button>
                ) : (
                  <button type="button" onClick={() => void send(req)} disabled={!req.url} className={cn(tc.btnPrimary, "px-5 py-2")}>
                    <IconPlayerPlayFilled className="w-4 h-4" />
                    Send
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1 border-b border-theme-border">
                {(
                  [
                    ["params", `Params${countLabel(req.params)}`],
                    ["headers", `Headers${countLabel(req.headers)}`],
                    ["body", req.bodyMode === "none" ? "Body" : `Body · ${BODY_LABELS[req.bodyMode]}`],
                  ] as [Tab, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={cn(
                      "px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
                      tab === id
                        ? "border-brand-primary text-theme-heading"
                        : "border-transparent text-theme-muted hover:text-theme-heading",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab === "params" && (
                <KeyValueEditor rows={req.params} onChange={(params) => update({ params })} keyLabel="Parameter" addLabel="Add parameter" />
              )}

              {tab === "headers" && (
                <div className="space-y-3">
                  <KeyValueEditor
                    rows={req.headers}
                    onChange={(headers) => update({ headers })}
                    keyLabel="Header"
                    addLabel="Add header"
                    flag={(row) => (row.enabled && row.key && isForbiddenHeader(row.key) ? "Browser won't send" : null)}
                  />
                  {blockedHeaders.length > 0 && (
                    <p className="text-xs text-theme-muted">
                      Browsers don't let a web page set {blockedHeaders.map((h) => h.key).join(", ")}. They are left out of the request. Use
                      the <em>Include browser cookies</em> option below if you need your cookies for this site.
                    </p>
                  )}
                </div>
              )}

              {tab === "body" && (
                <BodyEditor
                  request={req}
                  onChange={update}
                  warnNoBody={req.bodyMode !== "none" && (req.method === "GET" || req.method === "HEAD")}
                />
              )}

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-theme-body">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={includeCookies} onChange={(event) => setIncludeCookies(event.target.checked)} />
                  Include browser cookies
                </label>
                <label className="flex items-center gap-2">
                  Timeout
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={timeoutSec}
                    onChange={(event) => setTimeoutSec(Math.max(1, Math.min(600, Number(event.target.value) || 30)))}
                    className={cn(tc.field, "w-20 px-2 py-1 text-sm")}
                  />
                  s
                </label>
              </div>

              {(req.warnings.length > 0 || missingFiles.length > 0) && (
                <ul className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-1 text-sm text-theme-body">
                  {req.warnings.map((w) => (
                    <li key={w} className="flex gap-2">
                      <IconAlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                      {w}
                    </li>
                  ))}
                  {missingFiles.map((f) => (
                    <li key={f.id} className="flex gap-2">
                      <IconAlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                      Choose a file for “{f.key}” on the Body tab. It won't be sent until you do.
                    </li>
                  ))}
                </ul>
              )}

              <details className="group">
                <summary className="cursor-pointer text-sm font-medium text-theme-heading select-none">cURL for this request</summary>
                <div className="mt-2 relative">
                  <pre className={cn(tc.code, "rounded-lg p-3 pr-24 text-xs font-mono whitespace-pre-wrap break-all")}>{generatedCurl}</pre>
                  <CopyButton getText={() => generatedCurl} className="absolute top-2 right-2" />
                </div>
              </details>
            </section>
          )}
        </div>
      </div>

      {/* 3. Response */}
      {(running || result || runError) && (
        <div ref={responseRef} className="scroll-mt-24">
          <ResponsePanel running={running} pending={pending} onCancel={cancel} result={result} error={runError} />
        </div>
      )}

      <div className="bg-theme-surface-muted border border-theme-border rounded-lg p-3 flex items-start gap-3">
        <IconShieldLock className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
        <div className="text-sm text-theme-body">
          <p className="font-semibold">Sent straight from your browser</p>
          <p className="mt-1 text-theme-muted">
            The request goes from this tab to the API you entered. SnapBit has no server in between, so your tokens and responses are not
            uploaded or logged. Because it is a browser request, the API must allow cross-origin (CORS) calls.
          </p>
        </div>
      </div>
    </main>
  );
}

const BODY_LABELS: Record<BodyMode, string> = {
  none: "None",
  raw: "Raw",
  urlencoded: "Form URL-encoded",
  multipart: "Multipart form",
};

function countLabel(rows: KeyValue[]): string {
  const n = rows.filter((r) => r.enabled && r.key).length;
  return n > 0 ? ` (${n})` : "";
}

/** Keep row ids (and disabled rows) stable while the user types in the URL box. */
function mergeParams(previous: KeyValue[], next: KeyValue[]): KeyValue[] {
  const enabled = previous.filter((p) => p.enabled);
  const merged = next.map((p, i) => (enabled[i] ? { ...enabled[i], key: p.key, value: p.value } : p));
  return [...merged, ...previous.filter((p) => !p.enabled)];
}

function explainFetchError(url: URL, error: unknown): RunError {
  const pageIsHttps = typeof window !== "undefined" && window.location.protocol === "https:";
  if (pageIsHttps && url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    return {
      title: "Blocked: plain HTTP from an HTTPS page",
      detail: "Browsers block http:// requests from a secure page. Try the https:// version of the URL.",
    };
  }
  const message = error instanceof Error ? error.message : String(error);
  return {
    title: "The browser couldn't complete the request",
    detail: (
      <>
        <p>The most common reasons:</p>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>
            <strong>CORS.</strong> The API doesn't send an <code>Access-Control-Allow-Origin</code> header that allows this page, so the
            browser hides the response. Many public APIs allow it; many private or internal APIs don't. The browser console shows the exact
            reason.
          </li>
          <li>The host name is wrong, the server is down, or it is only reachable from your network or VPN.</li>
          <li>An ad blocker or privacy extension blocked the request.</li>
        </ul>
        <p className="mt-2 text-theme-muted text-xs">Browser message: {message}</p>
      </>
    ),
  };
}

/* ─── Request editors ─────────────────────────────────────────────────── */

function KeyValueEditor<T extends KeyValue>({
  rows,
  onChange,
  keyLabel,
  addLabel,
  flag,
  makeRow,
  renderValue,
}: {
  rows: T[];
  onChange: (rows: T[]) => void;
  keyLabel: string;
  addLabel: string;
  flag?: (row: T) => string | null;
  makeRow?: () => T;
  renderValue?: (row: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const set = (id: string, patch: Partial<T>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-2">
      {rows.length === 0 && <p className="text-sm text-theme-muted">None yet.</p>}
      {rows.map((row) => {
        const note = flag?.(row);
        return (
          <div key={row.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={row.enabled}
              onChange={(event) => set(row.id, { enabled: event.target.checked } as Partial<T>)}
              aria-label={`Send ${row.key || keyLabel}`}
              className="shrink-0"
            />
            <input
              value={row.key}
              onChange={(event) => set(row.id, { key: event.target.value } as Partial<T>)}
              placeholder={keyLabel}
              className={cn(tc.field, "w-1/3 min-w-0 px-2 py-1.5 font-mono text-sm", !row.enabled && "opacity-50")}
              spellCheck={false}
            />
            <div className={cn("flex-1 min-w-0", !row.enabled && "opacity-50")}>
              {renderValue ? (
                renderValue(row, (patch) => set(row.id, patch))
              ) : (
                <input
                  value={row.value}
                  onChange={(event) => set(row.id, { value: event.target.value } as Partial<T>)}
                  placeholder="Value"
                  className={cn(tc.field, "w-full px-2 py-1.5 font-mono text-sm")}
                  spellCheck={false}
                />
              )}
            </div>
            {note && <span className="hidden md:inline shrink-0 text-xs text-amber-600 dark:text-amber-400">{note}</span>}
            <button
              type="button"
              onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
              className="shrink-0 p-1.5 rounded text-theme-muted hover:text-red-500"
              aria-label={`Remove ${row.key || keyLabel}`}
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => onChange([...rows, makeRow ? makeRow() : (kv("", "") as T)])}
        className={cn(tc.btnSecondary, "px-3 py-1 text-sm")}
      >
        <IconPlus className="w-4 h-4" />
        {addLabel}
      </button>
    </div>
  );
}

function BodyEditor({
  request,
  onChange,
  warnNoBody,
}: {
  request: CurlRequest;
  onChange: (patch: Partial<CurlRequest>) => void;
  warnNoBody: boolean;
}) {
  const [formatError, setFormatError] = useState<string | null>(null);

  const setMode = (mode: BodyMode) => {
    const patch: Partial<CurlRequest> = { bodyMode: mode };
    // Keep Content-Type in step with the body type, unless the user picked something custom.
    const wanted = mode === "urlencoded" ? "application/x-www-form-urlencoded" : null;
    const headers = request.headers.filter(
      (h) => !(h.key.toLowerCase() === "content-type" && (mode === "multipart" || h.value.startsWith("application/x-www-form-urlencoded"))),
    );
    if (wanted && !headers.some((h) => h.key.toLowerCase() === "content-type")) headers.push(kv("Content-Type", wanted));
    patch.headers = headers;
    if (mode !== "none" && (request.method === "GET" || request.method === "HEAD")) patch.method = "POST";
    onChange(patch);
  };

  const formatJson = () => {
    try {
      onChange({ rawBody: JSON.stringify(JSON.parse(request.rawBody), null, 2) });
      setFormatError(null);
    } catch (error) {
      setFormatError(error instanceof Error ? error.message : "Not valid JSON");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {(Object.keys(BODY_LABELS) as BodyMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setMode(mode)}
            className={cn(tc.btn, "px-3 py-1 text-sm", request.bodyMode === mode ? "theme-btn-primary" : "theme-btn-secondary")}
          >
            {BODY_LABELS[mode]}
          </button>
        ))}
      </div>

      {warnNoBody && (
        <p className="text-xs text-amber-600 dark:text-amber-400">Browsers can't send a body with {request.method}. Pick another method.</p>
      )}

      {request.bodyMode === "raw" && (
        <div className="space-y-2">
          <textarea
            value={request.rawBody}
            onChange={(event) => onChange({ rawBody: event.target.value })}
            className={cn(tc.field, "w-full h-48 p-3 font-mono text-sm resize-y")}
            spellCheck={false}
            aria-label="Request body"
          />
          <div className="flex items-center gap-3">
            <button type="button" onClick={formatJson} className={cn(tc.btnSecondary, "px-3 py-1 text-sm")}>
              Format JSON
            </button>
            {formatError && <span className="text-xs text-red-500">{formatError}</span>}
          </div>
        </div>
      )}

      {request.bodyMode === "urlencoded" && (
        <KeyValueEditor<FormField>
          rows={request.formFields}
          onChange={(formFields) => onChange({ formFields })}
          keyLabel="Field"
          addLabel="Add field"
          makeRow={() => ({ ...kv("", ""), type: "text" })}
        />
      )}

      {request.bodyMode === "multipart" && (
        <KeyValueEditor<FormField>
          rows={request.formFields}
          onChange={(formFields) => onChange({ formFields })}
          keyLabel="Field"
          addLabel="Add field"
          makeRow={() => ({ ...kv("", ""), type: "text" })}
          renderValue={(row, set) => (
            <div className="flex items-center gap-2">
              <select
                value={row.type}
                onChange={(event) => set({ type: event.target.value as FormField["type"] })}
                className={cn(tc.field, "px-2 py-1.5 text-sm")}
                aria-label="Field type"
              >
                <option value="text">Text</option>
                <option value="file">File</option>
              </select>
              {row.type === "text" ? (
                <input
                  value={row.value}
                  onChange={(event) => set({ value: event.target.value })}
                  placeholder="Value"
                  className={cn(tc.field, "flex-1 min-w-0 px-2 py-1.5 font-mono text-sm")}
                  spellCheck={false}
                />
              ) : (
                <label className="flex-1 min-w-0 flex items-center gap-2 text-sm text-theme-body">
                  <input
                    type="file"
                    onChange={(event) => set({ file: event.target.files?.[0] ?? null })}
                    className="min-w-0 text-xs file:mr-2 file:rounded file:border-0 file:px-2 file:py-1 file:bg-theme-surface-muted file:text-theme-heading"
                  />
                  {!row.file && row.fileHint && <span className="truncate text-xs text-theme-muted">was {row.fileHint}</span>}
                </label>
              )}
            </div>
          )}
        />
      )}

      {request.bodyMode === "none" && <p className="text-sm text-theme-muted">This request has no body.</p>}
    </div>
  );
}

/* ─── Response ────────────────────────────────────────────────────────── */

function ResponsePanel({
  running,
  pending,
  onCancel,
  result,
  error,
}: {
  running: boolean;
  pending: { method: string; url: string } | null;
  onCancel: () => void;
  result: RunResult | null;
  error: RunError | null;
}) {
  const [tab, setTab] = useState<"body" | "headers">("body");
  const [view, setView] = useState<"pretty" | "raw" | "preview">("pretty");

  useEffect(() => {
    setView("pretty");
    setTab("body");
  }, [result]);

  if (running) return <PendingResponse pending={pending} onCancel={onCancel} />;

  if (error) {
    return (
      <section className={cn(tc.alertError, "rounded-xl border p-4 sm:p-6 space-y-2")}>
        <h2 className="font-semibold flex items-center gap-2">
          <IconAlertTriangle className="w-5 h-5" />
          {error.title}
        </h2>
        <div className="text-sm">{error.detail}</div>
      </section>
    );
  }

  if (!result) return null;

  const prettyJson = result.json !== undefined ? JSON.stringify(result.json, null, 2) : null;
  const shownText = view === "pretty" && prettyJson !== null ? prettyJson : result.text;
  const canPreviewHtml = result.kind === "html" || result.kind === "xml";

  const statusTone =
    result.status >= 500
      ? "bg-red-500/15 text-red-600 dark:text-red-400"
      : result.status >= 400
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
        : result.status >= 300
          ? "bg-sky-500/15 text-sky-700 dark:text-sky-400"
          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";

  const download = () => {
    const url = result.objectUrl ?? URL.createObjectURL(result.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.fileName;
    a.click();
    if (!result.objectUrl) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="rounded-xl border border-theme-border bg-theme-surface p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-lg font-semibold text-theme-heading">Response</h2>
        <span className={cn("rounded-md px-2 py-0.5 text-sm font-semibold font-mono", statusTone)}>
          {result.status} {result.statusText}
        </span>
        <span className="text-sm text-theme-muted">{Math.round(result.timeMs)} ms</span>
        <span className="text-sm text-theme-muted">{formatBytes(result.size)}</span>
        {result.mime && <span className="text-sm text-theme-muted font-mono">{result.mime.split(";")[0]}</span>}
        {result.redirected && (
          <span className="text-xs text-theme-muted truncate max-w-full" title={result.finalUrl}>
            Redirected to {result.finalUrl}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-theme-border">
        <div className="flex gap-1">
          {(
            [
              ["body", "Body"],
              ["headers", `Headers (${result.headers.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
                tab === id ? "border-brand-primary text-theme-heading" : "border-transparent text-theme-muted hover:text-theme-heading",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "body" && result.kind !== "empty" && (
          <div className="flex flex-wrap items-center gap-2 pb-2">
            {isTextKind(result.kind) && (
              <div className="flex gap-1">
                {prettyJson !== null && (
                  <ViewToggle active={view === "pretty"} onClick={() => setView("pretty")}>
                    Pretty
                  </ViewToggle>
                )}
                <ViewToggle active={view === "raw" || (view === "pretty" && prettyJson === null)} onClick={() => setView("raw")}>
                  Raw
                </ViewToggle>
                {canPreviewHtml && (
                  <ViewToggle active={view === "preview"} onClick={() => setView("preview")}>
                    Preview
                  </ViewToggle>
                )}
              </div>
            )}
            {isTextKind(result.kind) ? (
              <CopyButton getText={() => shownText ?? ""} />
            ) : result.kind === "image" ? (
              <CopyImageButton blob={result.blob} />
            ) : null}
            {!isTextKind(result.kind) && <CopyButton label="Copy Base64" getText={() => blobToDataUrl(result.blob)} />}
            <button type="button" onClick={download} className={cn(tc.btnSecondary, "px-3 py-1 text-sm")}>
              <IconDownload className="w-4 h-4" />
              Download
            </button>
          </div>
        )}
      </div>

      {tab === "headers" && (
        <div className="space-y-2">
          {result.headers.length === 0 ? (
            <p className="text-sm text-theme-muted">No readable headers.</p>
          ) : (
            <div className="relative">
              <table className="w-full text-sm font-mono">
                <tbody>
                  {result.headers.map(([key, value]) => (
                    <tr key={key} className="border-b border-theme-border/60 align-top">
                      <td className="py-1.5 pr-4 text-theme-heading whitespace-nowrap">{key}</td>
                      <td className="py-1.5 text-theme-body break-all">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <CopyButton label="Copy headers" className="mt-3" getText={() => result.headers.map(([k, v]) => `${k}: ${v}`).join("\n")} />
            </div>
          )}
          <p className="text-xs text-theme-muted">
            Browsers only show a cross-origin response's headers when the server lists them in <code>Access-Control-Expose-Headers</code>,
            so some headers cURL prints may be missing here.
          </p>
        </div>
      )}

      {tab === "body" && <ResponseBody result={result} view={view} prettyJson={prettyJson} />}
    </section>
  );
}

function PendingResponse({ pending, onCancel }: { pending: { method: string; url: string } | null; onCancel: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const id = window.setInterval(() => setElapsed((performance.now() - started) / 1000), 100);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="rounded-xl border border-theme-border bg-theme-surface p-4 sm:p-6 space-y-4" aria-busy="true" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-lg font-semibold text-theme-heading">Response</h2>
        <span className="flex items-center gap-2 text-sm text-theme-body">
          <span className="h-4 w-4 rounded-full border-2 border-brand-primary border-t-transparent animate-spin" />
          Fetching…
        </span>
        <span className="text-sm text-theme-muted tabular-nums">{elapsed.toFixed(1)} s</span>
        <button type="button" onClick={onCancel} className={cn(tc.btnSecondary, "ml-auto px-3 py-1 text-sm")}>
          <IconPlayerStopFilled className="w-4 h-4" />
          Cancel
        </button>
      </div>
      {pending && (
        <p className="text-sm font-mono text-theme-muted truncate" title={pending.url}>
          <span className="font-semibold text-theme-heading">{pending.method}</span> {pending.url}
        </p>
      )}
      <div className="space-y-2.5 rounded-lg bg-theme-surface-muted p-4" aria-hidden="true">
        {[72, 48, 64, 36, 56].map((width, i) => (
          <div
            key={i}
            className="h-3 rounded bg-theme-border/70 animate-pulse"
            style={{ width: `${width}%`, animationDelay: `${i * 120}ms` }}
          />
        ))}
      </div>
    </section>
  );
}

function ViewToggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(tc.btn, "px-2.5 py-1 text-xs", active ? "theme-btn-primary" : "theme-btn-secondary")}
    >
      {children}
    </button>
  );
}

function ResponseBody({ result, view, prettyJson }: { result: RunResult; view: "pretty" | "raw" | "preview"; prettyJson: string | null }) {
  const box = cn(tc.code, "rounded-lg p-3 sm:p-4 text-xs sm:text-sm font-mono overflow-auto max-h-[70vh]");

  if (result.kind === "empty") {
    return <p className="text-sm text-theme-muted">The response has no body.</p>;
  }

  if (isTextKind(result.kind)) {
    if (view === "preview") {
      return (
        <iframe
          title="Response preview"
          sandbox=""
          srcDoc={result.text ?? ""}
          className="w-full h-[70vh] rounded-lg border border-theme-border bg-white"
        />
      );
    }
    const text = view === "pretty" && prettyJson !== null ? prettyJson : (result.text ?? "");
    const truncated = text.length > DISPLAY_LIMIT;
    const shown = truncated ? text.slice(0, DISPLAY_LIMIT) : text;
    return (
      <div className="space-y-2">
        {result.jsonError && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            The server said JSON, but the body isn't valid JSON. Showing it as text.
          </p>
        )}
        <pre className={cn(box, "whitespace-pre-wrap break-words")}>
          {view === "pretty" && prettyJson !== null && shown.length <= HIGHLIGHT_LIMIT ? <JsonHighlight text={shown} /> : shown}
        </pre>
        {truncated && (
          <p className="text-xs text-theme-muted">
            Showing the first {DISPLAY_LIMIT.toLocaleString()} characters. Copy and Download include the whole body.
          </p>
        )}
      </div>
    );
  }

  if (result.kind === "image" && result.objectUrl) {
    return (
      <div className="rounded-lg border border-theme-border p-4 flex justify-center bg-[repeating-conic-gradient(#8881_0_25%,transparent_0_50%)] bg-[length:20px_20px]">
        <img src={result.objectUrl} alt="Response body" className="max-w-full max-h-[70vh] object-contain" />
      </div>
    );
  }

  if (result.kind === "audio" && result.objectUrl) {
    return <audio controls src={result.objectUrl} className="w-full" />;
  }

  if (result.kind === "video" && result.objectUrl) {
    return <video controls src={result.objectUrl} className="w-full max-h-[70vh] rounded-lg" />;
  }

  if (result.kind === "pdf" && result.objectUrl) {
    return <iframe title="PDF response" src={result.objectUrl} className="w-full h-[70vh] rounded-lg border border-theme-border" />;
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-theme-body">
        Binary response ({formatBytes(result.size)}). Download it as <span className="font-mono">{result.fileName}</span>, or copy it as
        Base64. First {Math.min(512, result.size)} bytes:
      </p>
      <pre className={box}>{result.hex}</pre>
    </div>
  );
}

const JSON_TOKEN = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

function JsonHighlight({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(JSON_TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    if (match[1] !== undefined) {
      if (match[2] !== undefined) {
        parts.push(
          <span key={key++} className="text-sky-700 dark:text-sky-300">
            {match[1]}
          </span>,
          match[2],
        );
      } else {
        parts.push(
          <span key={key++} className="text-emerald-700 dark:text-emerald-300">
            {match[1]}
          </span>,
        );
      }
    } else if (match[3] !== undefined) {
      parts.push(
        <span key={key++} className="text-purple-600 dark:text-purple-300">
          {match[3]}
        </span>,
      );
    } else {
      parts.push(
        <span key={key++} className="text-amber-700 dark:text-amber-300">
          {match[4]}
        </span>,
      );
    }
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function useCopied() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  const flash = (next: "copied" | "failed") => {
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [state, flash] as const;
}

function CopyButton({
  getText,
  label = "Copy",
  className,
}: {
  getText: () => string | Promise<string>;
  label?: string;
  className?: string;
}) {
  const [state, flash] = useCopied();
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(await getText());
          flash("copied");
        } catch {
          flash("failed");
        }
      }}
      className={cn(tc.btn, "px-3 py-1 text-sm", state === "copied" ? "theme-btn-success" : "theme-btn-secondary", className)}
    >
      {state === "copied" ? <IconCheck className="w-4 h-4" /> : <IconCopy className="w-4 h-4" />}
      {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
    </button>
  );
}

function CopyImageButton({ blob }: { blob: Blob }) {
  const [state, flash] = useCopied();
  const supported = typeof window !== "undefined" && "ClipboardItem" in window;
  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          // Pass a promise so Safari keeps the click as the user gesture while the PNG is made.
          await navigator.clipboard.write([new ClipboardItem({ "image/png": imageBlobToPng(blob) })]);
          flash("copied");
        } catch {
          flash("failed");
        }
      }}
      className={cn(tc.btn, "px-3 py-1 text-sm", state === "copied" ? "theme-btn-success" : "theme-btn-secondary")}
    >
      {state === "copied" ? <IconCheck className="w-4 h-4" /> : <IconCopy className="w-4 h-4" />}
      {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy image"}
    </button>
  );
}

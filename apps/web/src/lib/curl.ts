/**
 * Parse a pasted cURL command into an editable request, and turn an edited
 * request back into a cURL command.
 *
 * Supports POSIX shell quoting ('…', "…", $'…', backslash escapes and line
 * continuations), the way browser dev tools and API docs print cURL commands.
 */

export type KeyValue = {
  id: string;
  enabled: boolean;
  key: string;
  value: string;
};

export type FormField = KeyValue & {
  /** "file" fields came from `-F name=@path`; the user picks the file in the browser. */
  type: "text" | "file";
  file?: File | null;
  /** The path cURL would have read, shown as a hint. */
  fileHint?: string;
};

export type BodyMode = "none" | "raw" | "urlencoded" | "multipart";

export type CurlRequest = {
  method: string;
  /** URL without the query string. */
  url: string;
  params: KeyValue[];
  headers: KeyValue[];
  bodyMode: BodyMode;
  rawBody: string;
  formFields: FormField[];
  /** Options that the browser cannot honour, or that were ignored. */
  warnings: string[];
};

let idCounter = 0;
export function newId(): string {
  idCounter += 1;
  return `kv${idCounter}`;
}

export function kv(key: string, value: string, enabled = true): KeyValue {
  return { id: newId(), enabled, key, value };
}

export class CurlParseError extends Error {}

/** Split a shell command line into words. */
export function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current: string | null = null;
  let i = 0;
  const n = input.length;

  const append = (text: string) => {
    current = (current ?? "") + text;
  };

  while (i < n) {
    const c = input[i];

    if (c === " " || c === "\t" || c === "\n" || c === "\r") {
      if (current !== null) tokens.push(current);
      current = null;
      i += 1;
      continue;
    }

    if (c === "\\") {
      const next = input[i + 1];
      if (next === "\n") {
        i += 2;
      } else if (next === "\r" && input[i + 2] === "\n") {
        i += 3;
      } else if (next === undefined) {
        i += 1;
      } else {
        append(next);
        i += 2;
      }
      continue;
    }

    if (c === "'") {
      const end = input.indexOf("'", i + 1);
      if (end === -1) throw new CurlParseError("A single quote (') is not closed.");
      append(input.slice(i + 1, end));
      i = end + 1;
      continue;
    }

    if (c === "$" && input[i + 1] === "'") {
      const [text, end] = readAnsiC(input, i + 2);
      append(text);
      i = end;
      continue;
    }

    if (c === '"') {
      let j = i + 1;
      let text = "";
      while (j < n && input[j] !== '"') {
        if (input[j] === "\\" && j + 1 < n) {
          const next = input[j + 1];
          if (next === "\n") {
            j += 2;
            continue;
          }
          if (next === '"' || next === "\\" || next === "$" || next === "`") {
            text += next;
            j += 2;
            continue;
          }
        }
        text += input[j];
        j += 1;
      }
      if (j >= n) throw new CurlParseError('A double quote (") is not closed.');
      append(text);
      i = j + 1;
      continue;
    }

    append(c);
    i += 1;
  }

  if (current !== null) tokens.push(current);
  return tokens;
}

/** Read a bash $'…' string starting after the opening quote. Returns [text, index after closing quote]. */
function readAnsiC(input: string, start: number): [string, number] {
  let text = "";
  let j = start;
  while (j < input.length) {
    const c = input[j];
    if (c === "'") return [text, j + 1];
    if (c !== "\\") {
      text += c;
      j += 1;
      continue;
    }
    const e = input[j + 1];
    const simple: Record<string, string> = {
      n: "\n",
      t: "\t",
      r: "\r",
      "0": "\0",
      a: "\x07",
      b: "\b",
      e: "\x1b",
      E: "\x1b",
      f: "\f",
      v: "\v",
      "\\": "\\",
      "'": "'",
      '"': '"',
      "?": "?",
    };
    if (e in simple) {
      text += simple[e];
      j += 2;
    } else if (e === "x") {
      const hex = /^[0-9a-fA-F]{1,2}/.exec(input.slice(j + 2))?.[0] ?? "";
      text += hex ? String.fromCharCode(parseInt(hex, 16)) : "\\x";
      j += 2 + hex.length;
    } else if (e === "u" || e === "U") {
      const hex = new RegExp(`^[0-9a-fA-F]{1,${e === "u" ? 4 : 8}}`).exec(input.slice(j + 2))?.[0] ?? "";
      text += hex ? String.fromCodePoint(parseInt(hex, 16)) : `\\${e}`;
      j += 2 + hex.length;
    } else {
      text += `\\${e ?? ""}`;
      j += 2;
    }
  }
  throw new CurlParseError("A $'…' string is not closed.");
}

/** Short options that take a value. */
const SHORT_WITH_VALUE = new Set([
  "X",
  "H",
  "d",
  "u",
  "b",
  "A",
  "e",
  "F",
  "o",
  "T",
  "w",
  "x",
  "m",
  "r",
  "c",
  "K",
  "E",
  "Y",
  "y",
  "z",
  "C",
  "U",
  "P",
  "Q",
  "t",
]);

const LONG_ALIASES: Record<string, string> = {
  request: "X",
  header: "H",
  data: "d",
  "data-ascii": "d",
  "data-binary": "data-binary",
  "data-raw": "data-raw",
  "data-urlencode": "data-urlencode",
  json: "json",
  user: "u",
  cookie: "b",
  "user-agent": "A",
  referer: "e",
  form: "F",
  "form-string": "form-string",
  get: "G",
  head: "I",
  url: "url",
  "url-query": "url-query",
  output: "o",
  "upload-file": "T",
  "write-out": "w",
  proxy: "x",
  "max-time": "m",
  range: "r",
  "cookie-jar": "c",
  config: "K",
  cert: "E",
  "connect-timeout": "connect-timeout",
  "oauth2-bearer": "oauth2-bearer",
};

/** Long options that take a value but are ignored here. */
const LONG_IGNORED_WITH_VALUE = new Set([
  "retry",
  "retry-delay",
  "retry-max-time",
  "max-redirs",
  "resolve",
  "connect-to",
  "interface",
  "limit-rate",
  "cacert",
  "capath",
  "key",
  "key-type",
  "cert-type",
  "pass",
  "proxy-user",
  "ciphers",
  "dns-servers",
  "trace",
  "trace-ascii",
  "stderr",
  "aws-sigv4",
  "unix-socket",
  "abstract-unix-socket",
  "expect100-timeout",
  "keepalive-time",
  "max-filesize",
  "local-port",
  "happy-eyeballs-timeout-ms",
  "variable",
  "header-file",
]);

/** Options cURL users often add that make no difference in a browser. Not worth a warning. */
const QUIET_FLAGS = new Set([
  "s",
  "S",
  "L",
  "v",
  "i",
  "f",
  "g",
  "N",
  "silent",
  "show-error",
  "location",
  "verbose",
  "include",
  "fail",
  "fail-with-body",
  "globoff",
  "no-buffer",
  "compressed",
  "http1.1",
  "http2",
  "http2-prior-knowledge",
  "http3",
  "no-progress-meter",
  "progress-bar",
  "#",
  "tr-encoding",
]);

const FLAG_MESSAGES: Record<string, string> = {
  k: "--insecure is ignored: the browser always checks TLS certificates.",
  insecure: "--insecure is ignored: the browser always checks TLS certificates.",
  o: "--output is ignored. Use Download on the response instead.",
  O: "--remote-name is ignored. Use Download on the response instead.",
  "remote-name": "--remote-name is ignored. Use Download on the response instead.",
  x: "--proxy is ignored: the browser uses its own network settings.",
  T: "--upload-file can't read files from your disk here. Paste the content as a raw body instead.",
  E: "Client certificates (--cert) can't be used from a web page.",
  K: "--config files can't be read here.",
};

type ParseState = {
  method: string | null;
  url: string | null;
  headers: KeyValue[];
  data: string[];
  dataIsJson: boolean;
  formFields: FormField[];
  forceGet: boolean;
  head: boolean;
  urlQuery: string[];
  warnings: Set<string>;
};

/** Parse a cURL command into an editable request. Throws CurlParseError for input that is not a cURL command. */
export function parseCurl(command: string): CurlRequest {
  const trimmed = command.trim().replace(/^\$\s+/, "");
  if (!trimmed) throw new CurlParseError("Paste a cURL command first.");

  const tokens = tokenize(trimmed);
  const start = tokens.findIndex((t) => t === "curl" || t.endsWith("/curl") || t === "curl.exe");
  if (start === -1) throw new CurlParseError("That doesn't look like a cURL command. It should start with curl.");

  const s: ParseState = {
    method: null,
    url: null,
    headers: [],
    data: [],
    dataIsJson: false,
    formFields: [],
    forceGet: false,
    head: false,
    urlQuery: [],
    warnings: new Set(),
  };

  const args = tokens.slice(start + 1);
  let i = 0;
  const takeValue = (flag: string): string => {
    const value = args[i];
    i += 1;
    if (value === undefined) throw new CurlParseError(`${flag} needs a value.`);
    return value;
  };

  while (i < args.length) {
    const token = args[i];
    i += 1;

    if (token === "--") {
      // Everything after -- is a URL.
      while (i < args.length) setUrl(s, args[i++]);
      break;
    }

    if (token.startsWith("--")) {
      const name = token.slice(2);
      const alias = LONG_ALIASES[name];
      if (alias) {
        applyOption(s, alias, takeValue(token), token);
      } else if (name === "insecure") {
        s.warnings.add(FLAG_MESSAGES.insecure);
      } else if (name === "remote-name") {
        s.warnings.add(FLAG_MESSAGES["remote-name"]);
      } else if (QUIET_FLAGS.has(name) || name.startsWith("no-") || name.startsWith("tls") || name.startsWith("ssl")) {
        // Nothing to do in a browser.
      } else if (LONG_IGNORED_WITH_VALUE.has(name)) {
        i += 1;
        s.warnings.add(`${token} is ignored in the browser.`);
      } else {
        s.warnings.add(`${token} is not supported and was ignored.`);
      }
      continue;
    }

    if (token.startsWith("-") && token.length > 1) {
      // Short options can be grouped (-sSL) and a value can be attached (-XPOST).
      for (let k = 1; k < token.length; k += 1) {
        const flag = token[k];
        if (SHORT_WITH_VALUE.has(flag)) {
          const rest = token.slice(k + 1);
          const value = rest.length > 0 ? rest : takeValue(`-${flag}`);
          applyOption(s, flag, value, `-${flag}`);
          break;
        }
        applyOption(s, flag, null, `-${flag}`);
      }
      continue;
    }

    setUrl(s, token);
  }

  if (!s.url) throw new CurlParseError("No URL found in that cURL command.");

  return buildRequest(s);
}

function setUrl(s: ParseState, value: string) {
  if (s.url === null) s.url = value;
  else s.warnings.add(`Only the first URL is used. Ignored: ${value}`);
}

function applyOption(s: ParseState, flag: string, value: string | null, display: string) {
  switch (flag) {
    case "X":
      s.method = value!.toUpperCase();
      return;
    case "H": {
      const colon = value!.indexOf(":");
      if (colon === -1) {
        // "-H 'X-Foo;'" sends an empty header; "-H 'X-Foo'" alone removes one. Keep the empty form.
        const name = value!.replace(/;$/, "").trim();
        if (name) s.headers.push(kv(name, ""));
        return;
      }
      s.headers.push(kv(value!.slice(0, colon).trim(), value!.slice(colon + 1).trim()));
      return;
    }
    case "d":
    case "data-binary":
      if (value!.startsWith("@")) {
        s.warnings.add(`${display} ${value} reads a file from your disk. Paste the file's content as the body instead.`);
        return;
      }
      s.data.push(flag === "d" ? value!.replace(/[\r\n]/g, "") : value!);
      return;
    case "data-raw":
      s.data.push(value!);
      return;
    case "json":
      if (value!.startsWith("@")) {
        s.warnings.add(`--json ${value} reads a file from your disk. Paste the JSON as the body instead.`);
        return;
      }
      s.data.push(value!);
      s.dataIsJson = true;
      return;
    case "data-urlencode":
      s.data.push(encodeDataUrlencode(value!, s));
      return;
    case "u": {
      const v = value!;
      const colon = v.indexOf(":");
      const user = colon === -1 ? v : v.slice(0, colon);
      const pass = colon === -1 ? "" : v.slice(colon + 1);
      s.headers.push(kv("Authorization", `Basic ${base64Utf8(`${user}:${pass}`)}`));
      return;
    }
    case "oauth2-bearer":
      s.headers.push(kv("Authorization", `Bearer ${value}`));
      return;
    case "b":
      if (!value!.includes("=")) {
        s.warnings.add(`${display} ${value} reads a cookie file and was ignored.`);
        return;
      }
      s.headers.push(kv("Cookie", value!));
      return;
    case "A":
      s.headers.push(kv("User-Agent", value!));
      return;
    case "e":
      s.headers.push(kv("Referer", value!));
      return;
    case "F":
    case "form-string":
      s.formFields.push(parseFormField(value!, flag === "form-string"));
      return;
    case "G":
      s.forceGet = true;
      return;
    case "I":
      s.head = true;
      return;
    case "url":
      setUrl(s, value!);
      return;
    case "url-query":
      s.urlQuery.push(value!.startsWith("+") ? value!.slice(1) : encodeDataUrlencode(value!, s));
      return;
    case "connect-timeout":
    case "m":
    case "w":
    case "r":
    case "c":
    case "C":
    case "U":
    case "P":
    case "Q":
    case "t":
    case "Y":
    case "y":
    case "z":
      return;
    default:
      if (FLAG_MESSAGES[flag]) s.warnings.add(FLAG_MESSAGES[flag]);
      else if (!QUIET_FLAGS.has(flag) && !["4", "6", "n", "q", "#", "j", "R", "B", "Z", "0", "1", "2", "3"].includes(flag)) {
        s.warnings.add(`${display} is not supported and was ignored.`);
      }
  }
}

function encodeDataUrlencode(value: string, s: ParseState): string {
  // As in cURL, whichever of "=" and "@" comes first decides: "@" means "read a file".
  const eq = value.indexOf("=");
  const at = value.indexOf("@");
  if (at !== -1 && (eq === -1 || at < eq)) {
    s.warnings.add(`--data-urlencode ${value} reads a file from your disk and was ignored.`);
    return "";
  }
  if (eq === -1) return encodeURIComponent(value);
  if (eq === 0) return encodeURIComponent(value.slice(1));
  return `${value.slice(0, eq)}=${encodeURIComponent(value.slice(eq + 1))}`;
}

function parseFormField(value: string, literal: boolean): FormField {
  const eq = value.indexOf("=");
  const key = eq === -1 ? value : value.slice(0, eq);
  let raw = eq === -1 ? "" : value.slice(eq + 1);
  if (!literal && raw.startsWith("@")) {
    const path = raw.slice(1).split(";")[0];
    return { ...kv(key, ""), type: "file", file: null, fileHint: path };
  }
  if (!literal && raw.startsWith("<")) {
    return { ...kv(key, ""), type: "file", file: null, fileHint: raw.slice(1).split(";")[0] };
  }
  if (!literal) raw = raw.replace(/;type=[^;]*$/, "");
  return { ...kv(key, raw), type: "text" };
}

function base64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function hasHeader(headers: KeyValue[], name: string): boolean {
  return headers.some((h) => h.key.toLowerCase() === name.toLowerCase());
}

function buildRequest(s: ParseState): CurlRequest {
  let rawUrl = s.url!;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(rawUrl)) rawUrl = `http://${rawUrl}`;

  const { base, params } = splitUrl(rawUrl);
  for (const q of s.urlQuery) params.push(...parseQuery(q));

  const data = s.data.filter((d) => d !== "").join("&");
  const hasData = s.data.length > 0;
  const headers = [...s.headers];
  let bodyMode: BodyMode = "none";
  let rawBody = "";
  let formFields: FormField[] = [];

  if (s.forceGet && hasData) {
    params.push(...parseQuery(data));
  } else if (s.formFields.length > 0) {
    bodyMode = "multipart";
    formFields = s.formFields;
    // The browser writes the multipart boundary itself, so a copied Content-Type would break the body.
    for (const h of headers) {
      if (h.key.toLowerCase() === "content-type" && h.value.toLowerCase().startsWith("multipart/")) h.enabled = false;
    }
  } else if (hasData) {
    if (s.dataIsJson) {
      if (!hasHeader(headers, "content-type")) headers.push(kv("Content-Type", "application/json"));
      if (!hasHeader(headers, "accept")) headers.push(kv("Accept", "application/json"));
    } else if (!hasHeader(headers, "content-type")) {
      headers.push(kv("Content-Type", "application/x-www-form-urlencoded"));
    }
    const contentType = headers.find((h) => h.key.toLowerCase() === "content-type")?.value.toLowerCase() ?? "";
    if (contentType.startsWith("application/x-www-form-urlencoded") && isSimpleQuery(data)) {
      bodyMode = "urlencoded";
      formFields = parseQuery(data).map((p) => ({ ...p, type: "text" as const }));
    } else {
      bodyMode = "raw";
      rawBody = data;
    }
  }

  let method = s.method;
  if (!method) {
    if (s.head) method = "HEAD";
    else if (s.forceGet) method = "GET";
    else if (bodyMode !== "none") method = "POST";
    else method = "GET";
  }

  return {
    method,
    url: base,
    params,
    headers,
    bodyMode,
    rawBody,
    formFields,
    warnings: [...s.warnings],
  };
}

function isSimpleQuery(data: string): boolean {
  if (!data || /^\s*[{[]/.test(data) || /[\r\n]/.test(data)) return false;
  return data.split("&").every((pair) => /^[^=\s{}[\]"]+(=.*)?$/.test(pair));
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    return text;
  }
}

export function parseQuery(query: string): KeyValue[] {
  if (!query) return [];
  return query
    .split("&")
    .filter((pair) => pair.length > 0)
    .map((pair) => {
      const eq = pair.indexOf("=");
      return eq === -1 ? kv(safeDecode(pair), "") : kv(safeDecode(pair.slice(0, eq)), safeDecode(pair.slice(eq + 1)));
    });
}

/** Split a URL into the part before "?" and its query parameters. The fragment is dropped, as cURL does. */
export function splitUrl(url: string): { base: string; params: KeyValue[] } {
  const noHash = url.split("#")[0];
  const q = noHash.indexOf("?");
  if (q === -1) return { base: noHash, params: [] };
  return { base: noHash.slice(0, q), params: parseQuery(noHash.slice(q + 1)) };
}

export function encodeQuery(params: KeyValue[]): string {
  return params
    .filter((p) => p.enabled && p.key !== "")
    .map((p) => (p.value === "" ? encodeURIComponent(p.key) : `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`))
    .join("&");
}

export function buildUrl(request: Pick<CurlRequest, "url" | "params">): string {
  const query = encodeQuery(request.params);
  return query ? `${request.url}?${query}` : request.url;
}

function shellQuote(value: string): string {
  if (/^[A-Za-z0-9_\-.,:/@%+=]+$/.test(value)) return value;
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/** Turn an edited request back into a cURL command. */
export function toCurl(request: CurlRequest): string {
  const lines: string[] = [`curl ${shellQuote(buildUrl(request))}`];
  const hasBody = request.bodyMode !== "none";
  const defaultMethod = hasBody ? "POST" : "GET";
  if (request.method !== defaultMethod) {
    lines.push(request.method === "HEAD" && !hasBody ? "--head" : `-X ${shellQuote(request.method)}`);
  }
  for (const h of request.headers) {
    if (!h.enabled || !h.key) continue;
    if (request.bodyMode === "multipart" && h.key.toLowerCase() === "content-type") continue;
    lines.push(`-H ${shellQuote(`${h.key}: ${h.value}`)}`);
  }
  if (request.bodyMode === "raw") {
    lines.push(`--data-raw ${shellQuote(request.rawBody)}`);
  } else if (request.bodyMode === "urlencoded") {
    lines.push(`--data-raw ${shellQuote(encodeQuery(request.formFields))}`);
  } else if (request.bodyMode === "multipart") {
    for (const f of request.formFields) {
      if (!f.enabled || !f.key) continue;
      if (f.type === "file") lines.push(`-F ${shellQuote(`${f.key}=@${f.file?.name ?? f.fileHint ?? "file"}`)}`);
      else lines.push(`--form-string ${shellQuote(`${f.key}=${f.value}`)}`);
    }
  }
  return lines.join(" \\\n  ");
}

/**
 * Headers a web page is not allowed to set. fetch() drops them without an error,
 * so the tool lists them instead of pretending they were sent.
 */
export function isForbiddenHeader(name: string): boolean {
  const n = name.trim().toLowerCase();
  if (n.startsWith("proxy-") || n.startsWith("sec-")) return true;
  return FORBIDDEN_HEADERS.has(n);
}

const FORBIDDEN_HEADERS = new Set([
  "accept-charset",
  "accept-encoding",
  "access-control-request-headers",
  "access-control-request-method",
  "connection",
  "content-length",
  "cookie",
  "cookie2",
  "date",
  "dnt",
  "expect",
  "host",
  "keep-alive",
  "origin",
  "referer",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "user-agent",
  "via",
  "priority",
]);

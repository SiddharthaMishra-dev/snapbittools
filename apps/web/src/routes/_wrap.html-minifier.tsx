import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  IconCode,
  IconArrowsMinimize,
  IconCopy,
  IconTrash,
  IconCheck,
  IconDownload,
  IconSparkles,
  IconShieldLock,
  IconBolt,
} from "@tabler/icons-react";
import ToolInfo from "@/components/ToolInfo";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import { toolContent } from "@/data/toolContent";
import { getSeoMetadata } from "@/lib/seo";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

const faqs = [
  {
    question: "What is an HTML minifier?",
    answer:
      "An HTML minifier removes characters the browser doesn't need, such as comments, line breaks, and extra spaces between tags. The page looks and works the same, but the file is smaller, so it downloads and parses faster.",
  },
  {
    question: "Can HTML be minified safely?",
    answer:
      "Yes, for most pages. This tool keeps script, style, pre, and textarea blocks exactly as written, so code and preformatted text are not changed. Collapsing whitespace removes spaces between tags, which can join two inline words such as <b>one</b> <i>two</i>. Check pages that rely on those spaces, or turn off Collapse whitespace.",
  },
  {
    question: "Is this online HTML minifier free and private?",
    answer:
      "Yes. It is free, with no account and no limit on use. The HTML minifier runs in your browser, so your code is never uploaded to a server. That makes it safe for private templates and client work.",
  },
  {
    question: "Does it minify CSS and JavaScript too?",
    answer:
      "No. It minifies the HTML and leaves inline <style> and <script> content untouched, which avoids breaking code. For a full HTML, CSS, and JS minifier in a build, use a tool such as html-minifier-terser with its minifyCSS and minifyJS options.",
  },
  {
    question: "Can I use it as an HTML email minifier?",
    answer:
      "Yes. Minifying helps keep email HTML under Gmail's clipping limit of about 102 KB. The tool keeps Outlook conditional comments such as <!--[if mso]> … <![endif]--> when it removes other comments. Test the result in your email client before sending.",
  },
  {
    question: "Can I un-minify HTML?",
    answer:
      "Yes. Paste minified HTML and press De-minify to get indented, readable markup. It is useful for debugging a production page or reviewing generated templates.",
  },
  {
    question: "How is this different from html-minifier or html-minifier-terser on npm?",
    answer:
      "The npm packages run from the command line or inside webpack, Vite, or gulp, and minify files as part of a build. This page is for quick jobs with nothing to install: paste HTML code, minify it, and copy or download the file. The original html-minifier package by kangax is no longer maintained and has an open ReDoS advisory (CVE-2022-37620), so most projects now use html-minifier-terser instead.",
  },
  {
    question: "How do I minify an HTML file?",
    answer:
      "Open the file in any text editor, copy its contents, and paste them into the input box. Press Minify, then use Download to save the minified version as an .html file.",
  },
];

export const Route = createFileRoute("/_wrap/html-minifier")({
  head: () =>
    getSeoMetadata({
      title: "HTML Minifier Online – Free HTML Code Minifier",
      description:
        "Free HTML minifier online. Minify HTML code in your browser: remove comments and whitespace, or un-minify it. No upload, no npm install.",
      keywords: [
        "html minifier",
        "html minifier online",
        "html code minifier online",
        "minify html",
        "free html minifier",
        "best html minifier",
        "html file minifier",
        "html email minifier",
        "html un minifier",
        "html minifier browser",
        "html minifier alternative",
        "html minifier terser online",
        "what is html minifier",
      ],
      url: "/html-minifier",
      type: "software",
      faqs,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Data tools", path: "/data-tools" },
        { name: "HTML Minifier", path: "/html-minifier" },
      ],
    }),
  component: RouteComponent,
});

function RouteComponent() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [outputMode, setOutputMode] = useState<"minified" | "deminified">("minified");
  const [copySuccess, setCopySuccess] = useState(false);
  const [removeComments, setRemoveComments] = useState(true);
  const [collapseWhitespace, setCollapseWhitespace] = useState(true);

  const minifyHtml = useCallback(
    (source: string) => {
      let minified = source.replace(/\r\n/g, "\n");

      const protectedBlocks: string[] = [];
      minified = minified.replace(/<(script|style|pre|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, (match) => {
        const marker = `___SNAPBIT_BLOCK_${protectedBlocks.length}___`;
        protectedBlocks.push(match);
        return marker;
      });

      if (removeComments) {
        minified = minified.replace(/<!--[\s\S]*?-->/g, (comment) => {
          const isConditional = /<!--\s*\[if[\s\S]*?\]>[\s\S]*?<!\[endif\]\s*-->/i.test(comment);
          return isConditional ? comment : "";
        });
      }

      if (collapseWhitespace) {
        minified = minified.replace(/\s{2,}/g, " ");
        minified = minified.replace(/>\s+</g, "><");
        minified = minified.replace(/\s+(\/?>)/g, "$1");
      }

      minified = minified.trim();

      minified = minified.replace(/___SNAPBIT_BLOCK_(\d+)___/g, (_, index) => protectedBlocks[Number(index)] ?? "");

      return minified;
    },
    [removeComments, collapseWhitespace],
  );

  const deminifyHtml = useCallback((source: string) => {
    const voidTags = new Set([
      "area",
      "base",
      "br",
      "col",
      "embed",
      "hr",
      "img",
      "input",
      "link",
      "meta",
      "param",
      "source",
      "track",
      "wbr",
    ]);

    let html = source.replace(/\r\n/g, "\n").replace(/>\s+</g, "><").trim();

    const protectedBlocks: string[] = [];
    html = html.replace(/<(script|style|pre|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, (match) => {
      const marker = `___SNAPBIT_FORMAT_BLOCK_${protectedBlocks.length}___`;
      protectedBlocks.push(match);
      return marker;
    });

    html = html.replace(/(>)(<)(\/?)/g, "$1\n$2$3");
    const lines = html
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    let indentLevel = 0;
    const formatted: string[] = [];

    for (const line of lines) {
      const isClosingTag = /^<\/[^>]+>$/.test(line);
      const openingMatch = line.match(/^<([a-zA-Z0-9-:]+)/);
      const tagName = openingMatch?.[1]?.toLowerCase();
      const isComment = /^<!--/.test(line);
      const isDeclaration = /^<![^-]/.test(line) || /^<\?/.test(line);
      const isSelfClosing = /\/>$/.test(line) || (!!tagName && voidTags.has(tagName));
      const hasInlineClosing = !!tagName && new RegExp(`</${tagName}>$`, "i").test(line);
      const shouldIncreaseIndent = !!tagName && !isSelfClosing && !hasInlineClosing && !isClosingTag;

      if (isClosingTag) {
        indentLevel = Math.max(indentLevel - 1, 0);
      }

      const currentIndent = "  ".repeat(indentLevel);
      formatted.push(`${currentIndent}${line}`);

      if (shouldIncreaseIndent && !isComment && !isDeclaration) {
        indentLevel += 1;
      }
    }

    return formatted
      .join("\n")
      .replace(/___SNAPBIT_FORMAT_BLOCK_(\d+)___/g, (_, index) => protectedBlocks[Number(index)] ?? "")
      .trim();
  }, []);

  const originalBytes = useMemo(() => new Blob([input]).size, [input]);
  const outputBytes = useMemo(() => new Blob([output]).size, [output]);

  const savings = useMemo(() => {
    if (!input || !output || originalBytes === 0) return 0;
    return Math.max(0, Math.round(((originalBytes - outputBytes) / originalBytes) * 100));
  }, [input, output, originalBytes, outputBytes]);

  const handleMinify = () => {
    if (!input.trim()) {
      setOutput("");
      return;
    }
    setOutputMode("minified");
    setOutput(minifyHtml(input));
  };

  const handleDeminify = () => {
    if (!input.trim()) {
      setOutput("");
      return;
    }
    setOutputMode("deminified");
    setOutput(deminifyHtml(input));
  };

  const handleClear = () => {
    setInput("");
    setOutput("");
    setOutputMode("minified");
    setCopySuccess(false);
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      alert("Failed to copy the minified HTML.");
    }
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = outputMode === "minified" ? "minified.html" : "deminified.html";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-theme-page theme-page-gradient py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        <div className="min-h-screen flex flex-col items-center justify-center">
          {/* <Breadcrumbs /> */}

          <div className="w-full max-w-5xl mt-6 mb-12 text-center mx-auto">
            <div className="text-center">
              <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">HTML Minifier Online</h1>
              <p className="text-md text-theme-body max-w-2xl mx-auto">
                Free HTML code minifier that runs in your browser. Remove comments and extra whitespace, or un-minify HTML back to readable
                code. No upload, no npm install.
              </p>
            </div>
          </div>

          <main className="w-full max-w-7xl mx-auto space-y-6">
            {/* 1. Settings and actions */}
            <section className="rounded-xl shadow-lg w-full border border-theme-border bg-theme-surface p-4 sm:px-6 sm:py-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <fieldset className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <legend className="sr-only">Minify options</legend>
                  <span aria-hidden="true" className="text-xs font-semibold uppercase tracking-wide text-theme-muted sm:mr-1">
                    Options
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <OptionToggle label="Remove comments" checked={removeComments} onChange={setRemoveComments} />
                    <OptionToggle label="Collapse whitespace" checked={collapseWhitespace} onChange={setCollapseWhitespace} />
                  </div>
                </fieldset>

                <div className="flex flex-wrap items-center gap-2 md:border-l md:border-theme-border md:pl-6">
                  <button type="button" onClick={handleMinify} disabled={!input.trim()} className={cn(tc.btnPrimary, "px-5 py-2")}>
                    <IconArrowsMinimize className="w-4 h-4" />
                    Minify
                  </button>
                  <button type="button" onClick={handleDeminify} disabled={!input.trim()} className={cn(tc.btnSecondary, "px-5 py-2")}>
                    <IconSparkles className="w-4 h-4" />
                    De-minify
                  </button>
                </div>
              </div>
            </section>

            {/* 2. Input and output, each with its own actions */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-theme-border bg-theme-surface p-4 sm:p-5 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3 min-h-9">
                  <h2 className="text-lg font-semibold text-theme-heading flex items-center gap-2">
                    <IconCode className="w-5 h-5 text-brand-primary" />
                    Input HTML
                  </h2>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-theme-muted tabular-nums">{originalBytes.toLocaleString()} bytes</span>
                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={!input && !output}
                      className={cn(tc.btnDanger, "px-3 py-1.5 text-sm")}
                    >
                      <IconTrash className="w-4 h-4" />
                      Clear
                    </button>
                  </div>
                </div>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Paste your HTML markup here..."
                  className={cn(tc.field, "w-full h-[28rem] p-4 font-mono text-sm resize-y")}
                  spellCheck={false}
                  aria-label="Input HTML"
                />
              </div>

              <div className="rounded-xl border border-theme-border bg-theme-surface p-4 sm:p-5 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3 min-h-9">
                  <h2 className="text-lg font-semibold text-theme-heading flex items-center gap-2">
                    <IconSparkles className="w-5 h-5 text-brand-primary" />
                    {outputMode === "minified" ? "Minified Output" : "De-minified Output"}
                  </h2>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-theme-muted tabular-nums">{outputBytes.toLocaleString()} bytes</span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      disabled={!output}
                      className={cn(tc.btn, "px-3 py-1.5 text-sm", copySuccess ? "theme-btn-success" : "theme-btn-secondary")}
                    >
                      {copySuccess ? <IconCheck className="w-4 h-4" /> : <IconCopy className="w-4 h-4" />}
                      {copySuccess ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={!output}
                      className={cn(tc.btnSecondary, "px-3 py-1.5 text-sm")}
                    >
                      <IconDownload className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                </div>
                <textarea
                  value={output}
                  readOnly
                  placeholder="Press Minify or De-minify to see the result here..."
                  className={cn(
                    tc.field,
                    "w-full h-[28rem] p-4 font-mono text-sm resize-y bg-theme-code-bg text-theme-code-text focus:ring-0",
                  )}
                  spellCheck={false}
                  aria-label={outputMode === "minified" ? "Minified output" : "De-minified output"}
                />
              </div>
            </section>

            {/* 3. Results */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard title="Original Size" value={`${originalBytes.toLocaleString()} bytes`} icon={<IconCode className="w-4 h-4" />} />
              <StatCard
                title={outputMode === "minified" ? "Minified Size" : "De-minified Size"}
                value={`${outputBytes.toLocaleString()} bytes`}
                icon={outputMode === "minified" ? <IconArrowsMinimize className="w-4 h-4" /> : <IconSparkles className="w-4 h-4" />}
              />
              <StatCard title="Saved" value={`${savings}%`} icon={<IconBolt className="w-4 h-4" />} highlight />

              <div className="sm:col-span-3 bg-theme-surface-muted border border-theme-border rounded-lg p-3 flex items-start gap-3">
                <IconShieldLock className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                <div className="text-sm text-theme-body">
                  <p className="font-semibold">100% Private Processing</p>
                  <p className="mt-1 text-theme-muted">Everything runs locally in your browser. Your HTML never leaves your device.</p>
                </div>
              </div>
            </section>
          </main>
        </div>

        <ToolContentDisplay
          title={toolContent["html-minifier"].title}
          intro={toolContent["html-minifier"].intro}
          benefits={toolContent["html-minifier"].benefits}
          useCases={toolContent["html-minifier"].useCases}
        />

        <ToolInfo
          title="A free HTML minifier in your browser"
          description="Minify HTML code online without installing html-minifier-terser from npm. Shrink landing pages, templates, static sites, and HTML email, then copy the result or download the file."
          features={[
            {
              title: "Comment Removal",
              description: "Strip non-essential HTML comments to reduce file size before deployment.",
              icon: IconTrash,
            },
            {
              title: "Whitespace Optimization",
              description: "Collapse redundant spacing between elements for compact, clean output.",
              icon: IconArrowsMinimize,
            },
            {
              title: "HTML Un-minifier",
              description: "De-minify compact HTML into indented, readable code for debugging and reviews.",
              icon: IconSparkles,
            },
            {
              title: "Runs in the Browser",
              description: "The HTML minifier works locally, with no uploads, logs, or server processing.",
              icon: IconShieldLock,
            },
          ]}
          steps={[
            {
              title: "Paste HTML Code",
              description: "Paste HTML code, or the contents of an HTML file, into the input panel.",
            },
            {
              title: "Set Options",
              description: "Toggle comment removal and whitespace collapsing based on your needs.",
            },
            {
              title: "Minify or De-minify",
              description: "Generate compact HTML for production or readable HTML for editing and debugging.",
            },
            {
              title: "Copy or Download",
              description: "Copy the minified HTML or download it as an .html file.",
            },
          ]}
          privacyInfo="All HTML processing is fully client-side. Nothing is uploaded or stored."
          faqs={faqs}
        />

        <RelatedTools currentToolSlug="html-minifier" category="Data" />
      </div>
    </div>
  );
}

function OptionToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-theme-body bg-theme-surface-muted border border-theme-border rounded-lg px-3 py-2 cursor-pointer select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-brand-primary" />
      {label}
    </label>
  );
}

function StatCard({ title, value, icon, highlight = false }: { title: string; value: string; icon: ReactNode; highlight?: boolean }) {
  return (
    <div
      className={`rounded-xl border p-4 ${highlight ? "border-brand-primary/40 bg-brand-primary/10" : "border-theme-border bg-theme-surface"}`}
    >
      <div className="text-xs uppercase tracking-wide text-theme-muted mb-2">{title}</div>
      <div className="flex items-center justify-between">
        <span className={`text-lg font-bold ${highlight ? "text-brand-light" : "text-theme-heading"}`}>{value}</span>
        <span className={`shrink-0 ${highlight ? "text-brand-primary" : "text-theme-muted"}`}>{icon}</span>
      </div>
    </div>
  );
}

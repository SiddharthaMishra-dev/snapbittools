import { createFileRoute, Link } from "@tanstack/react-router";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";

import RelatedTools from "@/components/RelatedTools";
import ShareArticle from "@/components/ShareArticle";
import { blogOgImage, getSeoMetadata } from "@/lib/seo";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

const PUBLISHED_DATE = "2026-12-04";
const MODIFIED_DATE = "2026-12-04";
const SITE = "https://snapbittools.com";
const PATH = "/what-is-base64-image";
const TITLE = "What Is a Base64 Image? Base64 vs PNG and JPG, Explained (2026)";
const DESCRIPTION =
  "What a Base64 image is, why it exists, and when it beats a regular PNG or JPG. Real size tests, code examples, and free tools to convert image to Base64 and Base64 to image.";

const linkClass = "text-brand-primary hover:text-brand-hover hover:underline";
const codeClass =
  "block overflow-x-auto p-4 bg-theme-surface border border-theme-border rounded-lg text-xs sm:text-sm leading-relaxed font-mono text-theme-body";
const inlineCode = "text-sm px-1 py-0.5 rounded bg-theme-surface border border-theme-border";

/** A real 1×1 PNG pixel in SnapBit blue (37, 99, 235). Verified to decode. */
const PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNQTX79HwAElwJziYO9bAAAAABJRU5ErkJggg==";

const faqs = [
  {
    question: "What is a Base64 image?",
    answer:
      "A Base64 image is a normal image file (PNG, JPG, WebP, SVG, GIF) whose bytes have been rewritten as plain text using 64 safe characters. Put it inside a data URI like data:image/png;base64,... and a browser can show it without downloading a separate file.",
  },
  {
    question: "Is Base64 smaller than PNG or JPG?",
    answer:
      "No. Base64 makes an image about 33% bigger, because every 3 bytes become 4 characters. Gzip or Brotli on your HTML or CSS wins most of that back, but a Base64 image is never smaller than the file it came from.",
  },
  {
    question: "How do I convert an image to Base64 online?",
    answer:
      "Open SnapBit’s Image to Base64 tool, drop in a PNG, JPG, WebP, SVG, or GIF, and copy the result. You get a complete data URI you can paste into an img tag, CSS, or JSON. The image is converted in your browser and never uploaded.",
  },
  {
    question: "How do I convert Base64 back to an image?",
    answer:
      "Paste the string into SnapBit’s Base64 to File tool and download the file. If the string starts with data:image/png;base64, the file type is detected for you. For raw Base64, look at the first characters: iVBORw0KGgo means PNG and /9j/ means JPEG.",
  },
  {
    question: "Is Base64 a form of encryption?",
    answer:
      "No. Base64 is an encoding, not encryption. Anyone can decode it in one line of code. Never use it to hide passwords, keys, or private images.",
  },
  {
    question: "When should I use Base64 images?",
    answer:
      "For tiny images, roughly under 4 KB: small icons, loading spinners, blurred placeholders, and images inside JSON or single-file exports. For photos and anything large or reused across pages, a regular compressed WebP, AVIF, or JPG file is faster.",
  },
  {
    question: "Do Base64 images work in emails?",
    answer:
      "Not reliably. Many email clients, Gmail included, block or strip data URI images. For email, host the image and link to it, or attach it and reference it with a Content-ID.",
  },
  {
    question: "Should I save images as Base64 in MongoDB or another database?",
    answer:
      "Usually not. A Base64 string is a third bigger than the image and has to be decoded on every read. Store the raw bytes (BinData in MongoDB, BYTEA in Postgres), or better, store the file in object storage and keep only its URL. MongoDB documents also have a 16 MB limit.",
  },
  {
    question: "Why does my SVG to Base64 string look longer than the SVG?",
    answer:
      "Because Base64 adds a third to any input. SVG is already text, so you can skip Base64 and URL-encode it instead (data:image/svg+xml,...). That is usually shorter and compresses better.",
  },
];

const tocItems: [string, string][] = [
  ["#what-is-base64", "What is a Base64 image?"],
  ["#how-it-works", "How Base64 encoding works (the 60-second version)"],
  ["#why-base64-exists", "Why Base64 exists at all"],
  ["#base64-vs-png-jpg", "Base64 vs PNG and JPG: the honest comparison"],
  ["#real-size-test", "We measured it: how much bigger is Base64?"],
  ["#when-to-use", "When a Base64 image is the right call"],
  ["#when-not-to-use", "When to stick with regular image files"],
  ["#convert-online", "How to convert an image to Base64 online"],
  ["#base64-to-image", "How to convert Base64 to an image (PNG, JPG and more)"],
  ["#html-css", "Using Base64 images in HTML and CSS"],
  ["#code", "Image to Base64 in JavaScript, Node, and Python"],
  ["#svg", "SVG to Base64 (and why you might skip it)"],
  ["#mistakes", "Common Base64 image mistakes"],
  ["#related-tools", "Related free tools"],
  ["#faqs", "FAQs"],
];

const comparison = [
  ["File size", "33% bigger than the original (less after gzip)", "The original size"],
  [
    "HTTP requests",
    "None: it ships inside the HTML, CSS, or JSON",
    "One per image (cheap with HTTP/2 and HTTP/3)",
  ],
  [
    "Browser caching",
    "Cached only as part of the file it lives in",
    "Cached on its own, reused across pages",
  ],
  ["Lazy loading", "Not possible: it downloads with the page", 'Works with loading="lazy"'],
  [
    "Render blocking",
    "Inside CSS or the <head>, it delays first paint",
    "Loads alongside the page",
  ],
  ["Works offline in one file", "Yes", "No, the files travel separately"],
  ["Fits in JSON, XML, or a text field", "Yes", "No, it needs multipart upload or a URL"],
  [
    "Shows in Google Images",
    "Unlikely: it has no URL of its own",
    "Yes, with good file names and alt text",
  ],
  ["Easy to edit and diff", "No, it’s a wall of text", "Yes"],
];

const sizeTest = [
  ["favicon-32x32.png", "1.1 KB", "1.5 KB (+33.6%)", "1.2 KB (+4.7%)"],
  ["android-chrome-192x192.png", "18.2 KB", "24.3 KB (+33.3%)", "18.5 KB (+1.6%)"],
  ["og.webp", "53.6 KB", "71.5 KB (+33.3%)", "54.6 KB (+1.8%)"],
  ["android-chrome-512x512.png", "106.9 KB", "142.6 KB (+33.3%)", "108.7 KB (+1.7%)"],
];

const signatures = [
  ["PNG", "iVBORw0KGgo", "image/png"],
  ["JPEG / JPG", "/9j/", "image/jpeg"],
  ["GIF", "R0lGOD", "image/gif"],
  ["WebP", "UklGR", "image/webp"],
  ["SVG", "PHN2Zy (or PD94bWwg if it starts with <?xml)", "image/svg+xml"],
  ["PDF", "JVBERi0", "application/pdf"],
  ["ZIP, DOCX, XLSX", "UEsDB", "application/zip (or the Office type)"],
];

const goodUses = [
  {
    title: "Tiny icons and UI bits",
    desc: "A 600-byte arrow, check mark, or loading spinner. Inlining it saves a request and the icon is there on first paint, with no flash of a missing image.",
  },
  {
    title: "Blurred placeholders",
    desc: "The ‘blur-up’ trick: a 20-pixel version of a photo, Base64 encoded, shows instantly while the real image loads. Next.js does exactly this with its blurDataURL option.",
  },
  {
    title: "Images inside JSON and APIs",
    desc: "JSON can’t hold raw bytes. If an API wants an avatar, a signature, or a scanned receipt in the request body, Base64 is how it gets there.",
  },
  {
    title: "Single-file exports",
    desc: "An HTML report, a saved web page, or a Jupyter notebook that has to work as one file. Notebooks store every chart as a Base64 PNG for this reason.",
  },
  {
    title: "Canvas and screenshots",
    desc: "canvas.toDataURL() hands you a Base64 PNG of whatever you drew. Signature pads, meme makers, and chart exports all start here.",
  },
  {
    title: "Config files and environment variables",
    desc: "Need a small certificate, key file, or logo in a YAML file or an env var? Base64 turns it into one safe line of text.",
  },
];

const badUses = [
  {
    title: "Photos and hero images",
    desc: 'A 200 KB photo becomes about 267 KB of text that blocks your page from rendering. Serve it as a compressed WebP or AVIF file with loading="lazy" instead.',
  },
  {
    title: "Anything reused across pages",
    desc: "A logo inlined into every HTML page is downloaded again on every page. As a file, the browser downloads it once and caches it.",
  },
  {
    title: "Images you want found on Google",
    desc: "Product photos and infographics need a real URL, a good file name, and alt text to rank in Google Images. An inline string gives search engines very little to work with.",
  },
  {
    title: "HTML emails",
    desc: "Gmail and many other clients strip data URI images. Link to a hosted image instead.",
  },
  {
    title: "Database storage",
    desc: "Saving Base64 strings in MongoDB, MySQL, or Postgres wastes a third of the space and costs a decode on every read. Store bytes, or store a URL.",
  },
];

const mistakes = [
  {
    title: "Forgetting the data URI prefix",
    desc: "Raw Base64 in an img src won’t show anything. The browser needs data:image/png;base64, in front so it knows what the text is.",
  },
  {
    title: "Using the wrong MIME type",
    desc: "Labelling a JPEG as image/png usually still works in browsers, but other software may refuse it. Check the first characters (see the table above) and match them.",
  },
  {
    title: "Line breaks in the string",
    desc: "Some tools wrap Base64 every 76 characters, which is fine for email but breaks data URIs in CSS and some parsers. Strip the newlines before pasting.",
  },
  {
    title: "Mixing up Base64 and Base64URL",
    desc: "JWTs and URL-safe tokens use - and _ instead of + and /, and often drop the = padding. A normal decoder may reject them until you swap the characters back.",
  },
  {
    title: "Inlining images that were never compressed",
    desc: "Base64 keeps every byte of the original, waste included. Compress and resize first, then encode. A 2 MB PNG screenshot encoded as-is becomes 2.7 MB of text.",
  },
  {
    title: "Thinking Base64 hides anything",
    desc: "It’s an encoding anyone can reverse in a second. It is not encryption and adds zero security.",
  },
];

const steps = [
  {
    step: "1",
    title: "Shrink it first",
    desc: "Crop, resize, and compress the image. Every byte you save here is a byte and a third saved in the Base64 string.",
  },
  {
    step: "2",
    title: "Open Image to Base64",
    desc: "Drop your PNG, JPG, WebP, SVG, or GIF into the converter. It runs in your browser, so the image is never uploaded.",
  },
  {
    step: "3",
    title: "Copy the data URI",
    desc: "You get the full string, data:image/...;base64, prefix included, ready to paste.",
  },
  {
    step: "4",
    title: "Paste it where you need it",
    desc: "An img src, a CSS background-image, a JSON field, or a Markdown file.",
  },
];

const imgTagSnippet = `<!-- base64 img tag: a 1×1 blue pixel -->
<img
  src="data:image/png;base64,${PIXEL_PNG}"
  width="16"
  height="16"
  alt="Blue dot"
/>`;

const cssSnippet = `/* background image base64 */
.icon-check {
  width: 16px;
  height: 16px;
  background-image: url("data:image/png;base64,${PIXEL_PNG}");
  background-size: contain;
}`;

const jsEncodeSnippet = `// convert image to base64 javascript (browser)
function imageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result); // "data:image/png;base64,iVBORw0..."
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// image URL to base64 (the other site must allow CORS)
async function imageUrlToBase64(url) {
  const blob = await (await fetch(url)).blob();
  return imageToBase64(blob);
}`;

const jsDecodeSnippet = `// convert base64 to image in javascript and download it
async function downloadBase64(dataUri, fileName) {
  const blob = await (await fetch(dataUri)).blob();
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: fileName });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

downloadBase64("data:image/png;base64,iVBORw0KGgo...", "image.png");`;

const nodeSnippet = `// image to base64 in Node.js
import { readFileSync, writeFileSync } from "node:fs";

const base64 = readFileSync("logo.png").toString("base64");
const dataUri = \`data:image/png;base64,\${base64}\`;

// and base64 back to a file
writeFileSync("logo-copy.png", Buffer.from(base64, "base64"));`;

const pythonSnippet = `# python image to base64
import base64

with open("logo.png", "rb") as f:
    encoded = base64.b64encode(f.read()).decode("ascii")

data_uri = f"data:image/png;base64,{encoded}"

# base64 to image in python
with open("logo-copy.png", "wb") as f:
    f.write(base64.b64decode(encoded))`;

const svgSnippet = `/* SVG to Base64: 184 characters */
url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZD0iTTUgMTJsNSA1TDIwIDciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzI1NjNlYiIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9zdmc+")

/* Same SVG, URL-encoded: 152 characters */
url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 12l5 5L20 7' fill='none' stroke='%232563eb' stroke-width='2'/%3E%3C/svg%3E")`;

const encodingSnippet = `Text:     M        a        n
Bytes:    77       97       110
Bits:     01001101 01100001 01101110
Groups:   010011 010110 000101 101110
Indexes:  19     22     5      46
Base64:   T      W      F      u        →  "TWFu"`;

export const Route = createFileRoute("/_wrap/what-is-base64-image")({
  head: () =>
    getSeoMetadata({
      title: TITLE,
      description: DESCRIPTION,
      keywords: [
        "base64 image",
        "base 64 image",
        "base 64 to image",
        "image to base64",
        "base64 encode image",
        "png base64",
        "png to base 64",
        "base64 to png",
        "base64 to image converter",
        "base64 convert image",
        "convert image to base64 online",
        "image to base64 online",
        "base64 image online",
        "svg to base64",
        "jpg to base64",
        "base64 to jpg",
        "jpeg to base64",
        "image jpeg base64",
        "html to base64",
        "base64 image example",
        "convert image to base64 javascript",
        "image to base64 string",
        "python image to base64",
        "base64 img tag",
        "background image base64",
      ],
      url: PATH,
      type: "article",
      image: blogOgImage(PATH),
      imageAlt: TITLE,
      article: {
        publishedTime: PUBLISHED_DATE,
        modifiedTime: MODIFIED_DATE,
        section: "Developer Guides",
      },
      faqs,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Blogs", path: "/blogs" },
        { name: "What Is a Base64 Image?", path: PATH },
      ],
      schema: {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: TITLE,
        description: DESCRIPTION,
        url: `${SITE}${PATH}`,
        datePublished: PUBLISHED_DATE,
        dateModified: MODIFIED_DATE,
        author: {
          "@type": "Person",
          name: "Siddhartha Mishra",
          url: "https://sidme.dev/",
        },
        publisher: {
          "@type": "Organization",
          name: "SnapBit Tools",
          url: SITE,
          logo: { "@type": "ImageObject", url: `${SITE}/android-chrome-512x512.png` },
        },
        image: {
          "@type": "ImageObject",
          url: blogOgImage(PATH),
          width: 1200,
          height: 630,
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": `${SITE}${PATH}`,
        },
        keywords:
          "base64 image, image to base64, base64 to image, base64 encode image, png base64, svg to base64, jpg to base64",
        articleSection: "Developer Guides",
        proficiencyLevel: "Beginner",
        inLanguage: "en-US",
        about: {
          "@type": "Thing",
          name: "Base64",
          description: "Encoding images and files as text with Base64 and data URIs",
        },
        mentions: [
          {
            "@type": "SoftwareApplication",
            name: "SnapBit Image to Base64",
            applicationCategory: "DeveloperApplication",
            url: `${SITE}/image-to-base64`,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          {
            "@type": "SoftwareApplication",
            name: "SnapBit Base64 to File",
            applicationCategory: "DeveloperApplication",
            url: `${SITE}/base64-to-file`,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
        ],
      },
    }),
  component: BlogPage,
});

function StepList({ items }: { items: { step: string; title: string; desc: string }[] }) {
  return (
    <ol className="space-y-4">
      {items.map(({ step, title, desc }) => (
        <li
          key={step}
          className="flex gap-4 p-5 bg-theme-surface-muted border border-theme-border/40 rounded-lg transition-all"
        >
          <div className="w-8 h-8 rounded-full bg-brand-primary/20 border border-brand-primary/30 flex items-center justify-center text-brand-primary font-bold text-sm shrink-0">
            {step}
          </div>
          <div>
            <h3 className="font-semibold text-theme-heading mb-1">{title}</h3>
            <p className="text-sm text-theme-muted leading-relaxed">{desc}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function CardGrid({ items }: { items: { title: string; desc: string }[] }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {items.map(({ title, desc }) => (
        <div
          key={title}
          className="p-5 bg-theme-surface border border-theme-border rounded-lg"
        >
          <h3 className="font-semibold text-theme-heading mb-2">{title}</h3>
          <p className="text-sm text-theme-muted leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  );
}

function Table({ headings, rows, mono }: { headings: string[]; rows: string[][]; mono?: number }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-theme-border mb-6">
      <table className="w-full text-sm min-w-[560px]">
        <thead className="bg-theme-surface">
          <tr className="border-b border-theme-border">
            {headings.map((heading) => (
              <th
                key={heading}
                className="text-left py-3 px-3 text-theme-muted font-medium text-xs uppercase tracking-wide"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-theme-border">
          {rows.map(([label, ...cells]) => (
            <tr key={label}>
              <td className="py-3 px-3 text-theme-heading font-medium text-xs">{label}</td>
              {cells.map((cell, i) => (
                <td
                  key={i}
                  className={cn("py-3 px-3 text-theme-body text-xs", mono === i + 1 && "font-mono")}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="mb-6">
      <code className={codeClass}>{children}</code>
    </pre>
  );
}

function BlogPage() {
  return (
    <div className="min-h-screen py-2 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 mt-4">
          <div className="flex flex-wrap items-center gap-2 text-sm mb-5">
            <span className="bg-brand-primary/10 border border-brand-primary/30 rounded-full px-3 py-0.5 text-xs font-medium text-brand-primary">
              Developer Guides
            </span>
            <span className="text-theme-body">·</span>
            <time
              dateTime={PUBLISHED_DATE}
              className="text-theme-muted text-xs"
            >
              December 4, 2026
            </time>
            <span className="text-theme-body">·</span>
            <span className="text-theme-muted text-xs">13 min read</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-theme-heading leading-tight mb-6">
            What Is a Base64 Image? Base64 vs PNG and JPG, Explained
          </h1>

          <p className="text-lg text-theme-muted leading-relaxed">
            You’ve probably seen one: a giant blob of letters starting with{" "}
            <code className={inlineCode}>data:image/png;base64,iVBORw0KGgo…</code> sitting in
            someone’s HTML. That’s a{" "}
            <strong className="text-theme-heading font-medium">Base64 image</strong>. In this guide
            we’ll unpack what it actually is, why it exists, when it’s genuinely better than a plain
            PNG or JPG, and when it quietly makes your site slower. We even ran the numbers on real
            files.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-violet-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
              S
            </div>
            <div>
              <p className="text-sm font-medium text-theme-heading">Siddhartha Mishra</p>
              <p className="text-xs text-theme-muted">
                <a
                  href={SITE}
                  className="hover:text-brand-primary transition-colors"
                >
                  SnapBit Tools
                </a>
              </p>
            </div>
            <ShareArticle
              title={TITLE}
              description={DESCRIPTION}
              path={PATH}
              className="ml-auto"
            />
          </div>
        </header>

        <div className="mb-10 p-5 bg-brand-primary/10 border border-brand-primary/30 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-theme-body leading-relaxed">
            Just need the string? Drop an image into the free converter and copy the result. It runs
            in your browser, so nothing is uploaded.
          </p>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to="/image-to-base64"
              className={cn(
                tc.btnPrimary,
                "inline-flex items-center gap-2 font-semibold px-4 py-2.5",
              )}
            >
              Image to Base64
              <IconChevronRight className="w-4 h-4" />
            </Link>
            <Link
              to="/base64-to-file"
              className={cn(
                tc.btnSecondary,
                "inline-flex items-center gap-2 font-semibold px-4 py-2.5",
              )}
            >
              Base64 to image
            </Link>
          </div>
        </div>

        <nav
          className="mb-14 p-6 bg-theme-surface/50 border border-theme-border rounded-lg"
          aria-label="Article contents"
        >
          <h2 className="text-xs font-semibold text-theme-muted uppercase tracking-wider mb-4">
            Table of Contents
          </h2>
          <ol className="space-y-2.5 text-sm">
            {tocItems.map(([href, text]) => (
              <li
                key={href}
                className="flex items-center gap-1.5"
              >
                <IconChevronRight className="w-3.5 h-3.5 text-theme-body shrink-0" />
                <a
                  href={href}
                  className="text-brand-primary hover:text-brand-hover hover:underline transition-colors"
                >
                  {text}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="space-y-20">
          <section
            id="what-is-base64"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              What is a Base64 image?
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Here’s the short version: a Base64 image is a regular image file, rewritten as text.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              A PNG or JPG on your disk is binary, a long run of bytes that only makes sense to an
              image decoder. Base64 takes those bytes and spells them out using just 64 “safe”
              characters: A to Z, a to z, 0 to 9, plus <code className={inlineCode}>+</code> and{" "}
              <code className={inlineCode}>/</code>, with <code className={inlineCode}>=</code> as
              padding at the end. The result is a string you can paste anywhere text is allowed.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              Wrap that string in a{" "}
              <strong className="text-theme-heading font-medium">data URI</strong> and a browser
              treats it like an image URL:
            </p>
            <Code>{`data:image/png;base64,${PIXEL_PNG}`}</Code>
            <p className="text-theme-body leading-relaxed mb-4">
              That’s a complete, working{" "}
              <strong className="text-theme-heading font-medium">base64 image example</strong>: a
              single blue pixel. The parts are simple:
            </p>
            <ul className="space-y-2.5 text-theme-body leading-relaxed list-disc pl-5">
              <li>
                <code className={inlineCode}>data:</code> tells the browser the content is right
                here, not at another address.
              </li>
              <li>
                <code className={inlineCode}>image/png</code> is the MIME type. A JPEG would say{" "}
                <code className={inlineCode}>image/jpeg</code>, an SVG{" "}
                <code className={inlineCode}>image/svg+xml</code>.
              </li>
              <li>
                <code className={inlineCode}>;base64,</code> says the text after the comma is
                Base64.
              </li>
              <li>The rest is the image itself, encoded.</li>
            </ul>
          </section>

          <section
            id="how-it-works"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              How Base64 encoding works (the 60-second version)
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Computers store everything in bytes, and a byte is 8 bits. Base64 regroups those bits
              into chunks of 6. Six bits can hold 64 different values, and each value maps to one
              character in the Base64 alphabet. That’s where the name comes from.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              The classic example is the word “Man”. Three bytes in, four characters out:
            </p>
            <Code>{encodingSnippet}</Code>
            <p className="text-theme-body leading-relaxed mb-4">
              Notice the ratio:{" "}
              <strong className="text-theme-heading font-medium">
                every 3 bytes become 4 characters
              </strong>
              . That’s why a Base64 image is always about 33% larger than the original file. When
              the input isn’t a multiple of 3 bytes, the end gets padded with one or two{" "}
              <code className={inlineCode}>=</code> signs (“Ma” becomes{" "}
              <code className={inlineCode}>TWE=</code>, “M” becomes{" "}
              <code className={inlineCode}>TQ==</code>).
            </p>
            <p className="text-theme-body leading-relaxed">
              The rules live in an internet standard, RFC 4648, and data URIs are defined in RFC
              2397. That’s why a string made by any tool decodes the same way in every browser and
              every language.
            </p>
          </section>

          <section
            id="why-base64-exists"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Why Base64 exists at all
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              If Base64 makes files bigger, why does anyone use it? Because a lot of the internet
              was built to carry <em>text</em>, not raw bytes.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              Email is the original reason. Early mail systems only reliably passed plain 7-bit
              text, and some would mangle anything else. So when you attach a photo to an email
              today, your mail app still quietly Base64 encodes it behind the scenes.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              The same problem shows up all over modern tech:
            </p>
            <ul className="space-y-2.5 text-theme-body leading-relaxed list-disc pl-5 mb-4">
              <li>
                <strong className="text-theme-heading font-medium">JSON and XML</strong> are text
                formats. They have no way to hold raw image bytes, so APIs send images as Base64
                strings.
              </li>
              <li>
                <strong className="text-theme-heading font-medium">HTML and CSS</strong> are text
                too. A data URI lets you put an image right inside the markup or stylesheet.
              </li>
              <li>
                <strong className="text-theme-heading font-medium">
                  URLs, cookies, and tokens
                </strong>{" "}
                can only use certain characters. A URL-safe flavour of Base64 (it swaps{" "}
                <code className={inlineCode}>+</code> and <code className={inlineCode}>/</code> for{" "}
                <code className={inlineCode}>-</code> and <code className={inlineCode}>_</code>) is
                what makes JWTs work.
              </li>
              <li>
                <strong className="text-theme-heading font-medium">
                  Config files and environment variables
                </strong>{" "}
                are one line of text, and Base64 squeezes a certificate or an image into that line.
              </li>
            </ul>
            <p className="text-theme-body leading-relaxed">
              One thing Base64 is <em>not</em>: encryption. Anyone can decode it instantly. If
              you’re hiding something, Base64 hides it about as well as writing it in pencil.
            </p>
          </section>

          <section
            id="base64-vs-png-jpg"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Base64 vs PNG and JPG: the honest comparison
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Quick reality check first: Base64 isn’t a competitor to PNG or JPG. A{" "}
              <strong className="text-theme-heading font-medium">PNG base64</strong> string{" "}
              <em>is</em> a PNG, just packaged as text. The real question is whether to ship your
              image as a separate file or tucked inline inside something else.
            </p>
            <p className="text-theme-body leading-relaxed mb-6">
              Here’s how the two approaches stack up:
            </p>
            <Table
              headings={["", "Base64 (inline)", "Regular image file"]}
              rows={comparison}
            />
            <p className="text-theme-body leading-relaxed">
              The pattern is clear. Base64 wins on <em>portability</em>: one self-contained thing,
              no extra request, works anywhere text works. Regular files win on{" "}
              <em>performance at scale</em>: caching, lazy loading, smaller payloads, and better
              SEO.
            </p>
          </section>

          <section
            id="real-size-test"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              We measured it: how much bigger is Base64?
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              “About 33% bigger” gets repeated a lot, so we tested it on real images from this very
              site. We encoded each one, then gzipped the Base64 text the way a web server would
              compress HTML or CSS.
            </p>
            <Table
              headings={["File", "Original", "As Base64", "Base64 after gzip"]}
              rows={sizeTest}
            />
            <p className="text-theme-body leading-relaxed mb-4">Two takeaways:</p>
            <ul className="space-y-2.5 text-theme-body leading-relaxed list-disc pl-5 mb-4">
              <li>
                The raw overhead is a rock-solid{" "}
                <strong className="text-theme-heading font-medium">33%</strong>. Tiny files land
                slightly above it because of padding.
              </li>
              <li>
                Server compression wins most of it back. Inside a gzipped HTML or CSS file, the
                Base64 version was only{" "}
                <strong className="text-theme-heading font-medium">1.6% to 4.7%</strong> bigger than
                the original image.
              </li>
            </ul>
            <p className="text-theme-body leading-relaxed">
              So size isn’t the dealbreaker people think it is. The bigger costs are the ones in the
              comparison table: no separate caching, no lazy loading, and render blocking. Those are
              what slow a page down when you inline the wrong images.
            </p>
          </section>

          <section
            id="when-to-use"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              When a Base64 image is the right call
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              The sweet spot is{" "}
              <strong className="text-theme-heading font-medium">small and self-contained</strong>.
              Even build tools agree: Vite inlines assets under 4 KB as Base64 by default, and
              webpack’s cut-off is 8 KB.
            </p>
            <CardGrid items={goodUses} />
          </section>

          <section
            id="when-not-to-use"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              When to stick with regular image files
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Base64 gets misused most with big, shared, or searchable images. If any of these sound
              like your case, keep it as a file.
            </p>
            <div className="mb-6">
              <CardGrid items={badUses} />
            </div>
            <p className="text-theme-body leading-relaxed">
              For those, the fastest path is a properly sized, compressed file. Use the{" "}
              <Link
                to="/image-compressor"
                className={linkClass}
              >
                Image Compressor
              </Link>{" "}
              and convert to a modern format with the{" "}
              <Link
                to="/image-format-converter"
                className={linkClass}
              >
                Image Format Converter
              </Link>
              . Our guide to{" "}
              <Link
                to="/compress-image-for-web-without-quality-loss"
                className={linkClass}
              >
                compressing images for the web without losing quality
              </Link>{" "}
              walks through the settings.
            </p>
          </section>

          <section
            id="convert-online"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              How to convert an image to Base64 online
            </h2>
            <p className="text-theme-body leading-relaxed mb-8">
              Whether it’s <strong className="text-theme-heading font-medium">PNG to Base64</strong>
              , <strong className="text-theme-heading font-medium">JPG to Base64</strong>, or a
              WebP, SVG, or GIF, the steps are the same.
            </p>
            <div className="mb-8">
              <StepList items={steps} />
            </div>
            <p className="text-theme-body leading-relaxed mb-6">
              Most “convert image to Base64 online” sites upload your file to their server to do
              this. That’s overkill for a job your browser can do on its own, and a bad idea for
              screenshots, IDs, or anything private. SnapBit’s converter reads the file locally with
              the browser’s own FileReader, so the image never leaves your device.
            </p>
            <Link
              to="/image-to-base64"
              className={cn(
                tc.btnPrimary,
                "inline-flex items-center gap-2 font-semibold px-6 py-3 group",
              )}
            >
              Convert image to Base64
              <IconChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <p className="text-theme-body leading-relaxed mt-6 text-sm">
              Searching for a “64 by 64 image converter”? That’s a different job: resizing an image
              to 64×64 pixels. Use the{" "}
              <Link
                to="/image-resizer"
                className={linkClass}
              >
                Image Resizer
              </Link>{" "}
              for that, then encode the result here if you need it inline.
            </p>
          </section>

          <section
            id="base64-to-image"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              How to convert Base64 to an image (PNG, JPG and more)
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Going the other way,{" "}
              <strong className="text-theme-heading font-medium">Base64 to image</strong>, is just
              as quick. Paste the string into the{" "}
              <Link
                to="/base64-to-file"
                className={linkClass}
              >
                Base64 to File converter
              </Link>{" "}
              and download the result. If your string starts with a data URI like{" "}
              <code className={inlineCode}>data:image/png;base64,</code>, the file type is picked up
              automatically, so{" "}
              <strong className="text-theme-heading font-medium">Base64 to PNG</strong> or{" "}
              <strong className="text-theme-heading font-medium">Base64 to JPG</strong> just works.
              It handles PDFs, ZIPs, and Office files too.
            </p>
            <p className="text-theme-body leading-relaxed mb-6">
              Got raw Base64 with no prefix? You can usually tell what it is from the first few
              characters, because every file format starts with the same “magic bytes”. We encoded
              each format’s header to build this cheat sheet:
            </p>
            <Table
              headings={["Format", "Base64 starts with", "MIME type to use"]}
              rows={signatures}
              mono={1}
            />
            <p className="text-theme-body leading-relaxed">
              Match the start of your string to the table, set that MIME type in the converter, and
              download. If the downloaded file won’t open, the string was probably cut off when it
              was copied. Check that it ends where it should, often with{" "}
              <code className={inlineCode}>=</code> or <code className={inlineCode}>==</code>.
            </p>
          </section>

          <section
            id="html-css"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Using Base64 images in HTML and CSS
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              A <strong className="text-theme-heading font-medium">Base64 img tag</strong> looks
              exactly like a normal one. The data URI just goes where the file path would be:
            </p>
            <Code>{imgTagSnippet}</Code>
            <p className="text-theme-body leading-relaxed mb-4">
              Keep the <code className={inlineCode}>width</code>,{" "}
              <code className={inlineCode}>height</code>, and{" "}
              <code className={inlineCode}>alt</code> attributes. They matter for layout and
              accessibility no matter where the image comes from.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              For a{" "}
              <strong className="text-theme-heading font-medium">background image in Base64</strong>
              , use the same string inside <code className={inlineCode}>url()</code>:
            </p>
            <Code>{cssSnippet}</Code>
            <p className="text-theme-body leading-relaxed">
              CSS is usually the better home. Your stylesheet is cached across pages, so the inlined
              icon is downloaded once instead of with every HTML page. One heads-up: if your site
              uses a Content Security Policy, <code className={inlineCode}>img-src</code> has to
              allow <code className={inlineCode}>data:</code> or the image will be blocked.
            </p>
          </section>

          <section
            id="code"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Image to Base64 in JavaScript, Node, and Python
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Need to do it in code? Here are copy-paste versions for the most common setups.
            </p>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">Browser JavaScript</h3>
            <p className="text-theme-body leading-relaxed mb-4">
              <code className={inlineCode}>FileReader.readAsDataURL()</code> turns a file from an{" "}
              <code className={inlineCode}>&lt;input type="file"&gt;</code> into an{" "}
              <strong className="text-theme-heading font-medium">image to Base64 string</strong>,
              data URI included:
            </p>
            <Code>{jsEncodeSnippet}</Code>
            <p className="text-theme-body leading-relaxed mb-4">
              And to turn a Base64 string back into a downloadable image:
            </p>
            <Code>{jsDecodeSnippet}</Code>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">Node.js</h3>
            <Code>{nodeSnippet}</Code>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">Python</h3>
            <Code>{pythonSnippet}</Code>
            <p className="text-theme-body leading-relaxed">
              Want to be sure the round trip didn’t change a single byte? Hash the original and the
              decoded copy with the{" "}
              <Link
                to="/hash-generator"
                className={linkClass}
              >
                Hash Generator
              </Link>
              . Matching SHA-256 checksums mean identical files.
            </p>
          </section>

          <section
            id="svg"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              SVG to Base64 (and why you might skip it)
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              <strong className="text-theme-heading font-medium">SVG to Base64</strong> works fine,
              and the{" "}
              <Link
                to="/image-to-base64"
                className={linkClass}
              >
                Image to Base64
              </Link>{" "}
              tool handles SVG files. But here’s a trick most guides miss: SVG is already text, so
              you don’t need Base64 at all. You can URL-encode it and put it straight into a data
              URI.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              We tried both with the same 138-character check-mark icon:
            </p>
            <Code>{svgSnippet}</Code>
            <p className="text-theme-body leading-relaxed mb-4">
              The URL-encoded version is about 17% shorter, it compresses better, and you can still
              read and tweak it (change the colour right in the string!). Use Base64 for SVG only
              when a tool or system insists on it.
            </p>
            <p className="text-theme-body leading-relaxed">
              The same logic applies to{" "}
              <strong className="text-theme-heading font-medium">HTML to Base64</strong>. You can
              encode a whole HTML snippet as{" "}
              <code className={inlineCode}>data:text/html;base64,…</code>, which is handy for email
              templates and test fixtures, but run it through the{" "}
              <Link
                to="/html-minifier"
                className={linkClass}
              >
                HTML Minifier
              </Link>{" "}
              first so you’re not encoding whitespace.
            </p>
          </section>

          <section
            id="mistakes"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Common Base64 image mistakes
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              If your Base64 image shows up as a broken icon, it’s almost always one of these.
            </p>
            <CardGrid items={mistakes} />
          </section>

          <section
            id="related-tools"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Related free tools
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Everything below runs in your browser, is free, and never uploads your files.
            </p>
            <ul className="space-y-4 text-theme-body leading-relaxed mb-6">
              <li>
                <Link
                  to="/image-to-base64"
                  className={cn(linkClass, "font-medium")}
                >
                  Image to Base64
                </Link>{" "}
                converts PNG, JPG, WebP, SVG, and GIF into a ready-to-paste data URI.
              </li>
              <li>
                <Link
                  to="/base64-to-file"
                  className={cn(linkClass, "font-medium")}
                >
                  Base64 to File
                </Link>{" "}
                turns a Base64 string back into an image, PDF, or any other file you can download.
              </li>
              <li>
                <Link
                  to="/image-compressor"
                  className={cn(linkClass, "font-medium")}
                >
                  Image Compressor
                </Link>{" "}
                shrinks the image before you encode it, so the string is as short as possible.
              </li>
              <li>
                <Link
                  to="/image-resizer"
                  className={cn(linkClass, "font-medium")}
                >
                  Image Resizer
                </Link>{" "}
                scales icons down to the size they’ll actually be shown at, like 64×64.
              </li>
              <li>
                <Link
                  to="/image-cropper"
                  className={cn(linkClass, "font-medium")}
                >
                  Image Cropper
                </Link>{" "}
                trims empty borders that would otherwise be encoded for nothing.
              </li>
              <li>
                <Link
                  to="/image-format-converter"
                  className={cn(linkClass, "font-medium")}
                >
                  Image Format Converter
                </Link>{" "}
                switches between PNG, JPG, WebP, and AVIF when a smaller format will do.
              </li>
              <li>
                <Link
                  to="/favicon-generator"
                  className={cn(linkClass, "font-medium")}
                >
                  Favicon Generator
                </Link>{" "}
                makes proper favicon files, which beat Base64 favicons for caching.
              </li>
              <li>
                <Link
                  to="/html-minifier"
                  className={cn(linkClass, "font-medium")}
                >
                  HTML Minifier
                </Link>{" "}
                strips whitespace from markup before you encode or inline it.
              </li>
              <li>
                <Link
                  to="/json-formatter"
                  className={cn(linkClass, "font-medium")}
                >
                  JSON Formatter
                </Link>{" "}
                makes API payloads with Base64 fields readable and checks they’re valid.
              </li>
              <li>
                <Link
                  to="/hash-generator"
                  className={cn(linkClass, "font-medium")}
                >
                  Hash Generator
                </Link>{" "}
                confirms a decoded file is byte-for-byte identical to the original.
              </li>
            </ul>
            <p className="text-theme-body leading-relaxed">
              Choosing between WebP, AVIF, PNG, and JPG for the images you <em>don’t</em> inline?
              Read{" "}
              <Link
                to="/best-free-image-format-converter-2026"
                className={linkClass}
              >
                WebP vs AVIF vs JPEG
              </Link>
              , or browse all{" "}
              <Link
                to="/image-tools"
                className={linkClass}
              >
                image tools
              </Link>{" "}
              and{" "}
              <Link
                to="/data-tools"
                className={linkClass}
              >
                data tools
              </Link>
              .
            </p>
          </section>

          <section
            id="faqs"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-8">
              Frequently asked questions
            </h2>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group bg-theme-surface-muted  rounded-lg p-6 cursor-pointer transition-all"
                >
                  <summary className="font-semibold text-base flex items-center justify-between text-theme-heading cursor-pointer list-none">
                    {faq.question}
                    <IconChevronDown className="w-5 h-5 text-theme-muted group-open:rotate-180 transition-transform shrink-0 ml-3" />
                  </summary>
                  <p className="mt-4 text-theme-body leading-relaxed text-sm">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              The bottom line
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              A Base64 image is just your PNG, JPG, or SVG written out as text. It costs about a
              third more bytes (less once your server compresses it), and in return you get an image
              that fits anywhere text does: HTML, CSS, JSON, a config file, a single-file export.
            </p>
            <p className="text-theme-body leading-relaxed mb-8">
              Use it for tiny, one-off images where skipping a request actually helps. For photos,
              shared logos, and anything you want ranking in Google Images, a compressed regular
              file is still the faster, friendlier choice.
            </p>
            <div className="p-6 bg-brand-primary/10 border border-brand-primary/30 rounded-lg text-center">
              <h2 className="text-lg sm:text-xl font-bold text-theme-heading mb-3">
                Convert images to Base64 and back, privately
              </h2>
              <p className="text-theme-muted mb-5 text-sm max-w-lg mx-auto leading-relaxed">
                PNG, JPG, WebP, SVG, and GIF in, ready-to-paste data URI out. Or paste a string and
                get the file back. Nothing is uploaded.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/image-to-base64"
                  className={cn(
                    tc.btnPrimary,
                    "inline-flex items-center gap-2 font-semibold px-6 py-3",
                  )}
                >
                  Image to Base64
                </Link>
                <Link
                  to="/base64-to-file"
                  className={cn(
                    tc.btnSecondary,
                    "inline-flex items-center gap-2 font-semibold px-6 py-3",
                  )}
                >
                  Base64 to File
                </Link>
              </div>
            </div>
          </section>

          <aside className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 bg-theme-surface border border-theme-border rounded-lg">
            <div>
              <p className="font-semibold text-theme-heading mb-1">Found this guide useful?</p>
              <p className="text-sm text-theme-muted">
                Share it with someone who could use it, or copy the link for later.
              </p>
            </div>
            <ShareArticle
              title={TITLE}
              description={DESCRIPTION}
              path={PATH}
              label="Share article"
              className="shrink-0 self-start sm:self-auto"
            />
          </aside>
        </article>

        <div className="mt-20">
          <RelatedTools
            currentToolSlug="image-to-base64"
            category="Images"
            maxTools={6}
          />
        </div>
      </div>
    </div>
  );
}

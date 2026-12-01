import { createFileRoute, Link } from "@tanstack/react-router";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";

import RelatedTools from "@/components/RelatedTools";
import { getSeoMetadata } from "@/lib/seo";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

const PUBLISHED_DATE = "2026-11-27";
const MODIFIED_DATE = "2026-11-27";
const SITE = "https://snapbittools.com";
const PATH = "/how-ocr-works-in-the-browser";
const TITLE = "How OCR Works in the Browser: Frontend Text Recognition Explained (2026)";
const DESCRIPTION =
  "How OCR works in the frontend: decoding, preprocessing, text detection, and recognition in JavaScript, with WebAssembly, Web Workers, and on-device AI models. No server needed.";

const linkClass = "text-brand-primary hover:text-brand-hover hover:underline";
const codeClass =
  "block overflow-x-auto p-4 bg-theme-surface border border-theme-border rounded-lg text-xs sm:text-sm leading-relaxed font-mono text-theme-body";

const faqs = [
  {
    question: "Can OCR really run in the browser without a server?",
    answer:
      "Yes. Modern browsers can run compiled C++ and Rust code through WebAssembly, and neural networks through WebAssembly or WebGPU. An OCR engine and its model are downloaded like any other asset, then the image is read and analyzed entirely on the device. SnapBit’s Image to Text tool works this way.",
  },
  {
    question: "What is the difference between frontend OCR and server-side OCR?",
    answer:
      "Server-side OCR uploads the image to a remote machine, runs the model there, and sends text back. Frontend OCR ships the model to the browser and runs it on the user’s device. Frontend OCR keeps images private and costs nothing per request, but depends on the device’s speed and memory and needs a one-time model download.",
  },
  {
    question: "Which JavaScript library is used for OCR in the browser?",
    answer:
      "Tesseract.js, a WebAssembly port of the Tesseract engine, is the most common choice and supports over 100 languages. Newer approaches run small neural vision models with ONNX Runtime Web, TensorFlow.js, or engine-specific WebAssembly builds. SnapBit uses Mirage, an open-source vision model from Cactus Compute, on the Cactus WebAssembly engine.",
  },
  {
    question: "Why should OCR run in a Web Worker?",
    answer:
      "Recognition is heavy computation that can take a second or more. On the main thread it would freeze scrolling, clicks, and animations. A Web Worker runs it on a separate thread, so the page stays responsive and can show progress while the model works.",
  },
  {
    question: "How big is a browser OCR model?",
    answer:
      "It varies. Tesseract language data is a few megabytes per language. SnapBit’s Mirage model is about 21 MB. Either way it downloads once and is cached by the browser, so later runs start quickly and work without a connection.",
  },
  {
    question: "Is browser OCR as accurate as cloud OCR?",
    answer:
      "For clear printed text such as screenshots, documents, and receipts, on-device OCR is accurate enough for everyday use. Large cloud models still do better on handwriting, heavy distortion, and rare scripts. A sharp, well-lit, straight image matters more than where the model runs.",
  },
  {
    question: "Does the browser have a built-in OCR API?",
    answer:
      "Not a standard one. The Shape Detection API includes a TextDetector interface, but it is experimental, behind a flag in Chromium, and not available in Firefox or Safari. Production apps ship their own OCR engine instead.",
  },
  {
    question: "Can I OCR a scanned PDF in the browser?",
    answer:
      "Yes, in two steps. Convert the PDF pages to images with a browser-based PDF to JPG tool, then run each image through OCR. Use 150–300 DPI so small text has enough pixels to be read.",
  },
];

const tocItems: [string, string][] = [
  ["#what-is-ocr", "What is OCR?"],
  ["#server-vs-frontend", "Server-side OCR vs frontend OCR"],
  ["#pipeline", "The browser OCR pipeline, step by step"],
  ["#building-blocks", "The browser technologies that make it possible"],
  ["#approaches", "Ways to add OCR to a frontend app"],
  ["#snapbit-example", "A real example: how SnapBit’s Image to Text works"],
  ["#accuracy", "How to get more accurate results"],
  ["#limitations", "Limitations of OCR in the browser"],
  ["#related-tools", "Related free tools"],
  ["#faqs", "Frequently asked questions"],
];

const comparison = [
  ["Where the image goes", "Uploaded to a remote server", "Stays on the user’s device"],
  ["Privacy", "Depends on the provider’s retention policy", "Nothing to retain: no copy is sent"],
  ["Cost per image", "API fees or server compute", "Free after the model download"],
  ["Speed", "Network upload + queue + processing", "Processing only, after first load"],
  ["Works offline", "No", "Yes, once the model is cached"],
  ["Model size limit", "Practically none", "Must fit in browser memory and download"],
  ["Best for", "Handwriting, huge batches, rare scripts", "Screenshots, documents, private files"],
];

const pipeline = [
  {
    step: "1",
    title: "Load the image",
    desc: "The user drops, picks, or pastes a file. The browser gets it as a File or Blob. Nothing is uploaded: the bytes are read from disk or the clipboard into the tab’s memory.",
  },
  {
    step: "2",
    title: "Decode to pixels",
    desc: "createImageBitmap() turns the compressed JPG, PNG, or WebP into raw pixels and applies the photo’s EXIF rotation, so a phone picture is not read sideways.",
  },
  {
    step: "3",
    title: "Preprocess",
    desc: "The image is drawn onto a canvas, scaled to a size the model can handle, and flattened onto a white background. The pixel data is read back and converted to the format the model expects, such as packed RGB.",
  },
  {
    step: "4",
    title: "Detect text regions",
    desc: "The model finds where text is: lines or words, each with a bounding box. This separates text from photos, icons, and background.",
  },
  {
    step: "5",
    title: "Recognize characters",
    desc: "Each region is read into characters. Neural recognizers look at the whole line at once, which is why they handle tight kerning and unusual fonts better than old character-by-character methods.",
  },
  {
    step: "6",
    title: "Post-process and display",
    desc: "Lines are put in reading order and returned with a confidence score. The UI draws the boxes over the image, filters weak lines, and lets the user edit and copy the text.",
  },
];

const buildingBlocks = [
  {
    title: "WebAssembly (WASM)",
    desc: "Compiles C, C++, or Rust OCR engines to a binary format the browser runs at near-native speed. This is how engines like Tesseract and Cactus run inside a web page.",
  },
  {
    title: "Web Workers",
    desc: "Run the engine on a background thread so heavy recognition never freezes the interface. The page and the worker talk through postMessage.",
  },
  {
    title: "OffscreenCanvas",
    desc: "A canvas that works inside a worker. It lets the worker resize the image and read raw pixel data without touching the page’s DOM.",
  },
  {
    title: "Cache API and IndexedDB",
    desc: "Store the downloaded model so it is fetched once, not on every visit. Later runs start faster and work without a network connection.",
  },
  {
    title: "Web Crypto",
    desc: "crypto.subtle.digest() can hash the downloaded model and compare it with a known SHA-256 value, so a corrupted or tampered file is rejected before it runs.",
  },
  {
    title: "WebGPU",
    desc: "Gives JavaScript access to the graphics card for neural network math. Libraries like ONNX Runtime Web use it to speed up larger models where it is supported.",
  },
];

const approaches = [
  {
    title: "Tesseract.js",
    desc: "A WebAssembly port of the long-running open-source Tesseract engine. Mature, supports more than 100 languages, and easy to set up. It works best on clean, scanned-style documents and can struggle with low-contrast screenshots or text over photos.",
  },
  {
    title: "Neural models with ONNX Runtime Web or TensorFlow.js",
    desc: "Export a detection and recognition model (for example from the PaddleOCR family) to ONNX and run it with WASM or WebGPU. Flexible and often more accurate on varied images, but you handle preprocessing, decoding, and model hosting yourself.",
  },
  {
    title: "Compact vision models on a WASM engine",
    desc: "Small multi-task models that read text and also understand the scene. SnapBit uses Mirage, a 51M-parameter open-source model from Cactus Compute, which returns text lines with boxes and scores plus object detection from the same weights.",
  },
  {
    title: "The experimental TextDetector API",
    desc: "Part of the Shape Detection API. It would use the operating system’s own text recognition, but it sits behind a flag in Chromium and is missing in Firefox and Safari, so it is not something to rely on yet.",
  },
];

const accuracyTips = [
  {
    title: "Crop to the text",
    desc: "Cut away borders, hands, and background before running OCR. The model spends its attention on what matters, and small text gets more pixels after scaling.",
  },
  {
    title: "Keep it straight and sharp",
    desc: "Shoot documents flat and square, in good light, without motion blur. Rotated or curved lines are the most common cause of misread words.",
  },
  {
    title: "Give small text enough resolution",
    desc: "Very low resolution text cannot be recovered. When converting a scanned PDF, use 150–300 DPI rather than 72.",
  },
  {
    title: "Watch the confidence scores",
    desc: "Low-confidence lines are where mistakes hide. Raise the filter to hide noise, or check those lines by eye before copying.",
  },
  {
    title: "Use a format the browser can decode",
    desc: "JPG, PNG, and WebP work everywhere. Convert iPhone HEIC photos to JPG first if your browser cannot open them.",
  },
];

const limitations = [
  {
    title: "First-run download",
    desc: "The model has to be downloaded before the first scan. It is cached afterwards, but private browsing or full storage can force a new download each visit.",
  },
  {
    title: "Device speed and memory",
    desc: "An older phone runs the same model more slowly than a laptop. Very large images are scaled down to fit in WebAssembly memory, which can blur tiny text.",
  },
  {
    title: "Language and script coverage",
    desc: "Small on-device models cover fewer scripts than cloud services. Mirage reads Latin-script text, so Chinese, Arabic, or Cyrillic need a different model.",
  },
  {
    title: "Handwriting and stylised fonts",
    desc: "Printed text reads well. Cursive handwriting, decorative fonts, and text on curved surfaces are still hard for compact models.",
  },
  {
    title: "Layout understanding",
    desc: "OCR returns lines of text, not a rebuilt document. Tables, columns, and forms may need cleanup after copying.",
  },
];

const workerSnippet = `// main thread
const worker = new Worker(new URL("./ocr.worker.ts", import.meta.url), { type: "module" });

worker.onmessage = (event) => {
  const { lines } = event.data; // [{ text, bbox, score }]
  render(lines);
};

input.addEventListener("change", () => {
  const file = input.files?.[0];
  if (file) worker.postMessage({ image: file }); // the File stays on this device
});`;

const decodeSnippet = `// ocr.worker.ts
async function toPixels(image: Blob, maxSide = 2560) {
  const bitmap = await createImageBitmap(image, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff"; // transparent PNGs would otherwise read as black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return { data: ctx.getImageData(0, 0, width, height).data, width, height };
}`;

const cacheSnippet = `async function loadModel(url: string, sha256: string) {
  const cache = await caches.open("ocr-model-v1");
  let response = await cache.match(url);
  if (!response) {
    response = await fetch(url);
    await cache.put(url, response.clone());
  }
  const buffer = await response.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex !== sha256) throw new Error("Model failed its integrity check");
  return buffer;
}`;

export const Route = createFileRoute("/_wrap/how-ocr-works-in-the-browser")({
  head: () =>
    getSeoMetadata({
      title: TITLE,
      description: DESCRIPTION,
      keywords: [
        "how ocr works",
        "ocr in browser",
        "frontend ocr",
        "ocr javascript",
        "client side ocr",
        "ocr without server",
        "browser ocr webassembly",
        "ocr web worker",
        "tesseract.js alternative",
        "on-device ocr",
        "image to text javascript",
        "extract text from image in browser",
        "private ocr no upload",
        "snapbittools image to text",
      ],
      url: PATH,
      type: "website",
      faqs,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Blogs", path: "/blogs" },
        { name: "How OCR Works in the Browser", path: PATH },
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
        image: `${SITE}/og.webp`,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": `${SITE}${PATH}`,
        },
        keywords:
          "how ocr works, ocr in browser, frontend ocr, ocr javascript, client side ocr, webassembly ocr",
        articleSection: "Developer Guides",
        proficiencyLevel: "Beginner",
        inLanguage: "en-US",
        about: {
          "@type": "Thing",
          name: "Optical character recognition",
          description:
            "Running OCR in the web browser with WebAssembly, Web Workers, and on-device AI models",
        },
        mentions: [
          {
            "@type": "SoftwareApplication",
            name: "Tesseract.js",
            applicationCategory: "DeveloperApplication",
          },
          {
            "@type": "SoftwareApplication",
            name: "ONNX Runtime Web",
            applicationCategory: "DeveloperApplication",
          },
          {
            "@type": "SoftwareApplication",
            name: "SnapBit Image to Text (OCR)",
            applicationCategory: "UtilitiesApplication",
            url: `${SITE}/image-to-text`,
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
          className="flex gap-4 p-5 bg-theme-surface-muted border border-theme-border/40 rounded-lg hover:border-brand-primary/30 transition-all"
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

function CardList({ items }: { items: { title: string; desc: string }[] }) {
  return (
    <div className="space-y-3">
      {items.map(({ title, desc }) => (
        <div
          key={title}
          className="p-5 border border-theme-border rounded-lg bg-theme-surface"
        >
          <h3 className="font-semibold text-theme-heading text-sm mb-1.5">{title}</h3>
          <p className="text-sm text-theme-muted leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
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
              November 27, 2026
            </time>
            <span className="text-theme-body">·</span>
            <span className="text-theme-muted text-xs">10 min read</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-theme-heading leading-tight mb-6">
            How OCR Works in the Browser: Frontend Text Recognition Explained (2026)
          </h1>

          <p className="text-lg text-theme-muted leading-relaxed">
            You paste a screenshot, and a second later the text is ready to copy. No upload bar, no
            server, no account. This guide explains{" "}
            <strong className="text-theme-heading font-medium">
              how OCR works in the frontend
            </strong>
            : what happens to the image, which browser features make it possible, and how to build
            or choose a private OCR tool that runs on the user’s own device.
          </p>

          <div className="mt-6 flex items-center gap-3">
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
          </div>
        </header>

        <div className="mb-10 p-5 bg-brand-primary/10 border border-brand-primary/30 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-theme-body leading-relaxed">
            Just need the text? Drop or paste an image into the free OCR tool. It runs in your
            browser, and the image never leaves your device.
          </p>
          <Link
            to="/image-to-text"
            className={cn(
              tc.btnPrimary,
              "inline-flex items-center gap-2 font-semibold px-4 py-2.5 shrink-0",
            )}
          >
            Extract text from image
            <IconChevronRight className="w-4 h-4" />
          </Link>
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
            id="what-is-ocr"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">What is OCR?</h2>
            <p className="text-theme-body leading-relaxed mb-4">
              OCR, or optical character recognition, turns a picture of text into real text you can
              select, search, and edit. To a computer, a screenshot of an error message is just a
              grid of coloured pixels. OCR finds the shapes in that grid that are letters and works
              out which letters they are.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              Early OCR matched each character against stored templates. It worked on clean
              typewritten pages and fell apart on anything else. Modern OCR uses neural networks
              trained on millions of text images. They read whole lines at once, cope with many
              fonts, and give a confidence score for what they read.
            </p>
            <p className="text-theme-body leading-relaxed">
              Those networks used to need a server. Today a compact model fits in a download of a
              few to a few dozen megabytes and runs in an ordinary browser tab. That shift is what
              makes private, frontend OCR practical.
            </p>
          </section>

          <section
            id="server-vs-frontend"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Server-side OCR vs frontend OCR
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Most online OCR sites upload your image to their servers. Frontend OCR (also called
              client-side or in-browser OCR) sends the model to you instead. The difference matters
              most for receipts, IDs, contracts, and internal screenshots.
            </p>
            <div className="overflow-x-auto rounded-lg border border-theme-border mb-6">
              <table className="w-full text-sm min-w-[560px]">
                <thead className="bg-theme-surface">
                  <tr className="border-b border-theme-border">
                    {["", "Server-side OCR", "Frontend OCR"].map((heading) => (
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
                  {comparison.map(([label, server, frontend]) => (
                    <tr key={label}>
                      <td className="py-3 px-3 text-theme-heading font-medium text-xs">{label}</td>
                      <td className="py-3 px-3 text-theme-body text-xs">{server}</td>
                      <td className="py-3 px-3 text-theme-body text-xs">{frontend}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-theme-body leading-relaxed">
              A simple way to tell which kind of tool you are using: open your browser’s network tab
              and run a scan. A frontend OCR tool downloads its model once and then makes no request
              carrying your image.
            </p>
          </section>

          <section
            id="pipeline"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              The browser OCR pipeline, step by step
            </h2>
            <p className="text-theme-body leading-relaxed mb-8">
              Whatever library you use, OCR in the browser follows the same six stages. Here is what
              happens between dropping an image and copying its text.
            </p>
            <div className="mb-8">
              <StepList items={pipeline} />
            </div>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              Moving the work off the main thread
            </h3>
            <p className="text-theme-body leading-relaxed mb-4">
              The page hands the file to a Web Worker and waits for a message back. The main thread
              stays free to show progress and respond to clicks.
            </p>
            <pre className="mb-8">
              <code className={codeClass}>{workerSnippet}</code>
            </pre>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              Decoding and preprocessing in the worker
            </h3>
            <p className="text-theme-body leading-relaxed mb-4">
              Inside the worker, the image is decoded, scaled to fit the model’s memory budget, and
              read back as raw pixels. Filling the canvas with white first matters more than it
              looks: transparent pixels otherwise read as black, which hides dark text on
              transparent PNGs.
            </p>
            <pre className="mb-6">
              <code className={codeClass}>{decodeSnippet}</code>
            </pre>
            <p className="text-theme-body leading-relaxed">
              <code className="text-sm">getImageData()</code> returns RGBA, four bytes per pixel.
              Many models want RGB, so the alpha byte is dropped before the pixels are copied into
              WebAssembly memory and the model is called.
            </p>
          </section>

          <section
            id="building-blocks"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              The browser technologies that make it possible
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              No single API does OCR. A handful of standard web features, used together, turn a
              browser tab into a capable recognition engine.
            </p>
            <div className="mb-8">
              <CardGrid items={buildingBlocks} />
            </div>
            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              Caching and verifying the model
            </h3>
            <p className="text-theme-body leading-relaxed mb-4">
              The model is the biggest download, so fetch it once, keep it in the Cache API, and
              check its hash before use.
            </p>
            <pre className="mb-4">
              <code className={codeClass}>{cacheSnippet}</code>
            </pre>
            <p className="text-theme-body leading-relaxed">
              Pin the model URL to a fixed version so the hash always matches, and fall back to a
              plain download when storage is blocked, as it can be in private browsing.
            </p>
          </section>

          <section
            id="approaches"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Ways to add OCR to a frontend app
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              There are four realistic routes in 2026. The right one depends on which languages you
              need, what your images look like, and how much of the pipeline you want to own.
            </p>
            <CardList items={approaches} />
          </section>

          <section
            id="snapbit-example"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              A real example: how SnapBit’s Image to Text works
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              The{" "}
              <Link
                to="/image-to-text"
                className={linkClass}
              >
                SnapBit Image to Text (OCR) tool
              </Link>{" "}
              follows exactly the pipeline above. Here is what it does, in order:
            </p>
            <ul className="space-y-2.5 text-theme-body leading-relaxed list-disc pl-5 mb-6">
              <li>
                A dedicated Web Worker starts the{" "}
                <strong className="text-theme-heading font-medium">
                  Cactus WebAssembly engine
                </strong>
                , served from the same site.
              </li>
              <li>
                It downloads the <strong className="text-theme-heading font-medium">Mirage</strong>{" "}
                model (about 21 MB) from Hugging Face at a pinned version, checks its SHA-256 hash,
                and stores it in the Cache API for next time.
              </li>
              <li>
                Your image is decoded with EXIF rotation applied, scaled so its longest side is at
                most 2560 pixels, placed on white, and converted to RGB.
              </li>
              <li>
                Mirage returns each text line with a bounding box and confidence score. The page
                draws the boxes over your image and gives you editable text in reading order.
              </li>
              <li>
                Requests run one at a time in the worker. If the engine runs out of memory, it is
                restarted fresh for the next image.
              </li>
            </ul>
            <p className="text-theme-body leading-relaxed mb-6">
              The same model also describes scenes and detects objects, so the tool can draft alt
              text or sort images by type without a second download. The only network request is the
              model itself. Your image is never sent anywhere.
            </p>
            <Link
              to="/image-to-text"
              className={cn(
                tc.btnPrimary,
                "inline-flex items-center gap-2 font-semibold px-6 py-3 group",
              )}
            >
              Try Image to Text
              <IconChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </section>

          <section
            id="accuracy"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              How to get more accurate results
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Most OCR errors come from the input, not the model. A few minutes of preparation fixes
              most of them.
            </p>
            <div className="mb-6">
              <CardGrid items={accuracyTips} />
            </div>
            <p className="text-theme-body leading-relaxed">
              Use the{" "}
              <Link
                to="/image-cropper"
                className={linkClass}
              >
                Image Cropper
              </Link>{" "}
              to trim and straighten, and{" "}
              <Link
                to="/heic-to-jpg"
                className={linkClass}
              >
                HEIC to JPG
              </Link>{" "}
              for iPhone photos. Both run in the browser too, so the whole workflow stays on your
              device.
            </p>
          </section>

          <section
            id="limitations"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Limitations of OCR in the browser
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Running on the user’s device is the point, but it comes with honest trade-offs.
            </p>
            <CardList items={limitations} />
          </section>

          <section
            id="related-tools"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Related free tools
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              OCR is often one step in a bigger job. These tools work the same way: in the browser,
              free, with no upload.
            </p>
            <ul className="space-y-4 text-theme-body leading-relaxed mb-6">
              <li>
                <Link
                  to="/image-to-text"
                  className={cn(linkClass, "font-medium")}
                >
                  Image to Text (OCR)
                </Link>{" "}
                extracts text from photos, scans, and screenshots, with boxes and confidence scores
                for every line.
              </li>
              <li>
                <Link
                  to="/pdf-to-jpg"
                  className={cn(linkClass, "font-medium")}
                >
                  PDF to JPG
                </Link>{" "}
                turns scanned PDF pages into images you can run through OCR. Pick 150–300 DPI for
                small print.
              </li>
              <li>
                <Link
                  to="/image-cropper"
                  className={cn(linkClass, "font-medium")}
                >
                  Image Cropper
                </Link>{" "}
                crops and rotates an image to just the text before you extract it.
              </li>
              <li>
                <Link
                  to="/heic-to-jpg"
                  className={cn(linkClass, "font-medium")}
                >
                  HEIC to JPG
                </Link>{" "}
                converts iPhone photos into a format every browser can decode.
              </li>
              <li>
                <Link
                  to="/image-format-converter"
                  className={cn(linkClass, "font-medium")}
                >
                  Image Format Converter
                </Link>{" "}
                switches between JPG, PNG, and WebP when a file will not open.
              </li>
              <li>
                <Link
                  to="/word-counter"
                  className={cn(linkClass, "font-medium")}
                >
                  Word Counter
                </Link>{" "}
                counts words and characters in the text you just extracted.
              </li>
            </ul>
            <p className="text-theme-body leading-relaxed">
              Curious how other on-device AI works? Read{" "}
              <Link
                to="/remove-background-from-images-without-uploading"
                className={linkClass}
              >
                How to Remove Background from Images Without Uploading
              </Link>
              , or see{" "}
              <Link
                to="/pdf-to-jpg-without-upload"
                className={linkClass}
              >
                PDF to JPG Without Upload
              </Link>{" "}
              for the first half of a private scanned-PDF workflow.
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
                  className="group bg-theme-surface-muted border border-theme-border rounded-lg p-6 cursor-pointer hover:border-brand-primary/50 transition-all"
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
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">Conclusion</h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Frontend OCR is a pipeline of ordinary web features: decode the image, preprocess it
              on a canvas, run a compact model through WebAssembly in a Web Worker, and show the
              text with its boxes and scores. Cache the model once and every later scan is fast,
              free, and offline.
            </p>
            <p className="text-theme-body leading-relaxed mb-8">
              For users, that means OCR without handing a receipt, contract, or screenshot to
              someone else’s server. For developers, it means no API bill and no image storage to
              secure.
            </p>
            <div className="p-6 bg-brand-primary/10 border border-brand-primary/30 rounded-lg text-center">
              <h2 className="text-lg sm:text-xl font-bold text-theme-heading mb-3">
                Extract text from images, privately
              </h2>
              <p className="text-theme-muted mb-5 text-sm max-w-lg mx-auto leading-relaxed">
                Drop or paste a screenshot, photo, or scan and copy the text in seconds, all inside
                your browser.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/image-to-text"
                  className={cn(
                    tc.btnPrimary,
                    "inline-flex items-center gap-2 font-semibold px-6 py-3",
                  )}
                >
                  Try Image to Text
                </Link>
                <Link
                  to="/image-tools"
                  className={cn(
                    tc.btnSecondary,
                    "inline-flex items-center gap-2 font-semibold px-6 py-3",
                  )}
                >
                  All image tools
                </Link>
              </div>
            </div>
          </section>
        </article>

        <div className="mt-20">
          <RelatedTools
            currentToolSlug="image-to-text"
            category="Images"
            maxTools={6}
          />
        </div>
      </div>
    </div>
  );
}

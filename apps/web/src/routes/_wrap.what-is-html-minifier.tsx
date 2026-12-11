import { createFileRoute, Link } from "@tanstack/react-router";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";

import RelatedTools from "@/components/RelatedTools";
import ShareArticle from "@/components/ShareArticle";
import { blogOgImage, getSeoMetadata } from "@/lib/seo";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

const PUBLISHED_DATE = "2026-12-11";
const MODIFIED_DATE = "2026-12-11";
const SITE = "https://snapbittools.com";
const PATH = "/what-is-html-minifier";
const TITLE = "What Is an HTML Minifier? How It Works, Benefits, and When to Use One (2026)";
const DESCRIPTION =
  "What an HTML minifier does, what it removes, and when to use one. Online minifier vs html-minifier-terser on npm, HTML email tips, and how to un-minify HTML.";

const linkClass = "text-brand-primary hover:text-brand-hover hover:underline";
const codeClass =
  "block overflow-x-auto p-4 bg-theme-surface border border-theme-border rounded-lg text-xs sm:text-sm leading-relaxed font-mono text-theme-body";
const inlineCode = "text-sm px-1 py-0.5 rounded bg-theme-surface border border-theme-border";
const strong = "text-theme-heading font-medium";

const faqs = [
  {
    question: "What is an HTML minifier?",
    answer:
      "An HTML minifier is a tool that removes characters a browser doesn't need, such as comments, line breaks, and extra spaces between tags. The page looks and works the same, but the file is smaller.",
  },
  {
    question: "Can HTML be minified safely?",
    answer:
      "Yes, in most cases. A good minifier keeps your text, attributes, and the content of script, style, pre, and textarea blocks unchanged. The one thing to watch is whitespace between inline elements, which can be removed. Check the result before you publish it.",
  },
  {
    question: "Is there a free HTML minifier online?",
    answer:
      "Yes. SnapBit's HTML Minifier is free, needs no account, and runs in your browser, so your code is never uploaded. Paste HTML, press Minify, and copy or download the result.",
  },
  {
    question: "Does an HTML minifier work for HTML emails?",
    answer:
      "Yes. Minifying helps keep email HTML under Gmail's clipping limit of about 102 KB. SnapBit's minifier keeps Outlook conditional comments such as <!--[if mso]> … <![endif]--> when it removes other comments. Always send a test email before a real campaign.",
  },
  {
    question: "What's the difference between an online minifier and html-minifier-terser?",
    answer:
      "An online HTML minifier is for quick, one-off jobs with nothing to install. html-minifier-terser is an npm package you run from the command line or inside a build tool like webpack, Vite, or gulp, so every build is minified automatically. It can also minify inline CSS and JavaScript.",
  },
  {
    question: "Can I un-minify HTML?",
    answer:
      "Yes. A de-minify (or un-minify) tool adds line breaks and indentation back so the code is readable again. SnapBit's HTML Minifier has a De-minify button for this. Comments that were removed can't be brought back.",
  },
  {
    question: "Does minifying HTML help SEO?",
    answer:
      "Indirectly. Search engines read minified HTML the same way as formatted HTML. Smaller pages can load a little faster, and page speed is part of the user experience Google measures, but minifying alone won't move your rankings much.",
  },
];

const tocItems: [string, string][] = [
  ["#what-is", "What is an HTML minifier?"],
  ["#benefits", "Why minify HTML? The benefits"],
  ["#use-cases", "Common use cases"],
  ["#online-vs-npm", "Online HTML minifier vs npm packages"],
  ["#how-to", "How to minify HTML online, step by step"],
  ["#limitations", "Limitations to know"],
  ["#faqs", "FAQs"],
];

const removes = [
  ["HTML comments", "<!-- Main navigation -->", "Removed (Outlook conditional comments are kept)"],
  ["Indentation and line breaks", "Spaces and tabs at the start of lines", "Removed"],
  ["Space between tags", "</li>  <li>", "Removed"],
  ["Repeated spaces in text", "Hello     world", "Shortened to one space"],
  ["Your text and attributes", 'class="hero", headings, links', "Kept"],
  ["<script>, <style>, <pre>, <textarea>", "Code and preformatted text", "Kept exactly as written"],
];

const benefits = [
  {
    title: "Smaller files",
    desc: "Comments and indentation often make up a big share of hand-written HTML. In our example below, removing them cut the file by 34%.",
  },
  {
    title: "Faster page loads",
    desc: "Fewer bytes to download and parse. The gain is biggest on slow mobile connections and on pages that are mostly markup.",
  },
  {
    title: "HTML emails that don't get clipped",
    desc: "Gmail cuts off messages larger than about 102 KB and hides the rest behind a “View entire message” link. Minifying is often enough to get under the limit.",
  },
  {
    title: "Cleaner production code",
    desc: "Comments like “TODO: fix this” or notes about internal systems don't need to ship to every visitor. Minifying strips them out.",
  },
  {
    title: "No visible change",
    desc: "Browsers ignore the whitespace and comments a minifier removes, so the page looks and works the same.",
  },
];

const useCases = [
  {
    title: "Landing pages and marketing sites",
    desc: "Hand-built pages, often made outside a build pipeline, are a quick win. Minify before you upload them to your host.",
  },
  {
    title: "HTML email templates",
    desc: "Email designers minify templates to stay under Gmail's clipping limit and to keep the message size down for every subscriber.",
  },
  {
    title: "Single-file HTML projects",
    desc: "Reports, prototypes, and small widgets that live in one .html file don't need a whole toolchain. A browser tool does the job.",
  },
  {
    title: "Debugging minified code",
    desc: "When you need to read a production page or a generated template, an HTML un-minifier (de-minify) turns one long line back into indented, readable markup.",
  },
  {
    title: "Quick one-off jobs",
    desc: "Shrinking a snippet for a CMS embed, or checking how much a page would shrink before you add a build step.",
  },
];

const comparison = [
  ["Setup", "None: open the page and paste", "Install with npm, add config"],
  ["Best for", "One file or snippet, quick checks", "Every build, many files"],
  ["Runs", "In your browser", "Command line, webpack, Vite, gulp"],
  ["Minifies inline CSS and JS", "No (kept as-is)", "Yes, with the minifyCSS and minifyJS options"],
  ["Your code leaves your machine", "No, it stays in the browser tab", "No, it runs locally"],
  ["Cost", "Free", "Free and open source"],
];

const steps = [
  {
    step: "1",
    title: "Paste your HTML",
    desc: "Open the HTML Minifier and paste your markup into the Input HTML box. To minify an HTML file, open it in any text editor and copy its contents.",
  },
  {
    step: "2",
    title: "Choose your options",
    desc: "Remove comments and Collapse whitespace are both on by default. Turn off Collapse whitespace if your page relies on spaces between inline elements.",
  },
  {
    step: "3",
    title: "Press Minify",
    desc: "The minified HTML appears in the output box, with the original size, the new size, and the percentage saved.",
  },
  {
    step: "4",
    title: "Copy or download",
    desc: "Copy the result to your clipboard, or download it as an .html file.",
  },
];

const beforeSnippet = `<!-- Main navigation -->
<nav class="site-nav">
    <ul>
        <li><a href="/">Home</a></li>
        <li><a href="/pricing">Pricing</a></li>
        <li><a href="/contact">Contact</a></li>
    </ul>
</nav>

<!-- Hero section -->
<section class="hero">
    <h1>
        Build faster pages
    </h1>
    <p>
        Less code, quicker loads.
    </p>
</section>`;

const afterSnippet = `<nav class="site-nav"><ul><li><a href="/">Home</a></li><li><a href="/pricing">Pricing</a></li><li><a href="/contact">Contact</a></li></ul></nav><section class="hero"><h1> Build faster pages </h1><p> Less code, quicker loads. </p></section>`;

const npmSnippet = `# install the maintained fork
npm install --save-dev html-minifier-terser

# minify one file from the command line
npx html-minifier-terser --collapse-whitespace --remove-comments \\
  --minify-css true --minify-js true \\
  -o index.min.html index.html`;

const inlineSnippet = `<!-- Before -->
<b>Fast</b> <i>and private</i>

<!-- After collapsing whitespace: the space between the words is gone -->
<b>Fast</b><i>and private</i>`;

export const Route = createFileRoute("/_wrap/what-is-html-minifier")({
  head: () =>
    getSeoMetadata({
      title: TITLE,
      description: DESCRIPTION,
      keywords: [
        "html minifier",
        "what is html minifier",
        "html minifier online",
        "html minifier free",
        "best html minifier",
        "html css minifier",
        "html email minifier",
        "html minifier npm",
        "html minifier terser",
        "html un minifier",
        "de-minify html",
        "html minifier browser",
        "minify html",
        "can html be minified",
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
        { name: "What Is an HTML Minifier?", path: PATH },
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
          "html minifier, html minifier online, html minifier free, html email minifier, html minifier npm, html minifier terser, html un minifier",
        articleSection: "Developer Guides",
        proficiencyLevel: "Beginner",
        inLanguage: "en-US",
        about: {
          "@type": "Thing",
          name: "HTML minification",
          description: "Removing comments and whitespace from HTML to make files smaller",
        },
        mentions: [
          {
            "@type": "SoftwareApplication",
            name: "SnapBit HTML Minifier",
            applicationCategory: "DeveloperApplication",
            url: `${SITE}/html-minifier`,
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
              December 11, 2026
            </time>
            <span className="text-theme-body">·</span>
            <span className="text-theme-muted text-xs">8 min read</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-theme-heading leading-tight mb-6">
            What Is an HTML Minifier? How It Works, Benefits, and When to Use One
          </h1>

          <p className="text-lg text-theme-muted leading-relaxed mb-4">
            Every space, line break, and comment in your HTML is a byte that someone has to
            download. On one page that's not much. Across thousands of visits, slow mobile networks,
            or an email list, it adds up.
          </p>
          <p className="text-lg text-theme-muted leading-relaxed mb-4">
            Large HTML files take longer to load and use more bandwidth. In email it's worse: Gmail
            clips messages larger than about 102 KB, so readers may never see your footer or
            unsubscribe link.
          </p>
          <p className="text-lg text-theme-muted leading-relaxed">
            An <strong className={strong}>HTML minifier</strong> fixes this. It removes the parts of
            your code that only humans need, so the file gets smaller and the page stays exactly the
            same. This guide explains how it works, when to use one, and how to pick between an
            online tool and an npm package.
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

        <div className="mb-10 p-5 bg-brand-primary/10  rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-theme-body leading-relaxed">
            Just want to minify some HTML? Paste it into the free HTML minifier. It runs in your
            browser, so nothing is uploaded.
          </p>
          <Link
            to="/html-minifier"
            className={cn(
              tc.btnPrimary,
              "inline-flex items-center gap-2 font-semibold px-4 py-2.5 shrink-0",
            )}
          >
            Open HTML Minifier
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
            id="what-is"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              What is an HTML minifier?
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              An HTML minifier is a tool that makes HTML files smaller by removing characters the
              browser doesn't need.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              When people write HTML, they add indentation, blank lines, and comments to keep it
              readable. That's good practice. But a browser doesn't care how your code looks. It
              reads the tags and the content, and skips the rest. A minifier strips out that “rest”
              before the file goes to visitors.
            </p>
            <p className="text-theme-body leading-relaxed mb-6">
              Here's what a typical minifier removes and what it leaves alone:
            </p>
            <Table
              headings={["Part of your HTML", "Example", "What happens"]}
              rows={removes}
              mono={1}
            />
            <p className="text-theme-body leading-relaxed mb-4">
              Here's a real example. This snippet is <strong className={strong}>362 bytes</strong>:
            </p>
            <Code>{beforeSnippet}</Code>
            <p className="text-theme-body leading-relaxed mb-4">
              After running it through SnapBit's HTML Minifier, it's{" "}
              <strong className={strong}>239 bytes</strong>, about 34% smaller:
            </p>
            <Code>{afterSnippet}</Code>
            <p className="text-theme-body leading-relaxed">
              Both versions look identical in a browser. The minified one is just harder for a
              person to read, which is why you keep the original for editing and ship the minified
              copy.
            </p>
          </section>

          <section
            id="benefits"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Why minify HTML? The benefits
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Minifying takes seconds and has almost no downside. Here's what you get:
            </p>
            <CardGrid items={benefits} />
            <p className="text-theme-body leading-relaxed mt-6">
              A fair note: if your server already compresses pages with gzip or Brotli, the saving
              on the wire is smaller than the raw numbers suggest, because compression is good at
              shrinking repeated whitespace. Minifying still helps, and it adds up with compression
              rather than replacing it. For email, there's no server compression to rely on, so
              every byte counts.
            </p>
          </section>

          <section
            id="use-cases"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Common use cases
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              You don't need a big website to benefit. These are the places people use an HTML
              minifier most:
            </p>
            <CardGrid items={useCases} />
            <p className="text-theme-body leading-relaxed mt-6">
              The <strong className={strong}>HTML email minifier</strong> case deserves a closer
              look. Email templates are often built with nested tables and inline styles, so they
              get large quickly. Many also contain Outlook conditional comments like{" "}
              <code className={inlineCode}>&lt;!--[if mso]&gt;</code>, which Outlook needs to render
              the email correctly. A careless minifier deletes them along with normal comments.
              SnapBit's minifier keeps them.
            </p>
          </section>

          <section
            id="online-vs-npm"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Online HTML minifier vs npm packages (html-minifier-terser)
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              There are two main ways to minify HTML: paste it into an{" "}
              <strong className={strong}>HTML minifier online</strong>, or add a package to your
              build. Which one is the <strong className={strong}>best HTML minifier</strong> depends
              on the job.
            </p>
            <Table
              headings={["", "Online minifier (browser)", "html-minifier-terser (npm)"]}
              rows={comparison}
            />

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              When to use a free online HTML minifier
            </h3>
            <p className="text-theme-body leading-relaxed mb-6">
              Use a <strong className={strong}>free HTML minifier</strong> in the browser when you
              have one file or a snippet and want the result now. There's nothing to install and
              nothing to configure. It's ideal for email templates, landing pages, and anyone who
              doesn't work with Node.js. A browser-based tool also keeps your code private: an{" "}
              <strong className={strong}>HTML minifier that runs in the browser</strong> processes
              everything on your device instead of sending it to a server.
            </p>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              When to use html-minifier-terser from npm
            </h3>
            <p className="text-theme-body leading-relaxed mb-4">
              If you build a site with webpack, Vite, gulp, or a static site generator, minifying
              should happen automatically on every build. That's what{" "}
              <strong className={strong}>html-minifier-terser</strong> is for. It's the most popular{" "}
              <strong className={strong}>HTML minifier on npm</strong>, and with its CSS and JS
              options it works as a full{" "}
              <strong className={strong}>HTML, CSS, and JS minifier</strong>:
            </p>
            <Code>{npmSnippet}</Code>
            <p className="text-theme-body leading-relaxed">
              You may also see the older <code className={inlineCode}>html-minifier</code> package
              in tutorials. It's no longer maintained, and html-minifier-terser started as its
              maintained fork. For new projects, use the terser version.
            </p>
          </section>

          <section
            id="how-to"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              How to minify HTML online, step by step
            </h2>
            <p className="text-theme-body leading-relaxed mb-6">
              Here's how to do it with SnapBit's free{" "}
              <Link
                to="/html-minifier"
                className={linkClass}
              >
                HTML Minifier
              </Link>
              . It's free, there's no sign-up, and your HTML never leaves your browser.
            </p>
            <StepList items={steps} />
            <p className="text-theme-body leading-relaxed mt-6 mb-4">
              <strong className={strong}>Need to go the other way?</strong> Paste minified HTML and
              press <strong className={strong}>De-minify</strong>. The tool works as an{" "}
              <strong className={strong}>HTML un-minifier</strong>: it puts each tag on its own line
              and indents nested elements, so you can read and debug code from a live site or a
              template engine.
            </p>
            <p className="text-theme-body leading-relaxed">
              Because everything runs locally, it's safe to use with client work, unreleased pages,
              or templates that contain internal links.
            </p>
          </section>

          <section
            id="limitations"
            className="scroll-mt-24"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Limitations to know
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              Minifying is safe for most pages, but keep these points in mind.
            </p>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              It doesn't minify inline CSS or JavaScript
            </h3>
            <p className="text-theme-body leading-relaxed mb-6">
              SnapBit's minifier leaves everything inside{" "}
              <code className={inlineCode}>&lt;style&gt;</code> and{" "}
              <code className={inlineCode}>&lt;script&gt;</code> tags exactly as it is. That's
              deliberate: rewriting code is where minifiers most often break things. If you need an{" "}
              <strong className={strong}>HTML and CSS minifier</strong> in one step, use
              html-minifier-terser with its CSS and JS options.
            </p>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              Whitespace between inline elements can disappear
            </h3>
            <p className="text-theme-body leading-relaxed mb-4">
              Collapsing whitespace removes the space between two tags. For blocks like{" "}
              <code className={inlineCode}>&lt;li&gt;</code> or{" "}
              <code className={inlineCode}>&lt;div&gt;</code> that's harmless. Between inline
              elements, that space can be part of the text:
            </p>
            <Code>{inlineSnippet}</Code>
            <p className="text-theme-body leading-relaxed mb-6">
              If you spot words running together, turn off{" "}
              <strong className={strong}>Collapse whitespace</strong> and minify again, or move the
              space inside one of the tags.
            </p>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">
              Always test the result
            </h3>
            <p className="text-theme-body leading-relaxed">
              Open the minified page in a browser before you publish it. For email, send a test to
              Gmail and Outlook first. Keep your original, readable file as the source you edit, and
              minify a copy each time.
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
              An HTML minifier removes comments, line breaks, and extra spaces, so your files are
              smaller and your pages load faster, with no change in how they look. It's especially
              useful for HTML email, where staying under Gmail's limit keeps your whole message
              visible.
            </p>
            <p className="text-theme-body leading-relaxed mb-8">
              For builds, use html-minifier-terser from npm. For everything else, a browser-based
              tool is the fastest option: paste, minify, copy.
            </p>
            <div className="p-6 bg-brand-primary/10  rounded-lg text-center">
              <h2 className="text-lg sm:text-xl font-bold text-theme-heading mb-3">
                Minify HTML for free, right in your browser
              </h2>
              <p className="text-theme-muted mb-5 text-sm max-w-lg mx-auto leading-relaxed">
                Remove comments and whitespace, or un-minify HTML back to readable code. No sign-up,
                and nothing is uploaded.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/html-minifier"
                  className={cn(
                    tc.btnPrimary,
                    "inline-flex items-center gap-2 font-semibold px-6 py-3",
                  )}
                >
                  Try the HTML Minifier
                </Link>
                <Link
                  to="/data-tools"
                  className={cn(
                    tc.btnSecondary,
                    "inline-flex items-center gap-2 font-semibold px-6 py-3",
                  )}
                >
                  More data tools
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
            currentToolSlug="html-minifier"
            category="Data"
            maxTools={6}
          />
        </div>
      </div>
    </div>
  );
}

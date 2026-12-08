import type { ReactNode } from "react";

import { IconArrowRight, IconBolt, IconBrandGithub, IconCheck, IconChevronRight, IconLock } from "@tabler/icons-react";
import { Link, createFileRoute, createLink } from "@tanstack/react-router";

import { tools } from "@/data/tools";

import PageShell from "@/components/PageShell";
import { HeroCategoryIcon } from "@/components/HeroCategoryIcon";
import { MorphingToolIcon } from "@/components/MorphingToolIcon";
import { ProcessedCount } from "@/components/ProcessedCount";
import { HeroBento } from "@/components/HeroBento";
import { getSeoMetadata } from "@/lib/seo";
import { toSnapshot } from "@/lib/processedCount";
import { getProcessedCount } from "@/server/processedCount";
import React from "react";
import Button from "@/components/ui/button";
import { HeroBackdrop } from "@/components/HeroBackdrop";

const jsonToCsvTool = tools.find((tool) => tool.slug === "json-to-csv");
const featuredTools = [...(jsonToCsvTool ? [jsonToCsvTool] : []), ...tools.filter((tool) => tool.slug !== "json-to-csv")].slice(0, 6);

/** Created once at module level so the link component keeps a stable identity across renders. */
const ButtonLink = createLink(Button);

/** Entrance delay for a hero element (see .hero-in in styles.css). */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export const Route = createFileRoute("/")({
  loader: async () => {
    try {
      return { processedCount: await getProcessedCount() };
    } catch {
      return { processedCount: toSnapshot({ total: 0, samples: [] }, Date.now()) };
    }
  },
  headers: () => ({
    "cache-control": "private, no-cache",
  }),
  head: () =>
    getSeoMetadata({
      title: "Free Private Image, PDF & Data Tools | SnapBit Tools",
      description:
        "Convert, compress, and edit images, PDFs, and data files entirely in your browser. No uploads, no accounts. Fast, free, and private tools for developers and creators.",
      keywords: [
        "free online tools",
        "image to base64 converter",
        "image compressor online",
        "image format converter",
        "json formatter validator",
        "csv to xlsx converter",
        "image to pdf converter",
        "json to csv converter",
        "pdf to image converter",
        "privacy-first tools",
        "client-side processing",
        "offline image tools",
        "free developer tools",
        "browser-based utilities",
        "no upload file converter",
        "secure online tools",
      ],
      url: "/",
    }),
  component: App,
});

function App() {
  const { processedCount } = Route.useLoaderData();
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <PageShell withDotGrid={false} className="bg-theme-page">
      <div className="theme-dot-grid pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      {/* ════════════════════════════════
          HERO
      ════════════════════════════════ */}
      <section className="relative z-10 pt-28 sm:pt-0 pb-0 px-4 flex flex-col items-center text-center bg-theme-page">
        <HeroBackdrop />

        <div className="relative max-w-4xl sm:h-screen mx-auto space-y-6 flex flex-col items-center sm:justify-center">
          {/* Open-source pill (decoration: fades in place) */}
          <a
            href="https://github.com/SiddharthaMishra-dev/js-dev-tools"
            target="_blank"
            rel="noopener noreferrer"
            style={d(0)}
            className="hero-fade hero-pill inline-flex items-center gap-2 border border-theme-border bg-theme-surface/80 backdrop-blur hover:bg-theme-surface shadow-sm rounded-full px-4 py-1.5 text-xs font-semibold text-theme-body no-underline"
          >
            <IconBrandGithub className="h-3.5 w-3.5 text-theme-muted" />
            100% Open Source · Star on GitHub
            <IconArrowRight className="hero-pill-arrow h-3 w-3 text-brand-primary" />
          </a>

          {/* Headline: static H1 for crawlers/AT; the visual copy below is decorative */}
          <h1 className="sr-only">Image, PDF &amp; data tools that stay on your device.</h1>
          <div
            aria-hidden="true"
            className="text-[2.6rem] sm:text-6xl lg:text-7xl font-bold text-theme-heading leading-[1.08] tracking-tighter text-balance"
          >
            <span className="hero-in-lead block" style={d(80)}>
              Image
              <HeroCategoryIcon category="Images" tick={tick} colorOffset={0} />
              PDF
              <HeroCategoryIcon category="PDF" tick={tick} colorOffset={3} delay={0.15} />
            </span>
            <span className="hero-in-lead block" style={d(190)}>
              &amp; data
              <HeroCategoryIcon category="Data" tick={tick} colorOffset={5} delay={0.3} />
              tools that
            </span>
            <span className="hero-in-lead block" style={d(280)}>
              stay on your{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span className="bg-linear-to-r from-brand-primary via-indigo-500 to-sky-500 bg-clip-text text-transparent pb-[0.08em]">
                  device.
                </span>
                <svg
                  className="hero-underline absolute -bottom-[0.14em] left-0 h-[0.22em] w-full overflow-visible text-brand-primary/70"
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 8.5C40 3.5 90 2.5 197 6.5"
                    pathLength={1}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </span>
            </span>
          </div>

          {/* Subheadline */}
          <p className="hero-in text-base md:text-lg text-theme-muted max-w-2xl leading-relaxed" style={d(360)}>
            Professional browser tools for developers and designers. Convert, compress, format, and transform files — entirely on your
            device. No uploads. No accounts. Always free.
          </p>

          {/* CTA row */}
          <div className="hero-in flex flex-col sm:flex-row items-center gap-3" style={d(430)}>
            <Link
              to="/tools"
              preload="intent"
              className="hero-cta hero-cta-primary inline-flex items-center gap-2 px-6 py-3 bg-linear-to-b from-brand-primary to-blue-500 hover:from-brand-hover hover:to-brand-primary shadow-lg shadow-brand-primary/25 ring-1 ring-inset ring-white/15 text-white rounded-xl text-sm font-semibold"
            >
              Browse all tools
              <IconChevronRight className="hero-cta-arrow h-4 w-4" />
            </Link>
          </div>

          <div className="hero-in" style={d(490)}>
            <ProcessedCount initial={processedCount} />
          </div>

          {/* Trust badges (decoration) */}
          <div
            className="hero-fade hidden sm:flex flex-wrap justify-center gap-x-6 gap-y-1.5 text-xs text-theme-muted font-medium pt-1"
            style={d(560)}
          >
            {["100% Browser-Based", "No File Uploads", "Complete Privacy", "Free Forever"].map((badge) => (
              <span key={badge} className="hero-badge flex items-center gap-1.5">
                <IconCheck className="h-3.5 w-3.5 text-green-500 shrink-0" />
                {badge}
              </span>
            ))}
          </div>
        </div>

        {/* ── Tool bento ── */}
        <div className="relative mt-14 mb-8 w-full max-w-5xl mx-auto">
          <h2 className="sr-only">What you can do with SnapBit Tools</h2>
          <HeroBento />
        </div>
      </section>

      {/* ════════════════════════════════
          MAIN CONTENT  (light)
      ════════════════════════════════ */}
      <main className="flex-1 px-4 pb-16 relative z-10 bg-theme-page" id="tools">
        {/* Featured tools */}
        <section className="max-w-7xl mx-auto pt-16 pb-16 fadeElement" id="tools">
          <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
            <div>
              <h2 className="text-2xl font-bold text-theme-heading">Most Used Tools</h2>
              <p className="text-sm text-theme-muted mt-1">Click any tool to open it instantly — no signup needed.</p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 text-sm text-brand-primary font-semibold hover:text-brand-hover no-underline"
            >
              See all tools
              <IconChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.slug}
                  to={tool.href}
                  className="group relative flex items-start gap-4 p-5 rounded-xl border border-theme-border bg-theme-card hover:border-brand-primary/40 hover:shadow-md hover:shadow-blue-50 transition-all duration-200 no-underline"
                >
                  <div className="w-11 h-11 rounded-lg bg-linear-to-b from-brand-primary to-brand-hover  ring-2 ring-brand-primary/80 shadow-lg flex items-center justify-center shrink-0 group-hover:bg-brand-hover transition-colors">
                    <Icon className="text-white" size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-theme-heading group-hover:text-brand-primary transition-colors truncate">
                        {tool.name}
                      </h3>
                      {tool.isNew && (
                        <span className="shrink-0 text-[10px] font-bold bg-brand-primary text-white px-1.5 py-0.5 rounded-full">NEW</span>
                      )}
                    </div>
                    <p className="text-xs text-theme-muted mt-0.5 leading-relaxed line-clamp-2">{tool.description}</p>
                    <span className="mt-2 inline-flex items-center text-xs text-brand-primary font-medium gap-0.5">
                      Try it
                      <IconChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Why SnapBit */}
        <section className="max-w-7xl mx-auto py-16 border-t border-gray-100 fadeElement">
          <h2 className="text-2xl font-bold text-theme-heading mb-10 text-center">
            Why <span className="text-brand-primary">SnapBit</span> Tools?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <LightFeatureCard
              icon={<IconLock className="text-white w-5 h-5" />}
              title="Complete Privacy"
              description="Your files never leave your device. Everything runs 100% in the browser — no servers, no tracking."
            />
            <LightFeatureCard
              icon={<IconBolt className="text-white w-5 h-5" />}
              title="Instant Performance"
              description="No upload queues or server wait times. Processing starts the moment you drop a file."
            />
            <LightFeatureCard
              icon={<IconBrandGithub className="text-white w-5 h-5" />}
              title="Free & Open Source"
              description="Every tool is free forever. The entire codebase is open source on GitHub."
            />
          </div>
        </section>

        {/* Who uses it */}
        <section className="max-w-7xl mx-auto py-16 border-t border-gray-100 fadeElement">
          <h2 className="text-2xl font-bold text-theme-heading mb-10 text-center">Built for Everyone</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: "Web Developers",
                description:
                  "Convert images to Base64 for embedded assets, format JSON API responses, convert between data formats, and validate code—all without leaving your browser.",
              },
              {
                title: "Content Creators",
                description:
                  "Compress images for web publishing, crop photos for social media, convert between formats for different platforms, and process batch conversions.",
              },
              {
                title: "Designers & Creatives",
                description:
                  "Optimize images, generate color palettes, resize for different ratios, lorem ipsum mockups — all the small tasks that slow your workflow.",
              },
              {
                title: "Data Professionals",
                description:
                  "Convert CSV to JSON and vice versa, format and validate JSON data, work with spreadsheets offline, all securely in your browser.",
              },
            ].map(({ title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-theme-border bg-theme-card p-6 hover:border-brand-primary/30 hover:shadow-sm transition-all"
              >
                <h4 className="text-base font-bold text-theme-heading mb-2">{title}</h4>
                <p className="text-sm text-theme-muted leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-7xl mx-auto py-16 fadeElement">
          <div className="relative overflow-hidden rounded-3xl  bg-theme-surface-muted/60 px-6 py-12 sm:px-12 md:px-16 md:py-16">
            <div className="grid items-center gap-12 md:grid-cols-2">
              <div className="text-center md:text-left">
                <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-theme-heading mb-4">
                  Everything you need, right in the browser
                </h3>
                <p className="text-theme-muted text-base max-w-md mx-auto md:mx-0 mb-8 leading-relaxed">
                  From Base64 encoding to image compression, JSON formatting to spreadsheet conversion — our suite covers the daily file
                  tasks that slow developers and designers down.
                </p>
                <div className="flex flex-col sm:flex-row justify-center md:justify-start gap-3">
                  <ButtonLink
                    to="/tools"
                    className="px-6 py-2.5 bg-linear-to-b from-brand-primary to-blue-500 ring-2 ring-brand-primary/80 shadow-lg hover:from-brand-hover hover:to-brand-primary hover:shadow-xl text-white rounded-xl text-sm font-semibold transition-all duration-300"
                  >
                    Go to all tools
                  </ButtonLink>
                  <a
                    href="https://github.com/SiddharthaMishra-dev/js-dev-tools"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-linear-to-b from-theme-surface to-theme-surface-muted ring-2 ring-theme-border/80 shadow-lg hover:from-theme-surface-muted hover:to-theme-surface hover:shadow-xl text-theme-body rounded-xl text-sm font-semibold transition-all duration-300 no-underline"
                  >
                    <IconBrandGithub className="h-4 w-4" />
                    Star on GitHub
                  </a>
                </div>
              </div>

              <div className="flex justify-center">
                <MorphingToolIcon />
              </div>
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}

function LightFeatureCard({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col gap-3 p-6 rounded-xl border border-theme-border bg-theme-card hover:border-brand-primary/30 hover:shadow-sm transition-all">
      <div className="w-9 h-9 rounded-lg bg-linear-to-b from-red-500 to-red-600 flex items-center justify-center shadow-lg ring-2 ring-red-500/80">
        {icon}
      </div>
      <div>
        <h4 className="text-sm font-bold text-theme-heading mb-1">{title}</h4>
        <p className="text-sm text-theme-muted leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

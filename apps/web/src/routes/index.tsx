import type { ReactNode } from "react";

import {
  IconArrowRight,
  IconBolt,
  IconBrandGithub,
  IconCheck,
  IconChevronRight,
  IconLock,
} from "@tabler/icons-react";
import { Link, createFileRoute, createLink } from "@tanstack/react-router";

import { tools } from "@/data/tools";

import PageShell from "@/components/PageShell";
import { HeroCategoryIcon } from "@/components/HeroCategoryIcon";
import { MorphingToolIcon } from "@/components/MorphingToolIcon";
import { ProcessedCount } from "@/components/ProcessedCount";
import {
  HERO_IMAGE_SIZES,
  HERO_LCP_IMAGE,
  HERO_LCP_SRCSET,
  HeroScreenshotCanvas,
} from "@/components/HeroScreenshotCanvas";
import { getSeoMetadata } from "@/lib/seo";
import { toSnapshot } from "@/lib/processedCount";
import { getProcessedCount } from "@/server/processedCount";
import React from "react";
import Button from "@/components/ui/button";
import { Button as MagneticButton } from "@/components/Magnetic-button";

const jsonToCsvTool = tools.find((tool) => tool.slug === "json-to-csv");
const featuredTools = [
  ...(jsonToCsvTool ? [jsonToCsvTool] : []),
  ...tools.filter((tool) => tool.slug !== "json-to-csv"),
].slice(0, 6);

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
  head: () => {
    const seo = getSeoMetadata({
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
    });
    return {
      ...seo,
      links: [
        {
          rel: "preload",
          as: "image",
          href: HERO_LCP_IMAGE,
          imageSrcSet: HERO_LCP_SRCSET,
          imageSizes: HERO_IMAGE_SIZES,
          fetchPriority: "high",
        },
        ...(seo.links ?? []),
      ],
    };
  },
  component: App,
});

function App() {
  const { processedCount } = Route.useLoaderData();
  const ButtonLink = createLink(Button);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <PageShell
      withDotGrid={false}
      className="bg-theme-page"
    >
      <div
        className="theme-dot-grid pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />

      {/* ════════════════════════════════
          HERO
      ════════════════════════════════ */}
      <section className="relative z-10 pt-28 sm:pt-0 pb-0 px-4 flex flex-col items-center text-center bg-theme-page">
        <div className="max-w-4xl sm:h-screen  mx-auto space-y-6 flex flex-col items-center sm:justify-center">
          {/* Open-source pill */}
          <a
            href="https://github.com/SiddharthaMishra-dev/js-dev-tools"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-theme-border bg-theme-surface hover:bg-theme-surface-muted shadow-sm rounded-full px-4 py-1.5 text-xs font-semibold text-theme-body transition-colors no-underline"
          >
            <IconBrandGithub className="h-3.5 w-3.5 text-theme-muted" />
            100% Open Source · Star on GitHub
            <IconArrowRight className="h-3 w-3 text-brand-primary" />
          </a>

          {/* Headline: static H1 for crawlers/AT; cycling category icons are decorative */}
          <h1 className="sr-only">Image, PDF &amp; data tools that stay on your device.</h1>
          <div
            aria-hidden="true"
            className="text-[2.6rem] sm:text-6xl lg:text-7xl font-bold text-theme-heading leading-[1.08] tracking-tighter text-balance"
          >
            Image
            <HeroCategoryIcon
              category="Images"
              tick={tick}
              colorOffset={0}
            />
            PDF
            <HeroCategoryIcon
              category="PDF"
              tick={tick}
              colorOffset={3}
              delay={0.15}
            />
            <br />
            &amp; data
            <HeroCategoryIcon
              category="Data"
              tick={tick}
              colorOffset={5}
              delay={0.3}
            />
            tools that
            <br />
            stay on your device.
          </div>

          {/* Subheadline */}
          <p className="text-base md:text-lg text-theme-muted max-w-2xl leading-relaxed">
            Professional browser tools for developers and designers. Convert, compress, format, and
            transform files — entirely on your device. No uploads. No accounts. Always free.
          </p>

          {/* CTA row */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <MagneticButton>
              <ButtonLink
                to="/tools"
                preload="intent"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-linear-to-b from-brand-primary to-blue-500 ring-2 ring-brand-primary/80 shadow-lg hover:from-brand-hover hover:to-brand-primary hover:shadow-xl text-white rounded-xl text-sm font-semibold transition-all duration-300"
              >
                Browse all tools
                <IconChevronRight className="h-4 w-4" />
              </ButtonLink>
            </MagneticButton>
          </div>

          <ProcessedCount initial={processedCount} />

          {/* Trust badges */}
          <div className="hidden sm:flex flex-wrap justify-center gap-x-6 gap-y-1.5 text-xs text-theme-muted font-medium pt-1">
            {["100% Browser-Based", "No File Uploads", "Complete Privacy", "Free Forever"].map(
              (badge) => (
                <span
                  key={badge}
                  className="flex items-center gap-1.5"
                >
                  <IconCheck className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  {badge}
                </span>
              ),
            )}
          </div>
        </div>

        {/* ── App screenshot with frame ── */}
        <div className="relative mt-14 w-full max-w-5xl mx-auto">
          <div className="hero-preview-wrap pb-8">
            <div className="hero-preview-frame">
              <div className="hero-preview-frame-inner">
                {/* browser top bar */}
                {/* <div className="bg-[#f5f5f7] dark:bg-theme-surface-muted border-b border-theme-border/80 px-4 py-3 flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                    <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                    <div className="w-3 h-3 rounded-full bg-[#28c840]" />
                  </div>
                  <div className="flex-1 flex justify-center">
                    <div className="bg-theme-surface border border-theme-border rounded-md px-4 py-1 text-xs text-theme-muted font-mono w-56 text-center">
                      snapbittools.com/tools
                    </div>
                  </div>
                  <div className="w-12" />
                </div> */}

                <HeroScreenshotCanvas />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════
          MAIN CONTENT  (light)
      ════════════════════════════════ */}
      <main
        className="flex-1 px-4 pb-16 relative z-10 bg-theme-page"
        id="tools"
      >
        {/* Featured tools */}
        <section
          className="max-w-7xl mx-auto pt-16 pb-16 fadeElement"
          id="tools"
        >
          <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
            <div>
              <h2 className="text-2xl font-bold text-theme-heading">Most Used Tools</h2>
              <p className="text-sm text-theme-muted mt-1">
                Click any tool to open it instantly — no signup needed.
              </p>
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
                    <Icon
                      className="text-white"
                      size={24}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-theme-heading group-hover:text-brand-primary transition-colors truncate">
                        {tool.name}
                      </h3>
                      {tool.isNew && (
                        <span className="shrink-0 text-[10px] font-bold bg-brand-primary text-white px-1.5 py-0.5 rounded-full">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-theme-muted mt-0.5 leading-relaxed line-clamp-2">
                      {tool.description}
                    </p>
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
          <h2 className="text-2xl font-bold text-theme-heading mb-10 text-center">
            Built for Everyone
          </h2>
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
                  From Base64 encoding to image compression, JSON formatting to spreadsheet
                  conversion — our suite covers the daily file tasks that slow developers and
                  designers down.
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

function LightFeatureCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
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

import { createFileRoute, Link } from "@tanstack/react-router";
import { IconArticle, IconBrandGithub, IconBrandProducthunt, IconWorld } from "@tabler/icons-react";

import PageShell from "@/components/PageShell";
import { TOOL_CATEGORY_ORDER, toolCategories, tools } from "@/data/tools";
import { AUTHOR_NAME, FOUNDER_ID, ORGANIZATION_ID, PROFILES, SITE_NAME, SITE_ORIGIN, getSeoMetadata } from "@/lib/seo";

const DESCRIPTION =
  "SnapBit Tools is a free, open-source set of image, PDF, and data tools that run entirely in your browser. Built by Siddhartha Mishra.";

export const Route = createFileRoute("/about")({
  head: () =>
    getSeoMetadata({
      title: "About SnapBit Tools | Free, Open-Source, Browser-Based Tools",
      description: DESCRIPTION,
      keywords: ["about snapbit tools", "snapbit tools", "snapbittools", "siddhartha mishra", "open source browser tools"],
      url: "/about",
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "About", path: "/about" },
      ],
      schema: {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": `${SITE_ORIGIN}/about#webpage`,
        name: `About ${SITE_NAME}`,
        url: `${SITE_ORIGIN}/about`,
        description: DESCRIPTION,
        about: { "@id": ORGANIZATION_ID },
        mainEntity: { "@id": ORGANIZATION_ID },
        author: { "@id": FOUNDER_ID },
      },
    }),
  component: AboutPage,
});

const PROFILE_LINKS = [
  {
    label: "Source code on GitHub",
    detail: "github.com/SiddharthaMishra-dev/snapbittools",
    href: PROFILES.githubRepo,
    Icon: IconBrandGithub,
  },
  {
    label: "SnapBit Tools on Product Hunt",
    detail: "producthunt.com/products/snapbit-tools",
    href: PROFILES.productHuntProduct,
    Icon: IconBrandProducthunt,
  },
];

const FOUNDER_LINKS = [
  { label: "GitHub", href: PROFILES.github, Icon: IconBrandGithub },
  { label: "dev.to", href: PROFILES.devTo, Icon: IconArticle },
  { label: "Product Hunt", href: PROFILES.productHunt, Icon: IconBrandProducthunt },
  { label: "sidme.dev", href: PROFILES.website, Icon: IconWorld },
];

function AboutPage() {
  return (
    <PageShell>
      <article className="pt-28 pb-16 px-4 relative z-10">
        <div className="max-w-3xl mx-auto">
          <p className="text-sm font-semibold text-brand-primary mb-3">About</p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-theme-heading tracking-tight mb-6">
            Everyday file tools that never upload your files
          </h1>

          <div className="space-y-10 text-sm md:text-base text-theme-body leading-relaxed [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-theme-heading [&_h2]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_a]:text-brand-primary [&_a]:hover:text-brand-hover">
            <p className="text-base md:text-lg">
              {SITE_NAME} is a free collection of {tools.length} tools for images, PDFs, and data. You can compress a photo, convert a CSV
              to Excel, merge PDFs, or format JSON. Every tool runs in your browser, so your files stay on your device.
            </p>

            <section>
              <h2>Why it exists</h2>
              <p>
                Simple jobs like shrinking an image or turning JSON into CSV usually mean a different website each time, often with
                sign-ups, watermarks, file limits, and an upload to someone else&apos;s server. {SITE_NAME} puts those tools in one place
                and does the work on your own machine.
              </p>
            </section>

            <section>
              <h2>How it works</h2>
              <ul>
                <li>
                  <strong>No uploads.</strong> Files are read and processed in your browser with JavaScript, WebAssembly, and Web Workers.
                  They are not sent to a SnapBit server.
                </li>
                <li>
                  <strong>No account.</strong> Open a tool and use it. There is nothing to sign up for.
                </li>
                <li>
                  <strong>Free.</strong> No paid tier, no watermarks, no daily limits.
                </li>
                <li>
                  <strong>Open source.</strong> The code is MIT licensed, so you can check what each tool does.
                </li>
              </ul>
              <p className="mt-3">
                Details on analytics and hosting are in the <Link to="/privacy-policy">Privacy Policy</Link>.
              </p>
            </section>

            <section>
              <h2>What you can do</h2>
              <ul>
                {TOOL_CATEGORY_ORDER.map((category) => (
                  <li key={category}>
                    <Link to={toolCategories[category].href}>{toolCategories[category].heading}</Link>:{" "}
                    {toolCategories[category].description}
                  </li>
                ))}
              </ul>
              <p className="mt-3">
                Or browse <Link to="/tools">all tools</Link> and the <Link to="/blogs">blog</Link>.
              </p>
            </section>

            <section>
              <h2>Who builds it</h2>
              <p>
                {SITE_NAME} is built and maintained by{" "}
                <a href={PROFILES.website} target="_blank" rel="noopener">
                  {AUTHOR_NAME}
                </a>
                . Elsewhere on the web:
              </p>
              <ul className="mt-4 !list-none !pl-0 flex flex-wrap gap-2">
                {FOUNDER_LINKS.map(({ label, href, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="me noopener"
                      className="inline-flex items-center gap-1.5 rounded-md border border-theme-border bg-theme-surface px-3 py-1.5 text-sm !text-theme-body no-underline transition-colors hover:!text-theme-heading"
                    >
                      <Icon className="w-4 h-4 shrink-0" stroke={1.75} aria-hidden="true" />
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>Find SnapBit Tools</h2>
              <ul className="!list-none !pl-0 grid gap-3 sm:grid-cols-2">
                {PROFILE_LINKS.map(({ label, detail, href, Icon }) => (
                  <li key={href}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener"
                      className="flex items-start gap-3 rounded-lg border border-theme-border bg-theme-surface p-4 no-underline transition-colors hover:border-brand-primary"
                    >
                      <Icon className="w-5 h-5 mt-0.5 shrink-0 text-theme-heading" stroke={1.75} aria-hidden="true" />
                      <span>
                        <span className="block font-semibold text-theme-heading">{label}</span>
                        <span className="block text-xs text-theme-muted break-all">{detail}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>Feedback and contributions</h2>
              <p>
                Found a bug or want a new tool?{" "}
                <a href={`${PROFILES.githubRepo}/issues`} target="_blank" rel="noopener">
                  Open an issue on GitHub
                </a>
                . Pull requests are welcome. If the tools save you time, a star on the repository helps other people find them.
              </p>
            </section>
          </div>
        </div>
      </article>
    </PageShell>
  );
}

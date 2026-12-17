import { TOOL_CATEGORY_ORDER, toolCategories } from "@/data/tools";
import { IconArticle, IconBrandGithub, IconBrandProducthunt, IconGhost2, IconRocket, IconWorld } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { PROFILES } from "@/lib/seo";

const LAUNCH_BADGES = [
  {
    name: "Product Hunt",
    href: "https://www.producthunt.com/products/snapbit-tools/launches/snapbit-tools?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-snapbit-tools",
    rel: "noopener noreferrer",
    Icon: IconBrandProducthunt,
    color: "#da552f",
  },
  {
    name: "Smol Launch",
    href: "https://smollaunch.com",
    rel: "noopener",
    Icon: IconRocket,
    color: "currentColor",
  },
  {
    name: "Huzzler",
    href: "https://huzzler.so/products/yoFbI7E5dP/snapbittools-com?utm_source=huzzler_product_website&utm_medium=badge&utm_campaign=free_listing",
    rel: "noopener noreferrer",
    Icon: IconGhost2,
    color: "currentColor",
  },
];

const GITHUB_URL = PROFILES.githubRepo;
const AUTHOR_URL = PROFILES.website;

const SOCIAL_LINKS = [
  { label: "SnapBit Tools on GitHub", href: GITHUB_URL, Icon: IconBrandGithub, rel: "noopener noreferrer" },
  { label: "Siddhartha on dev.to", href: PROFILES.devTo, Icon: IconArticle, rel: "me noopener" },
  { label: "Siddhartha on Product Hunt", href: PROFILES.productHunt, Icon: IconBrandProducthunt, rel: "me noopener" },
  { label: "Siddhartha’s website", href: AUTHOR_URL, Icon: IconWorld, rel: "me noopener" },
];

type FooterLink = { label: string } & ({ to: string } | { href: string });

const COLUMNS: { heading: string; links: FooterLink[] }[] = [
  {
    heading: "Tools",
    links: [
      { label: "All tools", to: "/tools" },
      ...TOOL_CATEGORY_ORDER.map((category) => ({
        label: toolCategories[category].heading,
        to: toolCategories[category].href,
      })),
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Blog", to: "/blogs" },
      { label: "Tools for developers", to: "/tools-for-developers" },
      { label: "Privacy-first tools", to: "/privacy-first-tools" },
      { label: "Browser-based utilities", to: "/browser-based-utilities" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", to: "/about" },
      { label: "GitHub", href: GITHUB_URL },
      { label: "Privacy Policy", to: "/privacy-policy" },
      { label: "Terms of Use", to: "/terms" },
    ],
  },
];

const linkClass = "text-sm text-theme-body no-underline transition-colors hover:text-brand-primary";

function FooterLinkItem({ link }: { link: FooterLink }) {
  if ("href" in link) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {link.label}
      </a>
    );
  }
  return (
    <Link to={link.to} className={linkClass}>
      {link.label}
    </Link>
  );
}

export default function SiteFooter() {
  return (
    <footer className="mt-auto relative z-10 overflow-hidden border-t border-theme-border bg-theme-page">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        {/* Brand + link columns */}
        <div className="grid gap-12 pt-14 pb-12 md:grid-cols-[minmax(0,1fr)_auto] md:gap-16">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2 no-underline">
              <img src="/logo-56px.webp" alt="" width={28} height={28} className="w-7 h-7" />
              <span className="text-xl font-bold tracking-tight text-brand-primary">SnapBit Tools</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-theme-muted">
              Free tools for images, PDFs, and data that run right in your browser. Your files never leave your device.
            </p>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-wider text-theme-muted">Featured on</p>
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Featured on">
              {LAUNCH_BADGES.map(({ name, href, rel, Icon, color }) => (
                <li key={name}>
                  <a
                    href={href}
                    target="_blank"
                    rel={rel}
                    className="inline-flex items-center gap-1.5 rounded-md border border-theme-border bg-theme-surface px-2 py-1 text-xs text-theme-muted no-underline transition-colors hover:text-theme-heading"
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" style={{ color }} aria-hidden="true" />
                    {name}
                  </a>
                </li>
              ))}
            </ul>
            {/* Official Rebupl badge. Light/dark follows the site theme toggle, not just the OS setting. */}
            <a
              href="https://rebupl.fun/launch/snapbit-tools"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block rounded-md transition-opacity hover:opacity-90"
            >
              <img
                src="https://rebupl.fun/badges/launched-on-rebupl-light.svg"
                alt="Launched on Rebupl"
                width={200}
                height={52}
                loading="lazy"
                decoding="async"
                className="block dark:hidden"
              />
              <img
                src="https://rebupl.fun/badges/launched-on-rebupl-dark.svg"
                alt="Launched on Rebupl"
                width={200}
                height={52}
                loading="lazy"
                decoding="async"
                className="hidden dark:block"
              />
            </a>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-3 md:gap-x-16">
            {COLUMNS.map(({ heading, links }) => (
              <div key={heading}>
                <h2 className="mb-5 text-xs font-normal text-theme-muted">{heading}</h2>
                <ul className="space-y-3.5">
                  {links.map((link) => (
                    <li key={link.label}>
                      <FooterLinkItem link={link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col-reverse gap-4 border-t border-theme-border py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-theme-muted">
            © {new Date().getFullYear()} SnapBit Tools. Designed and built by{" "}
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-theme-body underline decoration-theme-border underline-offset-4 hover:text-brand-primary"
            >
              Siddhartha
            </a>
            .
          </p>
          <div className="flex items-center gap-1">
            {SOCIAL_LINKS.map(({ label, href, Icon, rel }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel={rel}
                aria-label={label}
                title={label}
                className="rounded-md p-2 text-theme-muted transition-colors hover:text-theme-heading"
              >
                <Icon className="w-4 h-4" stroke={1.75} />
              </a>
            ))}
          </div>
        </div>

        {/* Oversized wordmark that fades out at the bottom edge */}
        <div aria-hidden="true" className="pointer-events-none select-none pt-4 -mb-[0.18em] text-center">
          <span className="block whitespace-nowrap bg-linear-to-b from-theme-heading/[0.09] via-theme-heading/[0.05] to-transparent bg-clip-text text-[clamp(4rem,20vw,16.5rem)] font-bold leading-[0.85] tracking-tighter text-transparent">
            SnapBit
          </span>
        </div>
      </div>
    </footer>
  );
}

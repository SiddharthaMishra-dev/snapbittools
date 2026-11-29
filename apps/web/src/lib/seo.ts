export type Breadcrumb = {
  name: string;
  path: string;
};

export type SeoMetadata = {
  title: string;
  description: string;
  keywords: string[];
  url: string;
  image?: string;
  type?: "website" | "software";
  faqs?: { question: string; answer: string }[];
  breadcrumbs?: Breadcrumb[];
  schema?: Record<string, any>;
  /** Override the canonical URL when this page should consolidate to a pillar. */
  canonicalUrl?: string;
};

export const SITE_ORIGIN = "https://snapbittools.com";
/** Square mark that actually exists in /public. There is no logo.png. */
export const SITE_LOGO_URL = `${SITE_ORIGIN}/android-chrome-512x512.png`;
/** 1200×630 social card. og.webp is the same frame as a 1.3 MB PNG; crawlers get this JPEG. */
export const SITE_SOCIAL_IMAGE_URL = `${SITE_ORIGIN}/og.webp`;

/**
 * Near-duplicate pSEO landers. Keep the URLs live for users, but tell crawlers
 * to treat the pillar as the indexable version until copy is unique.
 * These paths, plus /privacy, are omitted from sitemap.xml in vite.config.ts.
 */
export const CANONICAL_TARGETS: Record<string, string> = {
  "/compress-image-online": "/image-compressor",
  "/reduce-image-file-size": "/image-compressor",
  "/reduce-jpg-size": "/compress-jpeg-online",
  "/reduce-png-size": "/compress-png-online",
  "/format-json-online": "/json-formatter",
  "/json-beautifier": "/json-formatter",
  "/json-pretty-print": "/json-formatter",
  "/validate-json-online": "/json-validator",
};

export function isCanonicalizedPath(path: string): boolean {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return Boolean(CANONICAL_TARGETS[normalized]);
}

export function getSeoMetadata(config: SeoMetadata) {
  const {
    title,
    description,
    keywords,
    url,
    image = SITE_SOCIAL_IMAGE_URL,
    type = "website",
    faqs,
    breadcrumbs,
    schema,
    canonicalUrl,
  } = config;

  const baseUrl = SITE_ORIGIN;
  const fullUrl = url.startsWith("http") ? url : `${baseUrl}${url}`;
  const canonicalPath = canonicalUrl ?? CANONICAL_TARGETS[url] ?? url;
  const canonicalHref = canonicalPath.startsWith("http") ? canonicalPath : `${baseUrl}${canonicalPath}`;

  const meta: any[] = [
    { title: title },
    { name: "description", content: description },
    { name: "keywords", content: keywords.join(", ") },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: fullUrl },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "SnapBit Tools" },
    { property: "og:type", content: type === "software" ? "website" : type },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "robots", content: "index,follow" },
  ];

  const scripts: any[] = [];

  const mainSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: title,
    description: description,
    url: fullUrl,
    applicationCategory: type === "software" ? "DeveloperApplication, MultimediaApplication" : undefined,
    operatingSystem: type === "software" ? "Any" : undefined,
    offers:
      type === "software"
        ? {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          }
        : undefined,
    author: {
      "@type": "Person",
      name: "Siddhartha Mishra",
      url: "https://sidme.dev/",
    },
  };

  scripts.push({
    type: "application/ld+json",
    children: stringifyJsonLd(mainSchema),
  });

  if (faqs && faqs.length > 0) {
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.answer,
        },
      })),
    };
    scripts.push({
      type: "application/ld+json",
      children: stringifyJsonLd(faqSchema),
    });
  }

  if (breadcrumbs && breadcrumbs.length > 0) {
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.path.startsWith("http") ? crumb.path : `${baseUrl}${crumb.path}`,
      })),
    };
    scripts.push({
      type: "application/ld+json",
      children: stringifyJsonLd(breadcrumbSchema),
    });
  }

  if (schema) {
    scripts.push({
      type: "application/ld+json",
      children: stringifyJsonLd(schema),
    });
  }

  return {
    meta,
    links: [{ rel: "canonical", href: canonicalHref }],
    scripts,
  };
}

/** Escape `<` so JSON-LD inside `<script>` cannot be parsed as HTML tags. */
function stringifyJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function getOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "SnapBit Tools",
    url: SITE_ORIGIN,
    logo: SITE_LOGO_URL,
    description: "Free, private, and fast browser-based utility tools for developers, designers, and content creators",
    sameAs: ["https://github.com/SiddharthaMishra-dev/snapbittools"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "General",
      url: SITE_ORIGIN,
    },
    areaServed: "Worldwide",
    availableLanguage: "English",
  };
}

import { Link, createFileRoute } from "@tanstack/react-router";

import PageShell from "@/components/PageShell";
import { getSeoMetadata } from "@/lib/seo";
import { blogPosts } from "@/data/blogs";
import { cn } from "@/lib/utils";
import { useState } from "react";

export const Route = createFileRoute("/blogs")({
  head: () =>
    getSeoMetadata({
      title: "Blogs | SnapBit Tools",
      description: "Browse SnapBit Tools blog articles on image optimization, performance, and privacy-first workflows.",
      keywords: ["snapbit blogs", "image optimization blog", "web performance blog", "privacy-first tools"],
      url: "/blogs",
      type: "website",
    }),
  component: BlogsPage,
});

const categories = [...new Set(blogPosts.map((post) => post.category))];

// Each category gets a fixed pastel pill, with a darker variant for dark mode.
const PILL_COLORS = [
  "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
];

function pillClass(category: string) {
  return PILL_COLORS[categories.indexOf(category) % PILL_COLORS.length];
}

/** "December 16, 2026" → "Dec 16 2026". String-based so server and browser render the same text. */
function shortDate(date: string) {
  const [month = "", day = "", year = ""] = date.replace(",", "").split(" ");
  return `${month.slice(0, 3)} ${day.padStart(2, "0")} ${year}`;
}

function BlogsPage() {
  const [active, setActive] = useState("All");
  const visiblePosts = active === "All" ? blogPosts : blogPosts.filter((post) => post.category === active);

  return (
    <PageShell>
      <section className="pt-28 pb-10 px-4 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl font-bold text-theme-heading mb-6">
            <span className="text-brand-primary">SnapBit</span> Blogs
          </h1>
          <p className="text-sm md:text-lg text-theme-muted tracking-wide max-w-3xl mx-auto">
            Read practical guides on image optimization, browser-based workflows, and faster content delivery.
          </p>
        </div>
      </section>

      <section className="px-4 pb-16 relative z-10">
        <div className="max-w-4xl mx-auto">
          <div
            role="group"
            aria-label="Filter by category"
            className="flex flex-wrap gap-1.5 mb-6"
          >
            {["All", ...categories].map((category) => {
              const selected = active === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActive(category)}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-xs font-medium transition-shadow",
                    category === "All"
                      ? "border border-theme-border text-theme-body"
                      : pillClass(category),
                    selected && "ring-1 ring-theme-heading",
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <ul className="flex flex-col gap-2">
            {visiblePosts.map((post) => (
              <li key={post.href}>
                <Link
                  to={post.href}
                  className="flex flex-col gap-1.5 rounded-lg px-3 py-3 transition-colors hover:bg-theme-surface-muted focus-visible:bg-theme-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary sm:flex-row sm:items-center sm:gap-4"
                >
                  <span className="flex-1 min-w-0 text-sm md:text-[15px] text-theme-heading">
                    {post.title}
                  </span>
                  <span className="flex items-center gap-3 shrink-0">
                    <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", pillClass(post.category))}>
                      {post.category}
                    </span>
                    <time className="text-xs text-theme-muted tabular-nums whitespace-nowrap">
                      {shortDate(post.publishedAt)}
                    </time>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PageShell>
  );
}

import { useEffect, useRef, useState, type ComponentType } from "react";
import { Dialog } from "radix-ui";
import {
  IconBrandBluesky,
  IconBrandFacebook,
  IconBrandLinkedin,
  IconBrandReddit,
  IconBrandTelegram,
  IconBrandThreads,
  IconBrandWhatsapp,
  IconBrandX,
  IconCheck,
  IconCopy,
  IconDots,
  IconMail,
  IconShare,
  IconX,
} from "@tabler/icons-react";

import { trackShare } from "@/lib/analytics";
import { SITE_ORIGIN } from "@/lib/seo";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

type ShareInput = { url: string; title: string; text: string };

type Platform = {
  id: string;
  name: string;
  icon: ComponentType<{ className?: string }>;
  /** Brand colour for the icon tile. */
  color: string;
  href: (s: ShareInput) => string;
};

const enc = encodeURIComponent;

/** Web share intents. Each opens the platform's composer pre-filled with the article. */
export const SHARE_PLATFORMS: Platform[] = [
  {
    id: "x",
    name: "X",
    icon: IconBrandX,
    color: "bg-black text-white dark:bg-white dark:text-black",
    href: ({ url, title }) => `https://x.com/intent/post?text=${enc(title)}&url=${enc(url)}`,
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    icon: IconBrandLinkedin,
    color: "bg-[#0a66c2] text-white",
    href: ({ url }) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
  },
  {
    id: "facebook",
    name: "Facebook",
    icon: IconBrandFacebook,
    color: "bg-[#1877f2] text-white",
    href: ({ url }) => `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: IconBrandWhatsapp,
    color: "bg-[#25d366] text-white",
    href: ({ url, title }) => `https://wa.me/?text=${enc(`${title} ${url}`)}`,
  },
  {
    id: "reddit",
    name: "Reddit",
    icon: IconBrandReddit,
    color: "bg-[#ff4500] text-white",
    href: ({ url, title }) => `https://www.reddit.com/submit?url=${enc(url)}&title=${enc(title)}`,
  },
  {
    id: "telegram",
    name: "Telegram",
    icon: IconBrandTelegram,
    color: "bg-[#229ed9] text-white",
    href: ({ url, title }) => `https://t.me/share/url?url=${enc(url)}&text=${enc(title)}`,
  },
  {
    id: "bluesky",
    name: "Bluesky",
    icon: IconBrandBluesky,
    color: "bg-[#0085ff] text-white",
    href: ({ url, title }) => `https://bsky.app/intent/compose?text=${enc(`${title} ${url}`)}`,
  },
  {
    id: "threads",
    name: "Threads",
    icon: IconBrandThreads,
    color: "bg-black text-white dark:bg-white dark:text-black",
    href: ({ url, title }) => `https://www.threads.net/intent/post?text=${enc(`${title} ${url}`)}`,
  },
  {
    id: "email",
    name: "Email",
    icon: IconMail,
    color: "bg-theme-surface-muted text-theme-heading",
    href: ({ url, title, text }) => `mailto:?subject=${enc(title)}&body=${enc(`${text}\n\n${url}`)}`,
  },
];

type ShareArticleProps = {
  title: string;
  /** Site path of the article, e.g. "/what-is-base64-image". */
  path: string;
  description?: string;
  className?: string;
  label?: string;
};

export default function ShareArticle({ title, path, description, className, label = "Share" }: ShareArticleProps) {
  const url = `${SITE_ORIGIN}${path}`;
  const share: ShareInput = { url, title, text: description ?? title };
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  // Feature-detect after mount so server and client render the same markup.
  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => window.clearTimeout(resetTimer.current);
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard API blocked (insecure context, permissions): fall back to selecting the text.
      inputRef.current?.select();
      document.execCommand?.("copy");
    }
    setCopied(true);
    trackShare("copy_link", path);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: share.text, url });
      trackShare("native", path);
      setOpen(false);
    } catch {
      // User dismissed the sheet.
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={cn(tc.btnSecondary, "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium", className)}
          aria-label={`Share “${title}”`}
        >
          <IconShare className="w-4 h-4" aria-hidden="true" />
          {label}
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-[101] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2",
            "rounded-xl border border-theme-border bg-theme-page p-6 shadow-2xl focus:outline-none",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          )}
        >
          <div className="flex items-start justify-between gap-4 mb-1">
            <Dialog.Title className="text-lg font-semibold text-theme-heading">Share this article</Dialog.Title>
            <Dialog.Close
              className="-mr-2 -mt-1 rounded-md p-1.5 text-theme-muted hover:text-theme-heading hover:bg-theme-surface-muted transition-colors"
              aria-label="Close"
            >
              <IconX className="w-4 h-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-sm text-theme-muted mb-5 line-clamp-2">{title}</Dialog.Description>

          <ul className="grid grid-cols-4 sm:grid-cols-5 gap-x-2 gap-y-4 mb-6">
            {SHARE_PLATFORMS.map(({ id, name, icon: Icon, color, href }) => (
              <li key={id}>
                <a
                  href={href(share)}
                  target={id === "email" ? undefined : "_blank"}
                  rel="noopener noreferrer nofollow"
                  onClick={() => trackShare(id, path)}
                  className="group flex flex-col items-center gap-1.5 rounded-lg p-1 focus-visible:outline-2 focus-visible:outline-brand-primary"
                >
                  <span
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-full transition-transform group-hover:scale-105 group-active:scale-95",
                      color,
                    )}
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <span className="text-xs text-theme-body">{name}</span>
                </a>
              </li>
            ))}
            {canNativeShare && (
              <li>
                <button
                  type="button"
                  onClick={nativeShare}
                  className="group flex w-full flex-col items-center gap-1.5 rounded-lg p-1 focus-visible:outline-2 focus-visible:outline-brand-primary"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-theme-surface-muted text-theme-heading transition-transform group-hover:scale-105 group-active:scale-95">
                    <IconDots className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <span className="text-xs text-theme-body">More</span>
                </button>
              </li>
            )}
          </ul>

          <label htmlFor="share-article-link" className="block text-xs font-medium text-theme-muted uppercase tracking-wide mb-2">
            Article link
          </label>
          <div className="flex gap-2">
            <input
              id="share-article-link"
              ref={inputRef}
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              className={cn(tc.input, "min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm font-mono")}
            />
            <button
              type="button"
              onClick={copyLink}
              className={cn(tc.btnPrimary, "inline-flex shrink-0 items-center gap-1.5 px-4 py-2 text-sm font-semibold")}
            >
              {copied ? <IconCheck className="w-4 h-4" aria-hidden="true" /> : <IconCopy className="w-4 h-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {copied ? "Link copied to clipboard" : ""}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

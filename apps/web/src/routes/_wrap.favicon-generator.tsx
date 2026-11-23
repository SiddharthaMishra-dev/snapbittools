import { IconBrowser, IconDeviceMobile, IconLock } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";

import { FaviconGeneratorTool } from "@/components/FaviconGeneratorTool";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import ToolInfo from "@/components/ToolInfo";
import { toolContent } from "@/data/toolContent";
import { getSeoMetadata } from "@/lib/seo";

const faqs = [
  {
    question: "What files does the favicon generator create?",
    answer:
      "A ZIP with favicon.ico (16, 32, and 48px in one file), favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180px), android-chrome-192x192.png, android-chrome-512x512.png, a site.webmanifest, and an HTML file with the link tags for your head.",
  },
  {
    question: "Is my logo uploaded to a server?",
    answer: "No. Every icon is drawn with the canvas in your browser, and the ZIP is built on your device. Nothing is sent anywhere.",
  },
  {
    question: "What image works best for a favicon?",
    answer:
      "A square PNG or SVG at least 512px wide, with a simple shape and strong contrast. Fine detail and small text disappear at 16px, so use a logo mark or a single letter rather than a full wordmark.",
  },
  {
    question: "How do I add the favicon to my website?",
    answer:
      "Unzip the files into your site's root folder, so favicon.ico is at yoursite.com/favicon.ico. Then paste the generated link tags inside the <head> of every page. Browsers cache favicons heavily, so a hard refresh may be needed to see the change.",
  },
  {
    question: "Why does the Apple touch icon have a background?",
    answer:
      "iOS rounds the corners of home-screen icons itself and shows transparent pixels as black. The generator therefore gives apple-touch-icon.png a solid, full-square background: your chosen color, or white if you picked a transparent one.",
  },
  {
    question: "Can I make a favicon from text or an emoji?",
    answer:
      "Yes. Switch to the text tab, type up to a few characters or an emoji, and choose the colors, font, and shape. One or two characters stay readable at 16px.",
  },
  {
    question: "Do I still need favicon.ico?",
    answer:
      "Yes, it is worth keeping. Browsers and tools request /favicon.ico automatically, and some still read nothing else. The PNG and manifest icons cover modern browsers, phones, and installed web apps.",
  },
];

export const Route = createFileRoute("/_wrap/favicon-generator")({
  head: () =>
    getSeoMetadata({
      title: "Favicon Generator – favicon.ico, Apple & PWA Icons, Free",
      description:
        "Create favicon.ico, PNG favicons, Apple touch and Android icons, and a web manifest from a logo, letter, or emoji. Free, private, no upload.",
      keywords: [
        "favicon generator",
        "favicon maker",
        "create favicon",
        "favicon.ico generator",
        "png to ico",
        "image to ico converter",
        "logo to favicon",
        "text to favicon",
        "emoji favicon",
        "letter favicon generator",
        "apple touch icon generator",
        "pwa icon generator",
        "site.webmanifest generator",
        "favicon no upload",
      ],
      url: "/favicon-generator",
      type: "software",
      faqs,
    }),
  component: RouteComponent,
});

function RouteComponent() {
  const content = toolContent["favicon-generator"];
  return (
    <div className="bg-theme-page theme-page-gradient py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        <div className="min-h-screen flex flex-col items-center justify-center">
          <div className="w-full max-w-5xl mt-6 mb-12 text-center mx-auto">
            <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">Favicon Generator</h1>
          </div>

          <FaviconGeneratorTool />
        </div>
        <ToolContentDisplay title={content.title} intro={content.intro} benefits={content.benefits} useCases={content.useCases} />

        <ToolInfo
          title="Favicon Generator"
          description="SnapBit's Favicon Generator turns one logo, letter, or emoji into every icon a modern website needs, along with the manifest and HTML tags. It runs entirely in your browser."
          features={[
            {
              title: "Every size, one click",
              description: "favicon.ico, 16 and 32px PNGs, a 180px Apple icon, and 192 and 512px PWA icons, sharp at every size.",
              icon: IconBrowser,
            },
            {
              title: "Ready for phones and PWAs",
              description: "Includes a site.webmanifest and an Apple icon with the solid background iOS expects.",
              icon: IconDeviceMobile,
            },
            {
              title: "Private by design",
              description: "Icons are drawn on a canvas in your browser. Your logo never leaves your device.",
              icon: IconLock,
            },
          ]}
          steps={[
            { title: "Add a source", description: "Upload or paste a logo, or type a letter or emoji." },
            { title: "Style it", description: "Pick a shape, background, and padding. Check the live tab preview." },
            { title: "Download the ZIP", description: "Get favicon.ico, PNG icons, the manifest, and the HTML snippet." },
            { title: "Add it to your site", description: "Put the files in your root folder and paste the tags into your <head>." },
          ]}
          faqs={faqs}
        />
      </div>

      <RelatedTools currentToolSlug="favicon-generator" category="Images" />
    </div>
  );
}

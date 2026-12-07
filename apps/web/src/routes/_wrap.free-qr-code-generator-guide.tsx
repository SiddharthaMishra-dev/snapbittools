import { createFileRoute, Link } from "@tanstack/react-router";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";

import RelatedTools from "@/components/RelatedTools";
import ShareArticle from "@/components/ShareArticle";
import { blogOgImage, getSeoMetadata } from "@/lib/seo";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";

const PUBLISHED_DATE = "2026-12-02";
const MODIFIED_DATE = "2026-12-02";
const SITE = "https://snapbittools.com";
const PATH = "/free-qr-code-generator-guide";
const TITLE = "Free QR Code Generator Guide: Features, Uses & How to Make a Custom QR Code (2026)";
const DESCRIPTION =
  "How a free QR code generator works, where QR codes are used, and how to create a custom, scannable QR code with a logo. No sign-up, no expiration, PNG or SVG.";

const linkClass = "text-brand-primary hover:text-brand-hover hover:underline";
const codeClass =
  "block overflow-x-auto p-4 bg-theme-surface border border-theme-border rounded-lg text-xs sm:text-sm leading-relaxed font-mono text-theme-body";

const faqs = [
  {
    question: "Is there a truly free QR code generator with no sign-up?",
    answer:
      "Yes. SnapBit’s QR Code Generator is free with no sign-up, no watermark, and no scan limit. It makes static QR codes in your browser, so there is no account to create and no paid plan waiting behind the download button.",
  },
  {
    question: "Do free QR codes expire?",
    answer:
      "Static QR codes never expire, because the link or text is stored inside the pattern itself. Codes that stop working are usually ‘dynamic’ codes from a paid service: they point to the service’s redirect server, and the redirect is switched off when a trial or subscription ends.",
  },
  {
    question: "What is the difference between a static and a dynamic QR code?",
    answer:
      "A static QR code holds your content directly and works forever without any server. A dynamic QR code holds a short link to a third-party server, which forwards the scan to your real address. Dynamic codes can be edited and tracked, but they depend on that service staying online and paid for.",
  },
  {
    question: "How do I turn a link into a QR code?",
    answer:
      "Open a QR code generator, choose the Link type, and paste the URL. The QR code appears as you type. Download it as a PNG for screens or an SVG for print, then scan it with your phone camera to test it.",
  },
  {
    question: "Can I put a logo in the middle of a QR code?",
    answer:
      "Yes. QR codes have built-in error correction that can rebuild up to about 30% of damaged or hidden data at the highest level (H). A small logo in the middle is treated as damage and the code still scans. Keep the logo under roughly a quarter of the code’s width.",
  },
  {
    question: "What makes a QR code scannable?",
    answer:
      "Strong contrast (dark dots on a light background), a clear empty border called the quiet zone, enough size for the scanning distance, and not too much content. A good generator checks these for you. SnapBit decodes every code in the browser before you download it.",
  },
  {
    question: "Should I download my QR code as PNG or SVG?",
    answer:
      "Use SVG for anything printed, such as business cards, flyers, menus, posters, and packaging, because a vector QR code stays sharp at any size. Use PNG at 1024px or larger for websites, slides, documents, and social posts.",
  },
  {
    question: "Can a QR code hold text instead of a link?",
    answer:
      "Yes. A text QR code stores plain text, and the phone shows it straight away without opening a website. A QR code can hold up to 4,296 letters and numbers, but short text scans much more reliably than long text.",
  },
  {
    question: "How do I make a QR code for a Google Form or Facebook page?",
    answer:
      "Copy the share link of the Google Form or the URL of the Facebook page, then paste it into the Link tab of a QR code generator. Use the form’s full link rather than a shortened one so the code does not depend on a third-party shortener.",
  },
];

const tocItems: [string, string][] = [
  ["#what-is-a-qr-code-generator", "What is a QR code generator?"],
  ["#how-qr-codes-work", "How QR codes work"],
  ["#static-vs-dynamic", "Static vs dynamic QR codes"],
  ["#features", "Features to look for in a free QR code generator"],
  ["#how-to-create", "How to create a QR code for free, step by step"],
  ["#where-used", "Where QR codes are used"],
  ["#why-convenient", "Why QR codes are so convenient"],
  ["#scannable-tips", "How to make a scannable QR code"],
  ["#related-tools", "Related free tools"],
  ["#faqs", "Frequently asked questions"],
];

const errorLevels = [
  ["L (Low)", "About 7%", "Clean screens and digital use where the code will not be damaged"],
  ["M (Medium)", "About 15%", "The everyday default for links and text"],
  ["Q (Quartile)", "About 25%", "Printed codes that may get scuffed, folded, or dirty"],
  ["H (High)", "About 30%", "A QR code with a logo in the middle, or outdoor signage"],
];

const staticVsDynamic = [
  ["Where the content lives", "Inside the QR code itself", "On the provider’s redirect server"],
  ["Expires?", "Never", "When the subscription or trial ends"],
  ["Cost", "Free", "Usually a monthly fee"],
  ["Works without the provider", "Yes", "No"],
  ["Edit the link after printing", "No (make a new code)", "Yes"],
  ["Scan analytics", "Through UTM tags in your own analytics", "Built in"],
  ["Privacy", "No one sees who scans it", "The provider logs every scan"],
];

const features = [
  {
    title: "Seven content types",
    desc: "Link (URL to QR code), plain text, Wi-Fi login, email, phone call, SMS, and a contact card (vCard). Each one opens the right action on the phone that scans it.",
  },
  {
    title: "Custom design without breaking scans",
    desc: "Pick your own colours, square, rounded, or dot-shaped modules, and square, rounded, or circle corner eyes. That is how you get a stylish, on-brand QR code that still reads instantly.",
  },
  {
    title: "Logo in the middle",
    desc: "Upload a PNG, JPG, WebP, or SVG logo and it is centred on a clean plate. Error correction switches to the highest level automatically so the code survives the covered area.",
  },
  {
    title: "PNG and SVG downloads",
    desc: "PNG from 256px to 2048px for screens, and a vector QR code SVG for print that stays sharp at any size. You can also copy the image straight to your clipboard.",
  },
  {
    title: "Transparent background",
    desc: "Turn the background off to place the code on a coloured flyer or a slide. The generator warns you if the result may be hard to read on a dark surface.",
  },
  {
    title: "Built-in scan check",
    desc: "Every code is decoded in your browser before you download it, with warnings for low contrast, light-on-dark colours, a thin border, or a logo that is too big.",
  },
  {
    title: "No sign-up, no expiration",
    desc: "The codes are static, so there is no account, no watermark, no scan limit, and nothing that can be switched off later.",
  },
  {
    title: "Private by design",
    desc: "Your links, Wi-Fi passwords, and contact details are turned into a QR code on your own device. Nothing is uploaded or stored on a server.",
  },
];

const steps = [
  {
    step: "1",
    title: "Choose what the QR code should do",
    desc: "Open the free QR code generator and pick a type: Link, Text, Wi-Fi, Email, Phone, SMS, or Contact.",
  },
  {
    step: "2",
    title: "Enter your content",
    desc: "Paste a link, type your text, or fill in the Wi-Fi or contact fields. The preview updates as you type, so you always see the real code.",
  },
  {
    step: "3",
    title: "Make it a custom QR code",
    desc: "Set the colours, dot shape, and corner shape, add a logo in the middle if you want one, and adjust the border space.",
  },
  {
    step: "4",
    title: "Check the warnings",
    desc: "If the generator flags low contrast or a large logo, fix it now. A design that looks great but does not scan is worth nothing on a printed menu.",
  },
  {
    step: "5",
    title: "Download and test",
    desc: "Download an SVG for print or a PNG for screens. Scan it with two different phones before you send anything to the printer.",
  },
];

const useCases = [
  {
    title: "Restaurant and café menus",
    desc: "A link QR code on each table opens the menu on the guest’s phone. Update the web page and every printed code shows the new menu, with no reprint.",
  },
  {
    title: "Business cards and name tags",
    desc: "A contact QR code (vCard) saves your name, phone, email, company, and website to the scanner’s contacts in one tap. No more typing numbers from a card.",
  },
  {
    title: "Guest Wi-Fi",
    desc: "Put a Wi-Fi QR code in an office lobby, Airbnb, salon, or living room. Guests point their camera and join, without anyone reading a long password aloud.",
  },
  {
    title: "Flyers, posters, and packaging",
    desc: "A QR code for a website turns a printed ad into a visit: product manuals, recipes, warranty registration, or a landing page with an offer.",
  },
  {
    title: "Social media profiles",
    desc: "A Facebook QR code, Instagram link, or LinkedIn profile code on a shop counter or event banner gets you followers from people standing right in front of you.",
  },
  {
    title: "Forms, sign-ups, and feedback",
    desc: "A Google Form QR code on a classroom wall, event entrance, or receipt collects RSVPs, registrations, and reviews while the moment is fresh.",
  },
  {
    title: "Events and presentations",
    desc: "Put a code on your last slide so the audience can open the deck, the sign-up page, or your portfolio without copying a URL from across the room.",
  },
  {
    title: "Real estate and retail signs",
    desc: "A code on a ‘For Sale’ sign or a shelf tag opens the listing, the photo gallery, or product reviews right where buying decisions happen.",
  },
  {
    title: "Quick messages and support",
    desc: "Email and SMS QR codes open a pre-filled message, so customers can contact support or text a keyword without looking up an address.",
  },
];

const reasons = [
  {
    title: "No typing",
    desc: "Long URLs, Wi-Fi passwords, and phone numbers are easy to mistype. A scan is instant and exact.",
  },
  {
    title: "Works on almost every phone",
    desc: "The built-in camera apps on iPhone and Android read QR codes directly. No extra app is needed.",
  },
  {
    title: "Bridges print and online",
    desc: "A poster, card, or package becomes a doorway to a website, video, form, or shop, which plain text cannot do.",
  },
  {
    title: "Contactless",
    desc: "Guests read menus and documents on their own phones instead of sharing a laminated sheet or a paper form.",
  },
  {
    title: "Cheap to make and to change",
    desc: "A free QR code generator costs nothing, and pointing the code at a page you control lets you update what people see without reprinting.",
  },
  {
    title: "Reliable",
    desc: "Error correction means a QR code still scans when part of it is scratched, folded, or covered by a logo.",
  },
];

const scanTips = [
  {
    title: "Keep strong contrast",
    desc: "Use dark dots on a light background. Pale colours, or light dots on a dark background, are the most common reason a custom QR code fails.",
  },
  {
    title: "Leave a quiet zone",
    desc: "Keep an empty border around the code, ideally four modules wide. Text or graphics touching the edge confuse scanners.",
  },
  {
    title: "Size it for the distance",
    desc: "Make the code at least one tenth as wide as the scanning distance. A code scanned from 30 cm should be at least 3 cm wide; one on a poster read from 2 m needs to be 20 cm.",
  },
  {
    title: "Keep the content short",
    desc: "More data means smaller dots. Use a clean, short URL for printed codes, and remove tracking junk you do not need.",
  },
  {
    title: "Do not oversize the logo",
    desc: "A logo in the middle works because of error correction, but the more you cover, the less margin is left for smudges and bad light.",
  },
  {
    title: "Test before you print",
    desc: "Scan with an iPhone and an Android phone, in normal light, at the real size. Print one test copy before ordering hundreds.",
  },
];

const wifiSnippet = `WIFI:T:WPA;S:CoffeeShop Guest;P:latte-2026;;`;

const vcardSnippet = `BEGIN:VCARD
VERSION:3.0
N:Doe;Jane
FN:Jane Doe
ORG:Example Studio
TEL:+1 555 0100
EMAIL:jane@example.com
URL:https://example.com
END:VCARD`;

export const Route = createFileRoute("/_wrap/free-qr-code-generator-guide")({
  head: () =>
    getSeoMetadata({
      title: TITLE,
      description: DESCRIPTION,
      keywords: [
        "qr code generator",
        "free qr code generator",
        "create qr code free",
        "qr code maker",
        "scannable qr code",
        "custom qr code generator",
        "make custom qr code",
        "custom qr code",
        "stylish qr code generator",
        "circle qr code generator",
        "pretty qr code generator",
        "qr code for website",
        "facebook qr code",
        "qr code with logo in middle",
        "qr code svg",
        "text to qr code",
        "contact qr code",
        "vcard qr code generator",
        "link to qr code",
        "url to qr code",
        "qr code generator free online",
        "free qr code generator no sign up",
        "free qr code generator no expiration",
        "static qr code generator",
        "google form qr code",
      ],
      url: PATH,
      type: "article",
      image: blogOgImage(PATH),
      imageAlt: TITLE,
      article: {
        publishedTime: PUBLISHED_DATE,
        modifiedTime: MODIFIED_DATE,
        section: "Utility Tools",
      },
      faqs,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Blogs", path: "/blogs" },
        { name: "Free QR Code Generator Guide", path: PATH },
      ],
      schema: {
        "@context": "https://schema.org",
        "@type": "Article",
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
          "qr code generator, free qr code generator, create qr code free, qr code maker, custom qr code, scannable qr code, qr code with logo",
        articleSection: "Utility Tools",
        inLanguage: "en-US",
        about: {
          "@type": "Thing",
          name: "QR code",
          description: "Creating free, static, custom QR codes for links, text, Wi-Fi, and contacts",
        },
        mentions: [
          {
            "@type": "SoftwareApplication",
            name: "SnapBit QR Code Generator",
            applicationCategory: "UtilitiesApplication",
            url: `${SITE}/qr-code-generator`,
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
        <div key={title} className="p-5 bg-theme-surface border border-theme-border rounded-lg">
          <h3 className="font-semibold text-theme-heading mb-2">{title}</h3>
          <p className="text-sm text-theme-muted leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>
  );
}

function Table({ headings, rows }: { headings: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-theme-border mb-6">
      <table className="w-full text-sm min-w-[560px]">
        <thead className="bg-theme-surface">
          <tr className="border-b border-theme-border">
            {headings.map((heading) => (
              <th key={heading} className="text-left py-3 px-3 text-theme-muted font-medium text-xs uppercase tracking-wide">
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
                <td key={i} className="py-3 px-3 text-theme-body text-xs">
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

function BlogPage() {
  return (
    <div className="min-h-screen py-2 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 mt-4">
          <div className="flex flex-wrap items-center gap-2 text-sm mb-5">
            <span className="bg-brand-primary/10 border border-brand-primary/30 rounded-full px-3 py-0.5 text-xs font-medium text-brand-primary">
              Utility Tools
            </span>
            <span className="text-theme-body">·</span>
            <time dateTime={PUBLISHED_DATE} className="text-theme-muted text-xs">
              December 2, 2026
            </time>
            <span className="text-theme-body">·</span>
            <span className="text-theme-muted text-xs">11 min read</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-theme-heading leading-tight mb-6">
            Free QR Code Generator Guide: Features, Uses & How to Make a Custom QR Code
          </h1>

          <p className="text-lg text-theme-muted leading-relaxed">
            QR codes are on menus, business cards, posters, parcels, and Wi-Fi routers. Making one should take seconds and cost nothing.
            This guide explains what a <strong className="text-theme-heading font-medium">QR code generator</strong> does, the features that
            matter, where QR codes are used, and how to <strong className="text-theme-heading font-medium">create a QR code free</strong>,
            with your own colours and logo, that scans every time and never expires.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-violet-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
              S
            </div>
            <div>
              <p className="text-sm font-medium text-theme-heading">Siddhartha Mishra</p>
              <p className="text-xs text-theme-muted">
                <a href={SITE} className="hover:text-brand-primary transition-colors">
                  SnapBit Tools
                </a>
              </p>
            </div>
            <ShareArticle title={TITLE} description={DESCRIPTION} path={PATH} className="ml-auto" />
          </div>
        </header>

        <div className="mb-10 p-5 bg-brand-primary/10 border border-brand-primary/30 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-theme-body leading-relaxed">
            Need a QR code right now? The free QR code generator makes codes for links, Wi-Fi, contacts, and text, with no sign-up and no
            expiry.
          </p>
          <Link to="/qr-code-generator" className={cn(tc.btnPrimary, "inline-flex items-center gap-2 font-semibold px-4 py-2.5 shrink-0")}>
            Create a QR code
            <IconChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <nav className="mb-14 p-6 bg-theme-surface/50 border border-theme-border rounded-lg" aria-label="Article contents">
          <h2 className="text-xs font-semibold text-theme-muted uppercase tracking-wider mb-4">Table of Contents</h2>
          <ol className="space-y-2.5 text-sm">
            {tocItems.map(([href, text]) => (
              <li key={href} className="flex items-center gap-1.5">
                <IconChevronRight className="w-3.5 h-3.5 text-theme-body shrink-0" />
                <a href={href} className="text-brand-primary hover:text-brand-hover hover:underline transition-colors">
                  {text}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="space-y-20">
          <section id="what-is-a-qr-code-generator" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">What is a QR code generator?</h2>
            <p className="text-theme-body leading-relaxed mb-4">
              A QR code generator (also called a QR code maker or QR code creator) turns information into a square pattern of black and
              white modules that a phone camera can read. You give it a link, some text, a Wi-Fi login, or contact details, and it gives you
              an image you can print or share.
            </p>
            <p className="text-theme-body leading-relaxed mb-4">
              QR stands for ‘Quick Response’. The format was created in 1994 by Denso Wave to track car parts, and it is now an open ISO
              standard. Because it is open, any QR code generator free online can make codes that every phone can read.
            </p>
            <p className="text-theme-body leading-relaxed">
              The generators differ in what happens around the code: whether you need an account, whether the code expires, how much you can
              customise it, and whether your data is sent to someone’s server. Those differences are what this guide is about.
            </p>
          </section>

          <section id="how-qr-codes-work" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">How QR codes work</h2>
            <p className="text-theme-body leading-relaxed mb-4">
              The three large squares in the corners are <em>finder patterns</em>. They tell the scanner where the code is and which way up
              it is. Smaller <em>alignment patterns</em> correct for codes printed on curved or tilted surfaces. Everything else is your
              data, plus extra recovery data.
            </p>
            <p className="text-theme-body leading-relaxed mb-6">
              That recovery data is called <strong className="text-theme-heading font-medium">error correction</strong>, and it is why a QR
              code still works with a scratch, a fold, or a logo in the middle. There are four levels:
            </p>
            <Table headings={["Level", "Data it can recover", "Best for"]} rows={errorLevels} />
            <p className="text-theme-body leading-relaxed">
              Higher levels add more recovery data, which makes the pattern denser. That is the trade-off: more protection, smaller dots. A
              single QR code can hold up to 4,296 letters and numbers or 7,089 digits, but short content gives bigger dots and faster scans.
            </p>
          </section>

          <section id="static-vs-dynamic" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">
              Static vs dynamic QR codes (and why some ‘free’ codes stop working)
            </h2>
            <p className="text-theme-body leading-relaxed mb-4">
              If you have ever printed a QR code that later opened a ‘subscription expired’ page, you have met a dynamic QR code. Many sites
              advertise a free QR code generator, then put a short link to their own server inside the code. When the trial ends, so does
              the code.
            </p>
            <p className="text-theme-body leading-relaxed mb-6">
              A <strong className="text-theme-heading font-medium">static QR code generator</strong> stores your content directly in the
              pattern. Nothing sits in between, so there is nothing to switch off.
            </p>
            <Table headings={["", "Static QR code", "Dynamic QR code"]} rows={staticVsDynamic} />
            <p className="text-theme-body leading-relaxed">
              For most people, static is the better choice. If you want to change the destination later, point the code at a page on your
              own website and change that page. If you want scan counts, add UTM parameters to the link and read the visits in your own
              analytics. You get the benefits of a dynamic code with a{" "}
              <strong className="text-theme-heading font-medium">free QR code generator, no expiration</strong>, and no monthly bill.
            </p>
          </section>

          <section id="features" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">Features to look for in a free QR code generator</h2>
            <p className="text-theme-body leading-relaxed mb-6">
              These are the features that separate a useful QR code maker from a lead-capture form. The{" "}
              <Link to="/qr-code-generator" className={linkClass}>
                SnapBit QR Code Generator
              </Link>{" "}
              includes all of them.
            </p>
            <div className="mb-8">
              <CardGrid items={features} />
            </div>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">What is inside a Wi-Fi or contact QR code?</h3>
            <p className="text-theme-body leading-relaxed mb-4">
              Not every QR code is a link. A Wi-Fi QR code stores the network name, password, and security type in a short text format that
              phones understand:
            </p>
            <pre className="mb-6">
              <code className={codeClass}>{wifiSnippet}</code>
            </pre>
            <p className="text-theme-body leading-relaxed mb-4">
              A contact QR code uses the vCard format, the same one your phone uses to share a contact. This is what a vCard QR code
              generator writes for you:
            </p>
            <pre className="mb-4">
              <code className={codeClass}>{vcardSnippet}</code>
            </pre>
            <p className="text-theme-body leading-relaxed">
              You never need to type these by hand. Fill in the fields and the generator escapes special characters such as semicolons and
              commas so the code reads correctly.
            </p>
          </section>

          <section id="how-to-create" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">How to create a QR code for free, step by step</h2>
            <p className="text-theme-body leading-relaxed mb-8">
              Whether you want to turn a link into a QR code or build a custom QR code with your brand colours, the process is the same and
              takes under a minute.
            </p>
            <div className="mb-8">
              <StepList items={steps} />
            </div>

            <h3 className="text-xl font-semibold text-theme-heading mb-3">Making a stylish, custom QR code</h3>
            <p className="text-theme-body leading-relaxed mb-4">
              A plain black square works, but a pretty QR code that matches your brand gets more scans because it looks intentional. To make
              a custom QR code that stays readable:
            </p>
            <ul className="space-y-2.5 text-theme-body leading-relaxed list-disc pl-5 mb-6">
              <li>
                Use your darkest brand colour for the dots and keep the background white or very light. Pick colours with the{" "}
                <Link to="/color-palette-generator" className={linkClass}>
                  Color Palette Generator
                </Link>
                , which shows WCAG contrast scores.
              </li>
              <li>
                Choose rounded or dot-shaped modules with circle corner eyes for a softer look. This is what most people mean by a circle QR
                code generator: the code itself stays square, but its dots and corners are round.
              </li>
              <li>
                For a QR code with a logo in the middle, use a simple, square logo with a transparent background. Remove a busy background
                first with the{" "}
                <Link to="/image-background-remover" className={linkClass}>
                  Background Remover
                </Link>{" "}
                and square it up with the{" "}
                <Link to="/image-cropper" className={linkClass}>
                  Image Cropper
                </Link>
                .
              </li>
              <li>Download a QR code SVG for print. It is a vector file, so it stays sharp on a business card and on a banner.</li>
            </ul>
            <Link to="/qr-code-generator" className={cn(tc.btnPrimary, "inline-flex items-center gap-2 font-semibold px-6 py-3 group")}>
              Make a custom QR code
              <IconChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </section>

          <section id="where-used" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">Where QR codes are used</h2>
            <p className="text-theme-body leading-relaxed mb-6">
              QR codes work anywhere a person holding a phone needs to get from something physical to something digital. These are the most
              common uses, and the code type to choose for each.
            </p>
            <CardGrid items={useCases} />
          </section>

          <section id="why-convenient" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">Why QR codes are so convenient</h2>
            <p className="text-theme-body leading-relaxed mb-6">
              QR codes have been around since the 1990s, but they only became everyday tools once phone cameras could read them without an
              app. Here is why they stuck.
            </p>
            <CardGrid items={reasons} />
          </section>

          <section id="scannable-tips" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">How to make a scannable QR code every time</h2>
            <p className="text-theme-body leading-relaxed mb-6">
              A QR code that does not scan is worse than no code at all. It wastes the print run and frustrates the person holding the
              phone. Follow these rules and your code will read on the first try.
            </p>
            <div className="mb-6">
              <CardGrid items={scanTips} />
            </div>
            <p className="text-theme-body leading-relaxed">
              SnapBit checks the first two rules and the logo size for you. Each code is decoded in your browser as you design it, and a
              warning appears if it might not scan.
            </p>
          </section>

          <section id="related-tools" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-5">Related free tools</h2>
            <p className="text-theme-body leading-relaxed mb-6">
              A QR code is usually part of something bigger: a business card, a flyer, a slide, or a website. These tools help with the
              rest. They are free, they run in your browser, and they need no upload.
            </p>
            <ul className="space-y-4 text-theme-body leading-relaxed mb-6">
              <li>
                <Link to="/qr-code-generator" className={cn(linkClass, "font-medium")}>
                  QR Code Generator
                </Link>{" "}
                makes static QR codes for links, text, Wi-Fi, email, phone, SMS, and contacts, with colours, shapes, and a logo.
              </li>
              <li>
                <Link to="/image-background-remover" className={cn(linkClass, "font-medium")}>
                  Background Remover
                </Link>{" "}
                gives you a transparent PNG logo that sits cleanly in the middle of a QR code.
              </li>
              <li>
                <Link to="/image-cropper" className={cn(linkClass, "font-medium")}>
                  Image Cropper
                </Link>{" "}
                crops your logo to a square so it fits the centre plate.
              </li>
              <li>
                <Link to="/color-palette-generator" className={cn(linkClass, "font-medium")}>
                  Color Palette Generator
                </Link>{" "}
                builds brand colours and checks their contrast before you use them in a code.
              </li>
              <li>
                <Link to="/favicon-generator" className={cn(linkClass, "font-medium")}>
                  Favicon Generator
                </Link>{" "}
                turns the same logo into browser tab and app icons, so the website your QR code opens looks finished.
              </li>
              <li>
                <Link to="/image-to-pdf" className={cn(linkClass, "font-medium")}>
                  Image to PDF
                </Link>{" "}
                puts your QR code PNGs onto a PDF you can print, such as table cards or event handouts.
              </li>
              <li>
                <Link to="/image-compressor" className={cn(linkClass, "font-medium")}>
                  Image Compressor
                </Link>{" "}
                shrinks a large QR code PNG for a website or email without blurring the dots.
              </li>
              <li>
                <Link to="/image-to-base64" className={cn(linkClass, "font-medium")}>
                  Image to Base64
                </Link>{" "}
                turns a QR code image into a data URI you can paste straight into HTML or an email template.
              </li>
              <li>
                <Link to="/bulk-file-renamer" className={cn(linkClass, "font-medium")}>
                  Bulk File Renamer
                </Link>{" "}
                gives a batch of downloaded QR codes clear names like table-1, table-2, table-3.
              </li>
            </ul>
            <p className="text-theme-body leading-relaxed">
              Want to learn more about tools that keep your files on your device? Read{" "}
              <Link to="/remove-background-from-images-without-uploading" className={linkClass}>
                How to Remove Background from Images Without Uploading
              </Link>{" "}
              or{" "}
              <Link to="/compress-image-for-web-without-quality-loss" className={linkClass}>
                How to Compress Images for Website Without Losing Quality
              </Link>
              . You can also browse all{" "}
              <Link to="/utility-tools" className={linkClass}>
                utility tools
              </Link>
              .
            </p>
          </section>

          <section id="faqs" className="scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-bold text-theme-heading mb-8">Frequently asked questions</h2>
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
              A good QR code generator is free, needs no sign-up, and makes static codes that never expire. It lets you add colours, shapes,
              and a logo, and it checks that the result still scans. Download SVG for print and PNG for screens, leave a quiet zone, keep
              the contrast high, and test with a real phone.
            </p>
            <p className="text-theme-body leading-relaxed mb-8">
              From restaurant menus and business cards to guest Wi-Fi and Google Forms, a QR code is the quickest way to move someone from a
              printed page to the right place on their phone.
            </p>
            <div className="p-6 bg-brand-primary/10 border border-brand-primary/30 rounded-lg text-center">
              <h2 className="text-lg sm:text-xl font-bold text-theme-heading mb-3">Create a free QR code in seconds</h2>
              <p className="text-theme-muted mb-5 text-sm max-w-lg mx-auto leading-relaxed">
                Links, Wi-Fi, contacts, and text. Add your logo and colours, then download PNG or SVG. No sign-up, no expiry, no upload.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/qr-code-generator" className={cn(tc.btnPrimary, "inline-flex items-center gap-2 font-semibold px-6 py-3")}>
                  Open QR Code Generator
                </Link>
                <Link to="/utility-tools" className={cn(tc.btnSecondary, "inline-flex items-center gap-2 font-semibold px-6 py-3")}>
                  All utility tools
                </Link>
              </div>
            </div>
          </section>

          <aside className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 bg-theme-surface border border-theme-border rounded-lg">
            <div>
              <p className="font-semibold text-theme-heading mb-1">Found this guide useful?</p>
              <p className="text-sm text-theme-muted">Share it with someone who could use it, or copy the link for later.</p>
            </div>
            <ShareArticle title={TITLE} description={DESCRIPTION} path={PATH} label="Share article" className="shrink-0 self-start sm:self-auto" />
          </aside>
        </article>

        <div className="mt-20">
          <RelatedTools currentToolSlug="qr-code-generator" category="Utility" maxTools={6} />
        </div>
      </div>
    </div>
  );
}

import { IconInfinity, IconLock, IconScan } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";

import { QrCodeGeneratorTool } from "@/components/QrCodeGeneratorTool";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import ToolInfo from "@/components/ToolInfo";
import { toolContent } from "@/data/toolContent";
import { getSeoMetadata } from "@/lib/seo";

const faqs = [
  {
    question: "Do these QR codes expire?",
    answer:
      "No. They are static QR codes: your link or text is stored inside the code itself, not on our server. Nothing can be switched off later, so the code keeps working for as long as the content it points to exists.",
  },
  {
    question: "Is this QR code generator really free?",
    answer: "Yes. There is no sign-up, no watermark, no scan limit, and no paid tier. Download as many PNG and SVG codes as you like.",
  },
  {
    question: "Can I add a logo to my QR code?",
    answer:
      "Yes. Add a logo and it is placed in the centre. Error correction switches to the highest level (H) so the code can still be read with part of it covered. Keep the logo at the default size or smaller for the most reliable scans.",
  },
  {
    question: "How do I make a Wi-Fi QR code?",
    answer:
      "Choose the Wi-Fi tab, enter the network name and password, and pick the security type (WPA for almost all modern routers). Guests point their phone camera at the code and tap to join. The password never leaves your browser.",
  },
  {
    question: "Should I download PNG or SVG?",
    answer:
      "Use SVG for print, such as flyers, menus, posters, and packaging, because it stays sharp at any size. Use PNG for websites, slides, documents, and social posts. Choose 1024px or larger if you are unsure.",
  },
  {
    question: "Why won't my QR code scan?",
    answer:
      "The usual causes are low contrast, light dots on a dark background, a logo that is too large, or too much content. The generator checks every code by decoding it in your browser and warns you about these problems. Also leave a blank border (the quiet zone) around the code when you print it.",
  },
  {
    question: "How big should a printed QR code be?",
    answer:
      "A good rule is a width of at least one tenth of the scanning distance. A code scanned from 30 cm away should be at least 3 cm wide. Codes with more content have smaller dots, so print them larger.",
  },
  {
    question: "Can I track scans or change the link later?",
    answer:
      "Not with a static code. Tracking and editing need a 'dynamic' code that sends every scan through someone's server, which is why those services charge monthly and stop working when you cancel. If you need analytics, encode a link with UTM parameters and read the visits in your own analytics.",
  },
];

export const Route = createFileRoute("/_wrap/qr-code-generator")({
  head: () =>
    getSeoMetadata({
      title: "Free QR Code Generator – No Sign-Up, Never Expires",
      description:
        "Make QR codes for links, Wi-Fi, contacts, email, phone, and SMS. Add a logo, pick colors and dot styles, and download PNG or SVG. Free, private, no expiry.",
      keywords: [
        "qr code generator",
        "free qr code generator",
        "qr code generator no sign up",
        "qr code that never expires",
        "qr code with logo",
        "wifi qr code generator",
        "vcard qr code",
        "contact qr code",
        "qr code svg",
        "custom qr code",
        "qr code maker",
        "static qr code",
      ],
      url: "/qr-code-generator",
      type: "software",
      faqs,
    }),
  component: RouteComponent,
});

function RouteComponent() {
  const content = toolContent["qr-code-generator"];
  return (
    <div className="bg-theme-page theme-page-gradient py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        <div className="min-h-screen flex flex-col items-center justify-center">
          <div className="w-full max-w-5xl mt-6 mb-12 text-center mx-auto">
            <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">QR Code Generator</h1>
          </div>

          <QrCodeGeneratorTool />
        </div>
        <ToolContentDisplay title={content.title} intro={content.intro} benefits={content.benefits} useCases={content.useCases} />

        <ToolInfo
          title="QR Code Generator"
          description="SnapBit's QR Code Generator makes static QR codes for links, Wi-Fi, contacts, and more, with your colors and logo. Codes are drawn in your browser and checked before you download them."
          features={[
            {
              title: "Never expires",
              description: "Static codes hold your content directly. No account, no subscription, nothing to switch off.",
              icon: IconInfinity,
            },
            {
              title: "Checked before you download",
              description:
                "Every code is decoded in your browser to confirm it reads back correctly, with warnings for low contrast or busy designs.",
              icon: IconScan,
            },
            {
              title: "Private by design",
              description: "Your links, Wi-Fi passwords, and contact details never leave your device.",
              icon: IconLock,
            },
          ]}
          steps={[
            { title: "Choose a type", description: "Link, text, Wi-Fi, email, phone, SMS, or contact card." },
            { title: "Enter the details", description: "The preview updates as you type." },
            { title: "Style it", description: "Pick colors, dot and corner shapes, and add a logo if you want one." },
            { title: "Download", description: "Save a PNG for screens or an SVG for print, then test it with your phone." },
          ]}
          faqs={faqs}
        />
      </div>

      <RelatedTools currentToolSlug="qr-code-generator" category="Utility" />
    </div>
  );
}

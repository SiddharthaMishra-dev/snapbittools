import { createFileRoute } from "@tanstack/react-router";
import { IconAdjustmentsHorizontal, IconBraces, IconPhoto, IconShieldLock } from "@tabler/icons-react";

import { CurlRunnerTool } from "@/components/CurlRunnerTool";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import ToolInfo from "@/components/ToolInfo";
import { toolContent } from "@/data/toolContent";
import { getSeoMetadata } from "@/lib/seo";

const faqs = [
  {
    question: "Does SnapBit see my API keys or responses?",
    answer:
      "No. The request is sent by your browser straight to the API in the URL. SnapBit has no proxy in between, so tokens, request bodies, and responses are not uploaded or logged.",
  },
  {
    question: "Why does a request that works in my terminal fail here?",
    answer:
      "Browsers enforce CORS. The API must reply with an Access-Control-Allow-Origin header that allows this page, or the browser hides the response. Many public APIs allow it. Internal APIs and some private ones don't, and the terminal cURL is the right tool for those.",
  },
  {
    question: "Why were some of my headers not sent?",
    answer:
      "Browsers don't let web pages set certain headers, such as Cookie, Host, User-Agent, Origin, and Referer. The tool marks those headers and leaves them out. Turn on Include browser cookies to send the cookies your browser already has for that site.",
  },
  {
    question: "Can it handle images, PDFs, and other files?",
    answer:
      "Yes. Images, audio, video, and PDFs are previewed in the page. Any binary response can be downloaded with the right file name, copied as a Base64 data URL, or inspected as a hex dump. Images can also be copied to the clipboard.",
  },
  {
    question: "Which cURL options are supported?",
    answer:
      "The common ones: -X, -H, -d, --data-raw, --data-binary, --data-urlencode, --json, -F, -u, -b, -A, -G, -I, and --url, including quoted values, line continuations, and grouped short flags like -sSL. Options that only make sense in a terminal, such as -o or -k, are listed as ignored.",
  },
];

export const Route = createFileRoute("/_wrap/curl-runner")({
  head: () =>
    getSeoMetadata({
      title: "Run cURL Online – Test API Requests in Your Browser",
      description:
        "Paste a cURL command, edit the URL, headers, and body, and run it in your browser. See JSON pretty-printed, preview images and files, and copy the response.",
      keywords: ["run curl online", "curl online", "curl to json", "test api online", "online api client", "curl command runner"],
      url: "/curl-runner",
      type: "software",
      faqs,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Data tools", path: "/data-tools" },
        { name: "cURL Runner", path: "/curl-runner" },
      ],
    }),
  component: CurlRunnerPage,
});

function CurlRunnerPage() {
  return (
    <div className="bg-theme-page theme-page-gradient py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        <div className="min-h-screen flex flex-col items-center">
          <div className="w-full max-w-5xl mt-6 mb-10 text-center mx-auto">
            <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">cURL Runner</h1>
            <p className="text-md text-theme-body">Paste a cURL command, change anything, and see the response.</p>
          </div>

          <CurlRunnerTool />
        </div>

        <ToolContentDisplay
          title={toolContent["curl-runner"].title}
          intro={toolContent["curl-runner"].intro}
          benefits={toolContent["curl-runner"].benefits}
          useCases={toolContent["curl-runner"].useCases}
        />

        <ToolInfo
          title="Run cURL commands without a terminal"
          description="Turn a cURL command from API docs or your browser's dev tools into an editable request, send it, and read the response."
          features={[
            {
              title: "Edit every part",
              description: "Method, URL, query parameters, headers, and the body are all editable after you paste.",
              icon: IconAdjustmentsHorizontal,
            },
            {
              title: "Readable JSON",
              description: "JSON responses are pretty-printed with colours. Switch to the raw body any time.",
              icon: IconBraces,
            },
            {
              title: "Files and blobs",
              description: "Preview images, audio, video, and PDFs. Download or copy any binary response as Base64.",
              icon: IconPhoto,
            },
            {
              title: "No proxy",
              description: "Requests go from your browser to the API. SnapBit never sees your tokens.",
              icon: IconShieldLock,
            },
          ]}
          steps={[
            { title: "Paste", description: "Paste a cURL command, or pick a sample." },
            { title: "Adjust", description: "Change parameters, headers, or the body in the editor." },
            { title: "Send", description: "Press Send and read the status, timing, headers, and body." },
            { title: "Copy", description: "Copy the response, download it, or copy the edited cURL command." },
          ]}
          privacyInfo="Requests are sent from your browser directly to the API you enter. Nothing passes through or is stored on SnapBit servers."
          faqs={faqs}
        />

        <RelatedTools currentToolSlug="curl-runner" category="Data" />
      </div>
    </div>
  );
}

import { IconBolt, IconCheck, IconCopy, IconFileCode, IconLock } from "@tabler/icons-react";
import { useCallback, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileDropzone } from "@/components/FileDropzone";
import ToolInfo from "@/components/ToolInfo";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import { toolContent } from "@/data/toolContent";

import { reportProcessedFiles } from "@/lib/reportProcessed";
import { getSeoMetadata } from "@/lib/seo";

const faqs = [
  {
    question: "Is it safe to convert my images to Base64 here?",
    answer:
      "Yes, absolutely! The conversion happens entirely in your browser using JavaScript. Your images are never uploaded to our servers, ensuring 100% privacy and security.",
  },
  {
    question: "What is a Base64 string used for?",
    answer:
      "Base64 strings (Data URIs) are used to embed images directly into HTML, CSS, or JSON. This can reduce the number of HTTP requests a browser needs to make, which is great for small icons or critical UI elements.",
  },
  {
    question: "Are there any size limits for the images?",
    answer:
      "Technically, no. However, since the string is stored in memory, extremely large images might slow down your browser. We recommend using this tool for images under 1MB for the best experience.",
  },
  {
    question: "Which image formats are supported?",
    answer: "The tool supports all common web formats including PNG, JPG, WebP, SVG, and GIF.",
  },
];

export const Route = createFileRoute("/_wrap/image-to-base64")({
  head: () =>
    getSeoMetadata({
      title: "Image to Base64 Converter – Free & Private",
      description:
        "Convert images to Base64 instantly in your browser. No uploads, no tracking. Free, fast, and private for developers and designers.",
      keywords: [
        "jpg to base64",
        "png to base64",
        "webp to base64",
        "avif to base64",
        "image to base64 converter",
        "photo to base64",
        "picture to base64",
        "convert image to base64",
        "base64 encoding for images",
        "image data uri encoder",
        "image url to base64",
        "base64 image generator",
        "image to base64 online",
        "offline image to base64 converter",
        "compress image to base64",
        "optimize image to base64",
        "fast image to base64 converter",
        "secure image to base64 converter",
      ],
      url: "/image-to-base64",
      type: "software",
      faqs,
    }),
  component: RouteComponent,
});

function RouteComponent() {
  const [base64Result, setBase64Result] = useState<string>("");
  const [copySuccess, setCopySuccess] = useState(false);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setBase64Result(result);
      setCopySuccess(false);
      reportProcessedFiles("image-to-base64", 1);
    };
    reader.readAsDataURL(file);
  }, []);

  const processFiles = useCallback(
    (files: FileList | File[]) => {
      const first = Array.from(files)[0];
      if (first) processFile(first);
    },
    [processFile],
  );

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(base64Result);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <div className="bg-theme-page theme-page-gradient  py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        {/* <Breadcrumbs /> */}
        <div className="min-h-screen flex flex-col items-center justify-center">
          <div className="w-full max-w-5xl mt-6  mb-12 text-center mx-auto">
            <div className="text-center">
              <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">
                Image to Base64 Converter
              </h1>
              {/* <p className="text-md text-theme-muted">Convert images to Base64 instantly. 100% private—no uploads, ever.</p> */}
            </div>
          </div>

          <div className="w-full max-w-5xl flex-1 flex flex-col items-center  mx-auto">
            <div className="rounded-xl shadow-lg mb-6 w-full max-w-5xl border border-theme-border bg-theme-surface px-0 py-4 sm:p-8">
              <FileDropzone
                title="Upload image"
                description="Drag and drop a photo here, or choose a file to convert to Base64."
                buttonLabel="Select Image"
                accept="image/*"
                onFiles={processFiles}
              />
            </div>

            {base64Result && (
              <div className="bg-theme-surface-muted w-full max-w-4xl rounded-xl shadow-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-theme-heading">Base64 Data URI</h3>
                  <button
                    onClick={copyToClipboard}
                    className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 cursor-pointer ${
                      copySuccess
                        ? "bg-linear-to-b from-green-800 to-green-700 ring-2 ring-green-800/80 shadow-lg text-green-200"
                        : "bg-linear-to-b from-blue-700 to-blue-600 ring-2 ring-blue-700/80 shadow-lg hover:from-blue-800 hover:to-blue-700 hover:shadow-xl text-blue-100"
                    }`}
                  >
                    {copySuccess ? (
                      <span className="flex items-center space-x-2">
                        <IconCheck className="h-4 w-4" />
                        <span>Copied!</span>
                      </span>
                    ) : (
                      <span className="flex items-center space-x-2">
                        <IconCopy className="h-4 w-4" />
                        <span>Copy</span>
                      </span>
                    )}
                  </button>
                </div>
                <textarea
                  value={base64Result}
                  readOnly
                  rows={8}
                  className="w-full p-4 border border-gray-600 rounded-lg bg-theme-surface-muted text-theme-heading font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Base64 data will appear here..."
                />
                <p className="text-sm text-theme-muted mt-2">Data size: {new Blob([base64Result]).size.toLocaleString()} bytes</p>
              </div>
            )}

            <div className="text-center mt-2">
              <p className="text-theme-muted text-xs">
                <sup>*</sup>All major formats supported: JPG, PNG, GIF, SVG, WebP & more.
              </p>
            </div>
          </div>
        </div>

        <ToolContentDisplay
          title={toolContent["image-to-base64"].title}
          intro={toolContent["image-to-base64"].intro}
          benefits={toolContent["image-to-base64"].benefits}
          useCases={toolContent["image-to-base64"].useCases}
        />

        <ToolInfo
          title="Image to Base64"
          description="Convert any image file into a Base64 encoded string effortlessly. Base64 encoding is widely used for embedding images directly into HTML, CSS, or JSON, reducing the number of HTTP requests and improving load times for small assets."
          features={[
            {
              title: "100% Private",
              description: "All conversions happen locally in your browser. Your images are never uploaded to any server.",
              icon: IconLock,
            },
            {
              title: "Instant Results",
              description: "Get your Base64 string immediately after dropping your image. No waiting for server processing.",
              icon: IconBolt,
            },
            {
              title: "Format Agnostic",
              description: "Supports JPG, PNG, WebP, SVG, and GIF. Generates standard Data URIs compatible with all modern browsers.",
              icon: IconFileCode,
            },
          ]}
          steps={[
            {
              title: "Select Image",
              description: "Drag and drop your image or click the select button to choose a file from your device.",
            },
            {
              title: "Auto-Conversion",
              description: "The tool automatically processes your image and generates the Base64 Data URI.",
            },
            {
              title: "Copy Result",
              description: "Click the copy button to save the Base64 string to your clipboard for use in your code.",
            },
            {
              title: "Use in Code",
              description: "Paste the string into your HTML src, CSS url(), or JSON data as needed.",
            },
          ]}
          faqs={faqs}
        />

        <RelatedTools currentToolSlug="image-to-base64" category="Images" />
      </div>
    </div>
  );
}

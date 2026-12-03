import { IconArrowsSort, IconLock, IconStack2 } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";

import { MergePdfTool } from "@/components/MergePdfTool";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import ToolInfo from "@/components/ToolInfo";
import { toolContent } from "@/data/toolContent";
import { getSeoMetadata } from "@/lib/seo";

const faqs = [
  {
    question: "How does Merge PDF work?",
    answer:
      "SnapBit copies the pages from each PDF you add, in the order you set, into one new PDF. The work happens in your browser. The file is not uploaded.",
  },
  {
    question: "Will the text stay selectable?",
    answer:
      "Yes. Pages are copied, not photographed. Selectable text, images, and the original page size stay in the merged file. Password-protected PDFs are not supported.",
  },
  {
    question: "Can I choose the order?",
    answer: "Drag the files into the order you want before merging. The first file in the list becomes the start of the new PDF.",
  },
  {
    question: "Can I merge only some pages from each PDF?",
    answer:
      "Yes. After adding your PDFs, switch to Pick pages. Every page appears as a thumbnail. Click a page to include or leave it out, delete pages you do not need, and drag pages from different files into any order. Only the selected pages go into the merged PDF.",
  },
  {
    question: "Can I see a page up close before merging?",
    answer:
      "Yes. In Pick pages, use the eye button on a thumbnail to open a large preview. Move through pages with the arrow keys and include or exclude the page from there.",
  },
  {
    question: "Is my PDF uploaded anywhere?",
    answer: "No. Merging runs on your device. Nothing is sent to SnapBit servers.",
  },
];

export const Route = createFileRoute("/_wrap/merge-pdf")({
  head: () =>
    getSeoMetadata({
      title: "Merge PDF - Combine PDFs Online Free (No Upload)",
      description:
        "Merge PDF files free in your browser. Combine whole files or pick, reorder, and delete pages with thumbnails. Private — no uploads, no signup.",
      keywords: [
        "merge pdf",
        "combine pdf",
        "merge pdf online",
        "merge pdf free",
        "combine pdf files",
        "merge pdf no upload",
        "merge pdf pages",
        "combine pages from multiple pdfs",
        "select pages to merge pdf",
        "join pdf",
        "private pdf merge",
        "snapbittools merge pdf",
      ],
      url: "/merge-pdf",
      type: "software",
      faqs,
    }),
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="bg-theme-page theme-page-gradient py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        <div className="min-h-screen flex flex-col items-center justify-center">
          <div className="w-full max-w-5xl mt-6 mb-12 text-center mx-auto">
            <div className="text-center">
              <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">Merge PDF</h1>
            </div>
          </div>

          <MergePdfTool />
        </div>
        <ToolContentDisplay
          title={toolContent["merge-pdf"].title}
          intro={toolContent["merge-pdf"].intro}
          benefits={toolContent["merge-pdf"].benefits}
          useCases={toolContent["merge-pdf"].useCases}
        />

        <ToolInfo
          title="Merge PDF"
          description="Combine PDFs into one document on your device. Merge whole files, or pick the exact pages you want from each PDF, put them in any order, and download a single PDF with the original pages intact."
          features={[
            {
              title: "Private by Default",
              description: "Merging runs in your browser. No account and no upload.",
              icon: IconLock,
            },
            {
              title: "Pick Any Pages",
              description: "See every page as a thumbnail. Keep the pages you need from each PDF and drag them into any order.",
              icon: IconArrowsSort,
            },
            {
              title: "Real PDF Pages",
              description: "Pages are copied, so text stays selectable and images stay sharp.",
              icon: IconStack2,
            },
          ]}
          steps={[
            { title: "Add PDFs", description: "Drop your PDF files, or pick them from your device." },
            {
              title: "Choose files or pages",
              description: "Drag whole files into order, or switch to Pick pages to select, reorder, and delete individual pages.",
            },
            { title: "Merge", description: "SnapBit copies the pages you chose into one new PDF on your device." },
            { title: "Download", description: "Save the combined PDF when merging finishes." },
          ]}
          faqs={faqs}
        />
      </div>

      <RelatedTools currentToolSlug="merge-pdf" category="PDF" />
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { IconArrowsExchange, IconCopy, IconTrash, IconColumns, IconLayoutList, IconBolt, IconLock, IconSearch } from "@tabler/icons-react";

import ToolInfo from "@/components/ToolInfo";
import RelatedTools from "@/components/RelatedTools";
import ToolContentDisplay from "@/components/ToolContentDisplay";
import { toolContent } from "@/data/toolContent";
import { getSeoMetadata } from "@/lib/seo";
import { computeDiff, DiffLine } from "@/lib/diffFn";
import { themeClasses as tc } from "@/lib/theme-classes";
import { cn } from "@/lib/utils";
import Breadcrumbs from "@/components/Breadcrumbs";

const faqs = [
  {
    question: "How does the diff checker work?",
    answer:
      "Our diff checker uses a line-based comparison algorithm to identify additions, deletions, and common parts between two text inputs. It then visualizes these differences side-by-side or in a unified view.",
  },
  {
    question: "Is my data safe when comparing files?",
    answer:
      "Absolutely. Like all our tools, the Diff Checker runs 100% in your browser. Your text is never sent to any server, ensuring complete privacy for your sensitive data or code.",
  },
  {
    question: "Can I compare large files?",
    answer:
      "Yes, the tool is optimized for performance. However, extremely large files (many megabytes) might experience some lag due to the browser's processing limits. For most code and document comparisons, it works instantly.",
  },
  {
    question: "What formats does it support?",
    answer:
      "The tool supports any plain text input. You can paste code, JSON, configuration files, or simple text documents to see the differences.",
  },
];

export const Route = createFileRoute("/_wrap/diff-checker")({
  head: () =>
    getSeoMetadata({
      title: "Diff Checker | Compare Text Online | SnapBit Tools",
      description:
        "Easily compare two text files or code snippets side-by-side. 100% private, browser-based diff tool with support for additions and deletions.",
      keywords: ["diff checker", "text comparison", "compare code online", "online diff tool", "file comparison"],
      url: "/diff-checker",
      type: "software",
      faqs,
    }),
  component: RouteComponent,
});

function RouteComponent() {
  const [oldText, setOldText] = useState("");
  const [newText, setNewText] = useState("");
  const [viewMode, setViewMode] = useState<"split" | "unified">("split");
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  const diffResult = useMemo(() => computeDiff(oldText, newText), [oldText, newText]);

  const handleClear = () => {
    setOldText("");
    setNewText("");
  };

  const handleSwap = () => {
    setOldText(newText);
    setNewText(oldText);
  };

  const handleCopyResult = () => {
    const textToCopy = diffResult
      .map((line) => {
        const prefix = line.type === "added" ? "+ " : line.type === "removed" ? "- " : "  ";
        return prefix + line.value;
      })
      .join("\n");

    navigator.clipboard.writeText(textToCopy);
    setCopyStatus("Copied!");
    setTimeout(() => setCopyStatus(null), 2000);
  };

  return (
    <div className="bg-theme-page theme-page-gradient py-2 px-4 flex flex-col items-center">
      <div className="w-full max-w-7xl flex-1 flex flex-col mx-auto">
        <div className="min-h-screen flex flex-col items-center justify-center">
          {/* <Breadcrumbs /> */}
          <div className="w-full max-w-5xl flex-1 flex flex-col items-center  mx-auto">
            <div className="w-full max-w-5xl mt-6 mb-12 text-center mx-auto">
              <div className="text-center">
                <h1 className="text-2xl sm:text-5xl font-bold text-theme-heading mb-2 tracking-tight text-shadow-sm">Diff Checker</h1>
                {/* <p className="text-md text-theme-body max-w-2xl mx-auto">
            Pinpoint changes between two text versions instantly. Private, secure, and processing entirely in your browser.
          </p> */}
              </div>
            </div>

            {/* Action Bar */}
            <div className="rounded-xl shadow-lg mb-6 w-full flex items-center justify-center md:justify-between flex-wrap gap-4 max-w-5xl border border-theme-border bg-theme-surface px-0 py-4 sm:p-8">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setViewMode("split")}
                  className={cn(
                    "flex items-center space-x-2 px-4 py-2 rounded-lg transition-all",
                    viewMode === "split" ? tc.toggleActive : tc.toggleInactive,
                  )}
                >
                  <IconColumns className="w-4 h-4" />
                  <span className="text-sm font-medium">Split View</span>
                </button>
                <button
                  onClick={() => setViewMode("unified")}
                  className={cn(
                    "flex items-center space-x-2 px-4 py-2 rounded-lg transition-all",
                    viewMode === "unified" ? tc.toggleActive : tc.toggleInactive,
                  )}
                >
                  <IconLayoutList className="w-4 h-4" />
                  <span className="text-sm font-medium">Unified View</span>
                </button>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={handleSwap}
                  title="Swap Inputs"
                  className={cn(tc.toggleInactive, "p-2 rounded-lg hover:text-brand-primary")}
                >
                  <IconArrowsExchange className="w-5 h-5" />
                </button>
                <button onClick={handleClear} title="Clear All" className={cn(tc.btnDanger, "p-2")}>
                  <IconTrash className="w-5 h-5" />
                </button>
                <button onClick={handleCopyResult} disabled={diffResult.length === 0} className={cn(tc.btnSecondary, "px-4 py-2 text-sm")}>
                  <IconCopy className="w-4 h-4" />
                  <span>{copyStatus || "Copy Diff"}</span>
                </button>
              </div>
            </div>

            {/* Input Areas */}
            <div className="grid w-full max-w-5xl grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-theme-muted ml-1 uppercase tracking-wider">Original Text (Old)</label>
                <textarea
                  placeholder="Paste your original text here..."
                  className={cn(tc.field, "w-full h-64 p-4 font-mono text-sm leading-relaxed")}
                  value={oldText}
                  onChange={(e) => setOldText(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-theme-muted ml-1 uppercase tracking-wider">Changed Text (New)</label>
                <textarea
                  placeholder="Paste your modified text here..."
                  className={cn(tc.field, "w-full h-64 p-4 font-mono text-sm leading-relaxed")}
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                />
              </div>
            </div>

            {/* Diff Visualization */}
            <div className="rounded-xl shadow-lg mb-12 w-full max-w-5xl border border-theme-border bg-theme-surface overflow-hidden">
              <div className="bg-theme-surface-muted/50 px-6 py-3 border-b border-theme-border flex items-center justify-between">
                <h2 className="text-sm font-semibold text-theme-muted uppercase tracking-widest">Comparison Results</h2>
                {diffResult.length > 0 && (
                  <div className="flex items-center space-x-4 text-xs">
                    <span className="flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full bg-green-500/50"></span>
                      <span className="text-theme-muted">{diffResult.filter((l) => l.type === "added").length} added</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full bg-red-500/50"></span>
                      <span className="text-theme-muted">{diffResult.filter((l) => l.type === "removed").length} removed</span>
                    </span>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                {viewMode === "split" ? <SplitView diff={diffResult} /> : <UnifiedView diff={diffResult} />}
              </div>
            </div>
          </div>
        </div>
        <ToolContentDisplay
          title={toolContent["diff-checker"].title}
          intro={toolContent["diff-checker"].intro}
          benefits={toolContent["diff-checker"].benefits}
          useCases={toolContent["diff-checker"].useCases}
        />

        <ToolInfo
          title="Diff Checker"
          description="Identify exactly what changed between two text snippets. Whether you are comparing code versions, document revisions, or just checking for minor edits, our Diff Checker provides a clear, highlighted visualization of all additions and deletions."
          features={[
            {
              title: "Smart Alignment",
              description: "Our algorithm detects shifts and modifications, keeping unchanged parts aligned for easier reading.",
              icon: IconBolt,
            },
            {
              title: "Two View Modes",
              description: "Switch between Side-by-Side (Split) view for detailed comparison or Unified view for a linear flow.",
              icon: IconSearch,
            },
            {
              title: "Privacy First",
              description: "All text processing happens in your browser. Your data is never uploaded or tracked.",
              icon: IconLock,
            },
          ]}
          steps={[
            {
              title: "Input Text",
              description: "Paste your original text in the left panel and the modified version in the right.",
            },
            {
              title: "Choose View",
              description: "Toggle between Split and Unified views based on your preference.",
            },
            {
              title: "Review Changes",
              description: "Look for green highlights for additions and red for deletions.",
            },
            {
              title: "Export Result",
              description: "Use the copy button to grab a formatted version of the differences.",
            },
          ]}
          faqs={faqs}
        />
      </div>

      <RelatedTools currentToolSlug="diff-checker" category="Utility" />
    </div>
  );
}

function SplitView({ diff }: { diff: DiffLine[] }) {
  if (diff.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="grid grid-cols-2 divide-x divide-theme-border min-w-[800px]">
      <div className="font-mono text-sm">
        {diff.map((line, idx) => (
          <div
            key={`left-${idx}`}
            className={cn(
              "flex items-start py-0.5 px-4 min-h-[24px]",
              line.type === "removed" ? tc.diffRemoved : line.type === "added" ? "invisible pointer-events-none" : "text-theme-muted",
            )}
          >
            <span className="w-8 flex-shrink-0 text-theme-body select-none text-right mr-4 leading-6">{line.oldLineNumber || ""}</span>
            <span className="flex-1 whitespace-pre-wrap break-all leading-6">{line.type === "added" ? "" : line.value}</span>
          </div>
        ))}
      </div>

      {/* Right Panel (New) */}
      <div className="font-mono text-sm">
        {diff.map((line, idx) => (
          <div
            key={`right-${idx}`}
            className={cn(
              "flex items-start py-0.5 px-4 min-h-[24px] border-l border-theme-border",
              line.type === "added" ? tc.diffAdded : line.type === "removed" ? "invisible pointer-events-none" : "text-theme-muted",
            )}
          >
            <span className="w-8 flex-shrink-0 text-theme-body select-none text-right mr-4 leading-6">{line.newLineNumber || ""}</span>
            <span className="flex-1 whitespace-pre-wrap break-all leading-6">{line.type === "removed" ? "" : line.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function UnifiedView({ diff }: { diff: DiffLine[] }) {
  if (diff.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="font-mono text-sm bg-theme-surface min-w-[600px]">
      {diff.map((line, idx) => (
        <div
          key={`unified-${idx}`}
          className={cn(
            "flex items-start px-4 py-0.5",
            line.type === "added" ? tc.diffAdded : line.type === "removed" ? tc.diffRemoved : "text-theme-muted",
          )}
        >
          <div className="flex w-16 flex-shrink-0 select-none text-right mr-4 space-x-2 text-theme-body">
            <span className="w-7">{line.oldLineNumber || ""}</span>
            <span className="w-7">{line.newLineNumber || ""}</span>
          </div>
          <span className="w-4 flex-shrink-0 select-none text-theme-muted">
            {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
          </span>
          <span className="flex-1 whitespace-pre-wrap break-all">{line.value}</span>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center p-20 text-theme-muted">
      <div className="bg-theme-surface-muted p-4 rounded-full mb-4">
        <IconSearch className="w-8 h-8 opacity-20" />
      </div>
      <p className="text-sm font-medium">Enter text above to see the comparison</p>
    </div>
  );
}

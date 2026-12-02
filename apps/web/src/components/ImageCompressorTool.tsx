import { IconChevronDown, IconCircleX, IconDownload } from "@tabler/icons-react";
import JSZip from "jszip";
import { useEffect, useRef, useState } from "react";

import { FileDropzone } from "@/components/FileDropzone";
import { mimeTypeToExtension } from "@/lib/imageCompress";
import { reportProcessedFiles } from "@/lib/reportProcessed";
import ImageCompressorWorker from "../workers/imageCompressor.worker.ts?worker";

interface CompressedFile {
  id: string;
  name: string;
  originalSize: number;
  compressedSize?: number;
  originalFile: File;
  compressedBlob?: Blob;
  status: "ready" | "compressing" | "completed" | "error";
  downloadUrl?: string;
  compressionRatio?: number;
  error?: string;
  ext: string;
  mimeType: string;
  outputMimeType?: string;
  preview: string;
}

export function ImageCompressorTool() {
  const [files, setFiles] = useState<CompressedFile[]>([]);
  const [quality, setQuality] = useState(0.8);
  // High defaults so images are not silently downscaled (dimension controls are hidden).
  const [maxWidth, setMaxWidth] = useState(16384);
  const [maxHeight, setMaxHeight] = useState(16384);
  const [isCompressing, setIsCompressing] = useState(false);
  const [preserveFormat, setPreserveFormat] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const processFiles = (selectedFiles: FileList | File[]) => {
    const imageFiles = Array.from(selectedFiles).filter((file) => file.type.startsWith("image/"));

    if (imageFiles.length === 0) {
      alert("Please select valid image files");
      return;
    }

    const filesObj: CompressedFile[] = imageFiles.map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      name: file.name,
      originalSize: file.size,
      originalFile: file,
      status: "ready",
      ext: file.name.split(".").pop()?.toLowerCase() || "jpg",
      mimeType: file.type,
      preview: URL.createObjectURL(file),
    }));

    setFiles(filesObj);
  };

  const compressImage = async (fileObj: CompressedFile): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        reject(new Error("Worker not initialized"));
        return;
      }

      const handleMessage = (event: MessageEvent) => {
        const data = event.data;
        if (data.requestId === fileObj.id) {
          if (data.error) {
            workerRef.current?.removeEventListener("message", handleMessage);
            reject(new Error(data.error));
          } else {
            const downloadUrl = URL.createObjectURL(data.blob);
            const outputMimeType = data.outputMimeType || fileObj.mimeType;
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileObj.id
                  ? {
                      ...f,
                      status: "completed",
                      compressedSize: data.compressedSize,
                      compressedBlob: data.blob,
                      downloadUrl: downloadUrl,
                      compressionRatio: data.compressionRatio,
                      outputMimeType,
                      ext: mimeTypeToExtension(outputMimeType),
                    }
                  : f,
              ),
            );
            workerRef.current?.removeEventListener("message", handleMessage);
            resolve();
          }
        }
      };

      workerRef.current.addEventListener("message", handleMessage);

      // Read file as ArrayBuffer and send to worker
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer && workerRef.current) {
          workerRef.current.postMessage({
            requestId: fileObj.id,
            imageData: reader.result,
            fileName: fileObj.name,
            quality: quality,
            maxWidth: maxWidth,
            maxHeight: maxHeight,
            originalSize: fileObj.originalSize,
            mimeType: fileObj.mimeType,
            preserveFormat: preserveFormat,
          });
        }
      };
      reader.onerror = () => {
        reject(new Error("Failed to read file"));
      };
      reader.readAsArrayBuffer(fileObj.originalFile);
    });
  };

  const compressAll = async (filesToCompress: CompressedFile[]) => {
    if (filesToCompress.length === 0) return;

    setIsCompressing(true);
    let completed = 0;

    for (const fileObj of filesToCompress) {
      try {
        setFiles((prev) => prev.map((f) => (f.id === fileObj.id ? { ...f, status: "compressing" } : f)));
        await compressImage(fileObj);
        completed += 1;
      } catch (error) {
        setFiles((prev) => prev.map((f) => (f.id === fileObj.id ? { ...f, status: "error", error: (error as Error).message } : f)));
      }
    }

    reportProcessedFiles("image-compressor", completed);
    setIsCompressing(false);
  };

  const downloadFile = (fileObj: CompressedFile) => {
    if (!fileObj.downloadUrl) return;

    const link = document.createElement("a");
    link.href = fileObj.downloadUrl;

    const originalName = fileObj.name.replace(/\.[^/.]+$/, "");
    const extension = fileObj.ext || mimeTypeToExtension(fileObj.outputMimeType || (preserveFormat ? fileObj.mimeType : "image/jpeg"));
    link.download = `compressed_${originalName}.${extension}`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllAsZip = async () => {
    const completedFiles = files.filter((f) => f.status === "completed" && f.compressedBlob);

    if (completedFiles.length === 0) {
      alert("No compressed files available for download.");
      return;
    }

    try {
      const zip = new JSZip();
      for (const item of completedFiles) {
        if (item.compressedBlob) {
          const extension = item.ext || mimeTypeToExtension(item.outputMimeType || (preserveFormat ? item.mimeType : "image/jpeg"));
          const filName = `${item.name.replace(/\.[^/.]+$/, "")}.${extension}`;
          zip.file(filName, item.compressedBlob);
        }
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(zipBlob);
      link.download = `compressed_images_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Error creating ZIP file:", error);
      alert("Failed to create ZIP file");
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const clearAll = () => {
    files.forEach((file) => {
      if (file.downloadUrl) {
        URL.revokeObjectURL(file.downloadUrl);
      }
    });
    setFiles([]);
  };

  useEffect(() => {
    // Initialize worker
    workerRef.current = new ImageCompressorWorker();

    return () => {
      // Cleanup worker on unmount
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  useEffect(() => {
    const readyFiles = files.filter((f) => f.status === "ready");
    if (readyFiles.length > 0 && !isCompressing) {
      compressAll(readyFiles);
    }
  }, [files, isCompressing]);

  useEffect(() => {
    if (files.length > 0) {
      setFiles((prev) => prev.map((f) => ({ ...f, status: "ready" })));
    }
  }, [quality, maxWidth, maxHeight, preserveFormat]);

  const completedCount = files.filter((f) => f.status === "completed").length;

  return (
    <div className="w-full max-w-5xl flex-1 flex flex-col items-center mx-auto">
      <div className="rounded-xl shadow-lg mb-6 w-full max-w-5xl border border-theme-border bg-theme-surface px-0 py-4 sm:p-8">
        {files.length === 0 ? (
          <FileDropzone
            title="Upload images"
            description="Drag and drop photos here, or choose files to compress."
            buttonLabel="Select Images"
            accept="image/*"
            multiple
            onFiles={processFiles}
          />
        ) : (
          <>
            <div className="py-6">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                aria-expanded={showAdvanced}
                aria-controls="image-compressor-advanced"
                className="flex items-center gap-2 text-sm font-medium text-theme-heading hover:text-brand-primary transition-colors"
              >
                <IconChevronDown className={`w-4 h-4 transition-transform duration-200 ${showAdvanced ? "rotate-180" : ""}`} />
                Advanced settings
              </button>

              {showAdvanced && (
                <div id="image-compressor-advanced" className="mt-4">
                  <div className="mb-4">
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preserveFormat}
                        onChange={(e) => setPreserveFormat(e.target.checked)}
                        className="w-4 h-4 text-brand-primary bg-theme-surface-muted border-theme-border rounded focus:ring-brand-primary"
                      />
                      <span className="text-sm font-medium dark:text-gray-200 text-gray-800">Preserve original format</span>
                    </label>
                    <p className="text-xs text-theme-muted mt-1">
                      {preserveFormat
                        ? "Keep original file formats (PNG, JPEG, etc.)"
                        : "Convert all images to JPEG for better compression"}
                    </p>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium dark:text-gray-200 text-gray-800">Quality</label>
                      <span className="text-sm text-brand-primary font-medium">{Math.round(quality * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={quality}
                      onChange={(e) => setQuality(parseFloat(e.target.value))}
                      className="w-full h-2 bg-theme-surface-muted rounded-lg appearance-none cursor-pointer slider"
                    />
                    <div className="flex justify-between text-xs text-theme-muted mt-1">
                      <span>Smaller file</span>
                      <span>Higher quality</span>
                    </div>
                    <p className="text-xs text-theme-muted mt-2">
                      At 100%, PNG stays lossless. Lower values reduce colors for smaller files. JPEG/WebP use quality encoding.
                    </p>
                  </div>
                </div>
              )}

              {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1">Max Width (px)</label>
                  <input
                    type="number"
                    value={maxWidth}
                    onChange={(e) => setMaxWidth(parseInt(e.target.value) || 1920)}
                    min="100"
                    max="4000"
                    className="w-full px-3 py-2 border border-theme-border rounded bg-theme-surface text-theme-heading text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1">Max Height (px)</label>
                  <input
                    type="number"
                    value={maxHeight}
                    onChange={(e) => setMaxHeight(parseInt(e.target.value) || 1080)}
                    min="100"
                    max="4000"
                    className="w-full px-3 py-2 border border-theme-border rounded bg-theme-surface text-theme-heading text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  />
                </div>
              </div> */}
            </div>
            <div className="w-full flex justify-between items-center mb-3">
              <h3 className="text-xl font-semibold text-theme-heading m-0">Files ({files.length})</h3>
              <div className="flex">
                {completedCount > 0 && (
                  <button
                    onClick={downloadAllAsZip}
                    disabled={isDownloadingZip}
                    data-ga-download
                    className="px-4 py-2 text-sm bg-linear-to-b from-green-700 to-green-600 ring-2 ring-green-700/80 shadow-lg hover:from-green-800 hover:to-green-700 hover:shadow-xl text-green-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-medium cursor-pointer flex items-center space-x-2"
                  >
                    {isDownloadingZip ? (
                      <>
                        <div className="w-4 h-4 border-2 border-green-300 border-t-transparent rounded-full animate-spin"></div>
                        <span>ZIPPING...</span>
                      </>
                    ) : (
                      <>
                        <IconDownload className="w-4 h-4" />
                        <span>ZIP ({completedCount})</span>
                      </>
                    )}
                  </button>
                )}
                {files.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={clearAll}
                      className="px-4 py-2 text-sm text-red-400 hover:bg-red-900/20 rounded-lg transition-colors duration-200"
                    >
                      Clear All
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {files.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-2 border border-gray-900 rounded-lg bg-transparent">
                  <div className="mr-4 flex-shrink-0">
                    <img src={file.preview} alt={file.name} width={64} height={64} className="w-16 h-16 object-contain rounded-md" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className=" flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
                      <p className="w-full truncate font-medium text-theme-heading sm:w-auto sm:max-w-[18rem]">{file.name}</p>
                    </div>
                    <div className="flex items-center space-x-4  flex-wrap">
                      <span className="text-xs text-theme-muted">
                        {formatFileSize(file.originalSize)} &rarr;
                        {file.compressedSize && (
                          <>
                            <span className="text-xs px-2 bg-green-900 text-green-300">{formatFileSize(file.compressedSize)}</span>
                          </>
                        )}
                      </span>

                      {file.error && <span className="text-xs text-red-400">{file.error}</span>}
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 ml-4">
                    {file.status === "ready" && <span className="text-theme-muted text-sm">Ready</span>}
                    {file.status === "compressing" && (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-brand-primary text-sm">Compressing...</span>
                      </div>
                    )}
                    {file.status === "completed" && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => downloadFile(file)}
                          aria-label="Download"
                          className=" px-3 py-1  text-green-100 text-sm rounded hover:bg-green-800/40 transition-colors"
                        >
                          <IconDownload className=" text-green-700" />
                        </button>
                      </div>
                    )}
                    {file.status === "error" && (
                      <div className="flex items-center space-x-2">
                        <IconCircleX className="w-4 h-4 text-red-400" />
                        <span className="text-red-400 text-sm">Failed</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <style>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--brand-primary);
          cursor: pointer;
        }
        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: var(--brand-primary);
          cursor: pointer;
          border: none;
        }
      `}</style>
    </div>
  );
}

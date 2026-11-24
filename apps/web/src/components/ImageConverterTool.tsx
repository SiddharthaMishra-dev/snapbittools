import { IconCircleX, IconDownload } from "@tabler/icons-react";
import JSZip from "jszip";
import { useCallback, useEffect, useRef, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { reportProcessedFiles } from "@/lib/reportProcessed";
import { ConversionItem } from "@/types/ImageTypes";
import ImageConverterWorker from "../workers/imageConverter.worker.ts?worker";

interface ExtendedConversionItem extends ConversionItem {
  blob?: Blob;
  preview?: string;
  ext?: string;
}

export function ImageConverterTool() {
  const workerRef = useRef<Worker | null>(null);
  const [selectedFormat, setSelectedFormat] = useState("png");
  const [conversions, setConversions] = useState<ExtendedConversionItem[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const supportedFormats = [
    { value: "png", label: "PNG", mime: "image/png" },
    { value: "jpeg", label: "JPEG", mime: "image/jpeg" },
    { value: "webp", label: "WebP", mime: "image/webp" },
    { value: "avif", label: "AVIF", mime: "image/avif" },
  ];

  const processFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter((file) => file.type.startsWith("image/"));

    if (validFiles.length === 0) {
      alert("Please select valid image files");
      return;
    }

    const newConversions: ExtendedConversionItem[] = validFiles.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      file,
      name: file.name,
      originalFormat: file.type.split("/")[1]?.toUpperCase() || "Unknown",
      status: "pending",
      preview: URL.createObjectURL(file),
      ext: file.name.split(".").pop()?.toLowerCase() || "jpg",
    }));

    setConversions(newConversions);
  }, []);

  const convertImage = async (item: ExtendedConversionItem): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        reject(new Error("Worker not initialized"));
        return;
      }

      const targetFormat = supportedFormats.find((f) => f.value === selectedFormat);
      if (!targetFormat) {
        reject(new Error("Unsupported format"));
        return;
      }

      const handleMessage = (event: MessageEvent) => {
        const data = event.data;
        if (data.requestId === item.id) {
          if (data.error) {
            workerRef.current?.removeEventListener("message", handleMessage);
            reject(new Error(data.error));
          } else {
            const downloadUrl = URL.createObjectURL(data.blob);
            setConversions((prev) =>
              prev.map((conv) => (conv.id === item.id ? { ...conv, status: "completed", downloadUrl, blob: data.blob } : conv)),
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
            requestId: item.id,
            imageData: reader.result,
            fileName: item.name,
            targetFormat: selectedFormat,
            targetMime: targetFormat.mime,
          });
        }
      };
      reader.onerror = () => {
        reject(new Error("Failed to read file"));
      };
      reader.readAsArrayBuffer(item.file);
    });
  };

  const handleConvertAll = async (itemsToConvert: ExtendedConversionItem[]) => {
    if (itemsToConvert.length === 0) return;

    setIsConverting(true);
    let completed = 0;
    for (const item of itemsToConvert) {
      try {
        setConversions((prev) => prev.map((conv) => (conv.id === item.id ? { ...conv, status: "converting" as const } : conv)));
        await convertImage(item);
        completed += 1;
      } catch (error) {
        setConversions((prev) =>
          prev.map((conv) => (conv.id === item.id ? { ...conv, status: "error", error: (error as Error).message } : conv)),
        );
      }
    }

    reportProcessedFiles("image-format-converter", completed);
    setIsConverting(false);
  };

  const downloadFile = (item: ExtendedConversionItem) => {
    if (!item.downloadUrl) return;

    const link = document.createElement("a");
    link.href = item.downloadUrl;
    link.download = `${item.name.split(".")[0]}.${selectedFormat}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllAsZip = async () => {
    const completedFiles = conversions.filter((item) => item.status === "completed" && item.blob);

    if (completedFiles.length === 0) {
      alert("No converted files available for download");
      return;
    }

    setIsDownloadingZip(true);

    try {
      const zip = new JSZip();

      // Add each converted file to the ZIP
      for (const item of completedFiles) {
        if (item.blob) {
          const fileName = `${item.name.split(".")[0]}.${selectedFormat}`;
          zip.file(fileName, item.blob);
        }
      }

      // Generate the ZIP file
      const zipBlob = await zip.generateAsync({ type: "blob" });

      // Create download link
      const link = document.createElement("a");
      link.href = URL.createObjectURL(zipBlob);
      link.download = `converted_images_${selectedFormat.toUpperCase()}_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Error creating ZIP file:", error);
      alert("Failed to create ZIP file");
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const clearAll = () => {
    conversions.forEach((item) => {
      if (item.downloadUrl) {
        URL.revokeObjectURL(item.downloadUrl);
      }
      if (item.preview) {
        URL.revokeObjectURL(item.preview);
      }
    });
    setConversions([]);
  };

  useEffect(() => {
    // Initialize worker
    workerRef.current = new ImageConverterWorker();

    return () => {
      // Cleanup worker on unmount
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  useEffect(() => {
    const pendingItems = conversions.filter((item) => item.status === "pending");
    if (pendingItems.length > 0 && !isConverting) {
      handleConvertAll(pendingItems);
    }
  }, [conversions, isConverting]);

  useEffect(() => {
    if (conversions.length > 0) {
      setConversions((prev) =>
        prev.map((item) => {
          if (item.downloadUrl) URL.revokeObjectURL(item.downloadUrl);
          return { ...item, status: "pending", downloadUrl: undefined, blob: undefined };
        }),
      );
    }
  }, [selectedFormat]);

  const completedCount = conversions.filter((item) => item.status === "completed").length;

  return (
    <div className="w-full max-w-5xl flex-1 flex flex-col items-center mx-auto ">
      <div className="rounded-xl shadow-lg mb-6 w-full max-w-5xl border border-theme-border bg-theme-surface px-0 py-4 sm:p-8">
        {conversions.length === 0 ? (
          <FileDropzone
            title="Upload images"
            description="Drag and drop photos here, or choose files to convert."
            buttonLabel="Select Images"
            accept="image/*"
            multiple
            onFiles={processFiles}
          />
        ) : (
          <>
            <div className="">
              {/* <h3 className="text-lg font-semibold text-theme-heading mb-4">Conversion Settings</h3> */}

              <div className="mb-6">
                <label className="block text-md font-medium text-theme-body mb-2">Convert to:</label>
                <select
                  value={selectedFormat}
                  onChange={(e) => setSelectedFormat(e.target.value)}
                  className="px-3 py-2 border border-theme-border rounded-lg bg-theme-surface-muted text-theme-heading focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  {supportedFormats.map((format) => (
                    <option key={format.value} value={format.value} className="bg-theme-surface-muted">
                      {format.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="w-full flex justify-between items-center mb-3">
              <h3 className="text-xl font-semibold text-theme-heading m-0">Files ({conversions.length})</h3>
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
                {conversions.length > 0 && (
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

            {/* Files List */}
            <div className="space-y-3">
              {conversions.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2 border border-gray-900 rounded-lg bg-transparent">
                  {/* Preview Image */}
                  <div className="mr-4 flex-shrink-0">
                    <img src={item.preview} alt={item.name} width={64} height={64} className="w-16 h-16 object-contain rounded-md" />
                  </div>

                  {/* File Info */}

                  <div className="flex-1 min-w-0">
                    <div className="mb-1 flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
                      <p className="w-full truncate font-medium text-theme-heading sm:w-auto sm:max-w-[18rem]">{item.name}</p>
                      <span className="text-xs px-2 py-1 bg-theme-surface-muted text-theme-body rounded">
                        {item.originalFormat} → {selectedFormat.toUpperCase()}
                      </span>
                    </div>
                    {item.error && <p className="text-xs text-red-400 mt-1">{item.error}</p>}
                  </div>

                  {/* Status */}
                  <div className="flex items-center space-x-3 ml-4 ">
                    {item.status === "pending" && <span className="text-theme-muted text-sm">Pending</span>}
                    {item.status === "converting" && (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-brand-primary text-sm">Converting...</span>
                      </div>
                    )}
                    {item.status === "completed" && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => downloadFile(item)}
                          aria-label="Download"
                          className=" px-3 py-1  text-green-100 text-sm rounded hover:bg-green-800/40 transition-colors"
                        >
                          <IconDownload className=" text-green-700" />
                        </button>
                      </div>
                    )}
                    {item.status === "error" && (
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

      {/* Help Text */}
      <div className="text-center mt-4">
        <p className="text-theme-muted text-xs">
          <sup>*</sup>All major formats supported: JPG, PNG, GIF, SVG, WebP & AVIF.
        </p>
      </div>
    </div>
  );
}

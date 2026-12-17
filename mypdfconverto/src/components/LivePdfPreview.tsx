import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MousePointerClick } from 'lucide-react';
import { ToolId } from '../types/pdf';
import { renderSinglePagePreview } from '../utils/pdfEngine';

interface LivePdfPreviewProps {
  bytes: Uint8Array;
  activeTool: ToolId;
  pageNumber: number;
  onPageChange: (nextPage: number) => void;
  isProcessing?: boolean;
  // Watermark live overlay props
  wmText?: string;
  wmLayout?: 'diagonal' | 'center' | 'tiled';
  wmOpacity?: number;
  wmColor?: string;
  wmApplyTo?: 'all' | 'first';
  // Page numbers live overlay props
  numPosition?: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
  numFormat?: '1' | '1 / N' | 'Page 1 of N';
  numStartPage?: number;
  // Signature live placement props
  signatureDataUrl?: string | null;
  sigPos?: { xNorm: number; yNorm: number };
  sigWidthRatio?: number;
  onSigPositionChange?: (pos: { xNorm: number; yNorm: number }) => void;
}

export const LivePdfPreview: React.FC<LivePdfPreviewProps> = ({
  bytes,
  activeTool,
  pageNumber,
  onPageChange,
  isProcessing = false,
  wmText = 'CONFIDENTIAL',
  wmLayout = 'diagonal',
  wmOpacity = 0.24,
  wmColor = '#C81E3A',
  wmApplyTo = 'all',
  numPosition = 'bottom-center',
  numFormat = 'Page 1 of N',
  numStartPage = 1,
  signatureDataUrl,
  sigPos = { xNorm: 0.72, yNorm: 0.8 },
  sigWidthRatio = 0.24,
  onSigPositionChange,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    renderSinglePagePreview(bytes, pageNumber, 680)
      .then((res) => {
        if (cancelled) return;
        setPreviewUrl(res.dataUrl);
        setTotalPages(res.totalPages);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bytes, pageNumber]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== 'sign' || !onSigPositionChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xNorm = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / rect.width));
    const yNorm = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height));
    onSigPositionChange({ xNorm, yNorm });
  };

  const formattedNum =
    numFormat === '1'
      ? `${pageNumber}`
      : numFormat === '1 / N'
      ? `${pageNumber} / ${totalPages}`
      : `Page ${pageNumber} of ${totalPages}`;

  const showWatermarkOverlay =
    activeTool === 'watermark' && (wmApplyTo === 'all' || pageNumber === 1);
  const showNumberOverlay =
    activeTool === 'page-numbers' && pageNumber >= numStartPage;

  return (
    <div className="border border-slate-200 rounded-xl bg-[#0F172A] overflow-hidden">
      {/* Studio Preview Top Bar */}
      <div className="px-4 py-2.5 bg-[#111827] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-white">Live Document Preview</span>
          {activeTool === 'sign' && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[#FCA5A5]">
                <MousePointerClick className="w-3.5 h-3.5" />
                <span>Click page to place signature</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-200">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
            aria-label="Previous page"
            className="p-1 rounded hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2">
            Page {pageNumber} / {totalPages}
          </span>
          <button
            type="button"
            disabled={pageNumber >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, pageNumber + 1))}
            aria-label="Next page"
            className="p-1 rounded hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rendered Page Canvas Stage */}
      <div className="p-5 flex items-center justify-center bg-[#182032] min-h-[340px]">
        {loading && !previewUrl ? (
          <div className="w-72 h-96 bg-slate-800/70 rounded-lg animate-pulse" />
        ) : previewUrl ? (
          <div
            onClick={handleStageClick}
            className={`relative max-w-md w-full bg-white shadow-2xl rounded-sm overflow-hidden select-none ${
              activeTool === 'sign' ? 'cursor-crosshair' : ''
            }`}
          >
            <img
              src={previewUrl}
              alt={`Live preview of page ${pageNumber}`}
              className={`w-full h-auto block pointer-events-none transition-opacity duration-200 ${
                loading ? 'opacity-60' : 'opacity-100'
              }`}
            />

            {/* Processing Scanline Sweep */}
            {isProcessing && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#EF4444]/35 to-transparent border-b-2 border-[#EF4444] animate-scan-sweep"
              />
            )}

            {/* Live Watermark Preview */}
            {showWatermarkOverlay && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                {wmLayout === 'tiled' ? (
                  <div className="grid grid-cols-2 gap-10 -rotate-24 scale-110">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <span
                        key={n}
                        style={{ color: wmColor, opacity: wmOpacity }}
                        className="font-display font-bold text-lg tracking-wider whitespace-nowrap"
                      >
                        {wmText.trim() || 'CONFIDENTIAL'}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span
                    style={{
                      color: wmColor,
                      opacity: wmOpacity,
                      transform: wmLayout === 'diagonal' ? 'rotate(-38deg)' : 'none',
                    }}
                    className="font-display font-bold text-3xl tracking-wider whitespace-nowrap"
                  >
                    {wmText.trim() || 'CONFIDENTIAL'}
                  </span>
                )}
              </div>
            )}

            {/* Live Page Number Preview */}
            {showNumberOverlay && (
              <div
                className={`pointer-events-none absolute px-3 py-2 text-[11px] font-mono text-slate-800 ${
                  numPosition === 'bottom-center'
                    ? 'bottom-1 left-1/2 -translate-x-1/2'
                    : numPosition === 'bottom-right'
                    ? 'bottom-1 right-2'
                    : numPosition === 'bottom-left'
                    ? 'bottom-1 left-2'
                    : numPosition === 'top-center'
                    ? 'top-1 left-1/2 -translate-x-1/2'
                    : 'top-1 right-2'
                }`}
              >
                <span className="bg-amber-100/90 border border-amber-300 px-1.5 py-0.5 rounded">
                  {formattedNum}
                </span>
              </div>
            )}

            {/* Live Signature Placement Overlay */}
            {activeTool === 'sign' && signatureDataUrl && (
              <div
                style={{
                  left: `${sigPos.xNorm * 100}%`,
                  top: `${sigPos.yNorm * 100}%`,
                  width: `${sigWidthRatio * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="pointer-events-none absolute border border-dashed border-[#C81E3A] bg-[#C81E3A]/5 rounded p-0.5"
              >
                <img
                  src={signatureDataUrl}
                  alt="Signature placement preview"
                  className="w-full h-auto block"
                />
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Preview unavailable for this document.</p>
        )}
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Sparkles,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Download,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  ChevronRight,
  FileText,
  X,
  Zap,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { CHAIN_SUGGESTIONS, POWER_RECIPES, TOOLS } from '../data/tools';
import {
  HistoryEntry,
  LoadedFileItem,
  PageThumbnail,
  ProcessedBatchItem,
  ToolId,
  WorkbenchResult,
} from '../types/pdf';
import {
  addPageNumbersToPdf,
  compressPdfDocument,
  createZipFromRenamedFiles,
  decryptPdfDocument,
  encryptPdfDocument,
  extractPdfText,
  formatBytes,
  generateSampleImages,
  generateSamplePdf,
  getPdfPageCount,
  imagesToPdfDocument,
  inspectPdfEncryption,
  mergePdfDocuments,
  organizePdfPages,
  parsePageRange,
  pdfToImagesExport,
  readPdfMetadata,
  renderPdfThumbnails,
  signPdfDocument,
  splitOrExtractPdf,
  stripExtension,
  updateOrStripMetadata,
  watermarkPdfDocument,
} from '../utils/pdfEngine';
import { TOOL_ICONS } from './ToolDirectory';
import { LivePdfPreview } from './LivePdfPreview';
import { SignaturePad } from './SignaturePad';
import { BatchRenamePanel, BatchRenameTargetItem } from './BatchRenamePanel';

interface WorkbenchProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  externalDroppedFiles: File[] | null;
  onConsumeExternalFiles: () => void;
}

const HISTORY_STORAGE_KEY = 'mypdfconverto_history_v1';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const Workbench: React.FC<WorkbenchProps> = ({
  activeTool,
  onSelectTool,
  fileInputRef,
  externalDroppedFiles,
  onConsumeExternalFiles,
}) => {
  const toolDef = useMemo(
    () => TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0],
    [activeTool]
  );

  const [files, setFiles] = useState<LoadedFileItem[]>([]);
  const [thumbnails, setThumbnails] = useState<PageThumbnail[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<WorkbenchResult | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [textFilter, setTextFilter] = useState('');
  const [previewPage, setPreviewPage] = useState(1);
  const [activeRecipeNote, setActiveRecipeNote] = useState<string | null>(null);
  const [showRenamePanel, setShowRenamePanel] = useState(false);
  const [renameScope, setRenameScope] = useState<'result' | 'session'>('result');
  const [processedBatch, setProcessedBatch] = useState<ProcessedBatchItem[]>([]);
  const [showSessionBatchDrawer, setShowSessionBatchDrawer] = useState(false);
  const [activeResultBatchIds, setActiveResultBatchIds] = useState<string[]>([]);

  // Tool-specific options
  const [splitMode, setSplitMode] = useState<'extract' | 'split-all'>('extract');
  const [splitRangeInput, setSplitRangeInput] = useState('1-2');

  const [compressPreset, setCompressPreset] = useState<'balanced' | 'compact' | 'extreme'>('compact');

  const [imgPageSize, setImgPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [imgOrientation, setImgOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [imgMargin, setImgMargin] = useState<'none' | 'small' | 'large'>('small');

  const [exportImgFormat, setExportImgFormat] = useState<'png' | 'jpeg'>('png');
  const [exportImgScale, setExportImgScale] = useState<1 | 2 | 3>(2);

  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmLayout, setWmLayout] = useState<'diagonal' | 'center' | 'tiled'>('diagonal');
  const [wmApplyTo, setWmApplyTo] = useState<'all' | 'first'>('all');
  const [wmOpacity, setWmOpacity] = useState(0.24);
  const [wmFontSize, setWmFontSize] = useState(44);
  const [wmColor, setWmColor] = useState('#C81E3A');

  const [numPosition, setNumPosition] = useState<
    'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'
  >('bottom-center');
  const [numFormat, setNumFormat] = useState<'1' | '1 / N' | 'Page 1 of N'>('Page 1 of N');
  const [numStartPage, setNumStartPage] = useState(1);
  const [numFontSize, setNumFontSize] = useState(10);

  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [sigPos, setSigPos] = useState<{ xNorm: number; yNorm: number }>({
    xNorm: 0.72,
    yNorm: 0.82,
  });
  const [sigWidthRatio, setSigWidthRatio] = useState(0.26);
  const [sigAllPages, setSigAllPages] = useState(false);

  const [protectMode, setProtectMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [userPassword, setUserPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [decryptPassword, setDecryptPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [encryptAlgo, setEncryptAlgo] = useState<'AES-256' | 'RC4'>('AES-256');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(true);
  const [allowModify, setAllowModify] = useState(false);
  const [detectedEncryption, setDetectedEncryption] = useState<{
    encrypted: boolean;
    algorithm?: string;
  } | null>(null);

  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [metaStripAll, setMetaStripAll] = useState(false);

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    } catch {
      return [];
    }
  });

  const resultUrlCleanupRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      resultUrlCleanupRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const persistHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 6);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  }, []);

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const ingestFileList = useCallback(
    async (incoming: FileList | File[], forceTool?: ToolId) => {
      const targetTool = forceTool ?? activeTool;
      const targetDef = TOOLS.find((t) => t.id === targetTool) ?? toolDef;

      setErrorMsg(null);
      setResult(null);
      const arr = Array.from(incoming);
      if (arr.length === 0) return;

      const isImagesMode = targetTool === 'images-to-pdf';
      const loaded: LoadedFileItem[] = [];

      for (const file of arr) {
        const lower = file.name.toLowerCase();
        if (isImagesMode) {
          const isImg =
            file.type.startsWith('image/') ||
            lower.endsWith('.jpg') ||
            lower.endsWith('.jpeg') ||
            lower.endsWith('.png') ||
            lower.endsWith('.webp');
          if (!isImg) {
            setErrorMsg(`"${file.name}" is not a supported JPG, PNG, or WebP image.`);
            continue;
          }
          const buffer = new Uint8Array(await file.arrayBuffer());
          const previewUrl = URL.createObjectURL(file);
          loaded.push({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            name: file.name,
            size: file.size,
            type: file.type || 'image/png',
            bytes: buffer,
            previewUrl,
          });
        } else {
          const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
          if (!isPdf) {
            setErrorMsg(`"${file.name}" is not a PDF file. Switch to "Images to PDF" for images.`);
            continue;
          }
          try {
            const buffer = new Uint8Array(await file.arrayBuffer());
            const pageCount = await getPdfPageCount(buffer);
            loaded.push({
              id: `${file.name}-${Date.now()}-${Math.random()}`,
              name: file.name,
              size: file.size,
              type: 'application/pdf',
              bytes: buffer,
              pageCount,
            });
          } catch {
            setErrorMsg(`Could not open "${file.name}". Please ensure it is a valid PDF.`);
          }
        }
      }

      if (loaded.length === 0) return;

      setPreviewPage(1);
      if (targetDef.multiple) {
        setFiles((prev) => [...prev, ...loaded]);
      } else {
        setFiles([loaded[0]]);
      }
    },
    [activeTool, toolDef]
  );

  // Catch files dropped anywhere on the window from App.tsx
  useEffect(() => {
    if (!externalDroppedFiles || externalDroppedFiles.length === 0) return;
    const hasImages = externalDroppedFiles.some((f) => f.type.startsWith('image/'));
    const nextTool: ToolId = hasImages
      ? 'images-to-pdf'
      : externalDroppedFiles.length > 1
      ? 'merge'
      : activeTool === 'images-to-pdf'
      ? 'compress'
      : activeTool;

    if (nextTool !== activeTool) {
      onSelectTool(nextTool);
    }
    void ingestFileList(externalDroppedFiles, nextTool);
    onConsumeExternalFiles();
  }, [externalDroppedFiles, activeTool, onSelectTool, ingestFileList, onConsumeExternalFiles]);

  // Keep incompatible file types clean when switching between image-input and PDF-input tools
  useEffect(() => {
    setErrorMsg(null);
    setResult(null);
    setPreviewPage(1);
    if (activeTool === 'images-to-pdf') {
      setFiles((prev) => prev.filter((f) => f.type.startsWith('image/')));
    } else {
      setFiles((prev) => {
        const pdfOnly = prev.filter(
          (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
        );
        return activeTool === 'merge' ? pdfOnly : pdfOnly.slice(0, 1);
      });
    }
  }, [activeTool]);

  // Load thumbnails or metadata whenever primary PDF changes
  useEffect(() => {
    const primary = files[0];
    if (!primary || activeTool === 'images-to-pdf') {
      setThumbnails([]);
      return;
    }

    let cancelled = false;

    if (activeTool === 'split' || activeTool === 'organize') {
      setLoadingThumbs(true);
      renderPdfThumbnails(primary.bytes)
        .then((thumbs) => {
          if (cancelled) return;
          setThumbnails(thumbs);
          if (activeTool === 'split') {
            const defaultEnd = Math.min(2, thumbs.length);
            setSplitRangeInput(defaultEnd > 1 ? `1-${defaultEnd}` : '1');
            setThumbnails(
              thumbs.map((t) => ({ ...t, selected: t.pageNumber <= defaultEnd }))
            );
          }
        })
        .catch(() => {
          if (!cancelled) {
            setErrorMsg('Unable to render page previews. The file may be encrypted or malformed.');
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingThumbs(false);
        });
    } else {
      setThumbnails([]);
    }

    if (activeTool === 'metadata') {
      readPdfMetadata(primary.bytes)
        .then((info) => {
          if (cancelled) return;
          setMetaTitle(info.title);
          setMetaAuthor(info.author);
          setMetaSubject(info.subject);
          setMetaKeywords(info.keywords);
        })
        .catch(() => {
          // Non-fatal
        });
    }

    if (activeTool === 'protect') {
      inspectPdfEncryption(primary.bytes)
        .then((enc) => {
          if (cancelled) return;
          setDetectedEncryption({ encrypted: enc.encrypted, algorithm: enc.algorithm });
          setProtectMode(enc.encrypted ? 'decrypt' : 'encrypt');
        })
        .catch(() => {
          if (!cancelled) setDetectedEncryption(null);
        });
    } else {
      setDetectedEncryption(null);
    }

    return () => {
      cancelled = true;
    };
  }, [files, activeTool]);

  const handleLoadSample = async (overrideTool?: ToolId) => {
    const target = overrideTool ?? activeTool;
    setErrorMsg(null);
    setResult(null);
    setPreviewPage(1);
    if (target === 'images-to-pdf') {
      const samples = await generateSampleImages();
      setFiles(
        samples.map((s, idx) => ({
          id: `sample-img-${idx}-${Date.now()}`,
          name: s.name,
          size: s.bytes.byteLength,
          type: s.type,
          bytes: s.bytes,
          previewUrl: s.previewUrl,
        }))
      );
      return;
    }

    if (target === 'merge') {
      const s1 = await generateSamplePdf('Contract_Draft_Part_A.pdf', 3);
      const s2 = await generateSamplePdf('Signed_Appendix_Part_B.pdf', 2);
      setFiles([
        {
          id: `sample-1-${Date.now()}`,
          name: s1.name,
          size: s1.bytes.byteLength,
          type: 'application/pdf',
          bytes: s1.bytes,
          pageCount: s1.pageCount,
        },
        {
          id: `sample-2-${Date.now()}`,
          name: s2.name,
          size: s2.bytes.byteLength,
          type: 'application/pdf',
          bytes: s2.bytes,
          pageCount: s2.pageCount,
        },
      ]);
      return;
    }

    const sample = await generateSamplePdf('Q4_Enterprise_Proposal_Sample.pdf', 4);
    setFiles([
      {
        id: `sample-${Date.now()}`,
        name: sample.name,
        size: sample.bytes.byteLength,
        type: 'application/pdf',
        bytes: sample.bytes,
        pageCount: sample.pageCount,
      },
    ]);
  };

  const handleActivateRecipe = async (recipeId: string) => {
    const recipe = POWER_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    onSelectTool(recipe.primaryTool);
    setActiveRecipeNote(`Recipe active: ${recipe.stepsLabel} — run step 1 below, then chain in 1 click.`);
    if (files.length === 0) {
      await handleLoadSample(recipe.primaryTool);
    }
  };

  const moveFile = (index: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setResult(null);
  };

  // Split selection helpers
  const syncRangeFromThumbnails = (nextThumbs: PageThumbnail[]) => {
    const selectedNums = nextThumbs.filter((t) => t.selected).map((t) => t.pageNumber);
    setSplitRangeInput(selectedNums.join(', '));
  };

  const handleToggleSplitThumb = (pageNumber: number) => {
    const next = thumbnails.map((t) =>
      t.pageNumber === pageNumber ? { ...t, selected: !t.selected } : t
    );
    setThumbnails(next);
    syncRangeFromThumbnails(next);
  };

  const handleSplitRangeText = (val: string) => {
    setSplitRangeInput(val);
    if (thumbnails.length === 0) return;
    const parsed = new Set(parsePageRange(val, thumbnails.length));
    setThumbnails((prev) => prev.map((t) => ({ ...t, selected: parsed.has(t.pageNumber) })));
  };

  const selectSplitPreset = (preset: 'all' | 'none' | 'odd' | 'even') => {
    const next = thumbnails.map((t) => {
      if (preset === 'all') return { ...t, selected: true };
      if (preset === 'none') return { ...t, selected: false };
      if (preset === 'odd') return { ...t, selected: t.pageNumber % 2 === 1 };
      return { ...t, selected: t.pageNumber % 2 === 0 };
    });
    setThumbnails(next);
    syncRangeFromThumbnails(next);
  };

  // Organize helpers
  const rotateThumb = (idx: number) => {
    setThumbnails((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, rotation: (t.rotation + 90) % 360 } : t))
    );
  };

  const rotateAllThumbs = () => {
    setThumbnails((prev) => prev.map((t) => ({ ...t, rotation: (t.rotation + 90) % 360 })));
  };

  const moveThumb = (idx: number, dir: -1 | 1) => {
    setThumbnails((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const toggleDeleteThumb = (idx: number) => {
    setThumbnails((prev) => prev.map((t, i) => (i === idx ? { ...t, deleted: !t.deleted } : t)));
  };

  const resetOrganizeThumbs = () => {
    setThumbnails((prev) =>
      [...prev]
        .sort((a, b) => a.pageIndex - b.pageIndex)
        .map((t) => ({ ...t, rotation: 0, deleted: false }))
    );
  };

  const handleRunTool = async () => {
    if (files.length === 0) {
      setErrorMsg('Add a document first or click "Load Sample" to test immediately.');
      return;
    }
    if (activeTool === 'merge' && files.length < 2) {
      setErrorMsg('Please add at least 2 PDF files to merge.');
      return;
    }
    if (activeTool === 'sign' && !signatureDataUrl) {
      setErrorMsg('Draw or type your signature in the pad on the right before stamping.');
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);
    setProgress(5);
    const startTime = performance.now();

    resultUrlCleanupRef.current.forEach((u) => URL.revokeObjectURL(u));
    resultUrlCleanupRef.current = [];

    const totalInputBytes = files.reduce((acc, f) => acc + f.size, 0);
    const primary = files[0];

    try {
      let nextResult: WorkbenchResult;

      if (activeTool === 'merge') {
        const out = await mergePdfDocuments(files);
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const filename = `${stripExtension(primary.name)}_merged.pdf`;
        nextResult = {
          toolId: 'merge',
          filename,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Merged ${files.length} PDFs into ${out.pageCount} pages.`,
        };
      } else if (activeTool === 'sign') {
        const out = await signPdfDocument(primary.bytes, signatureDataUrl!, {
          pageNumber: previewPage,
          xNorm: sigPos.xNorm,
          yNorm: sigPos.yNorm,
          widthRatio: sigWidthRatio,
          applyAllPages: sigAllPages,
        });
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        nextResult = {
          toolId: 'sign',
          filename: `${stripExtension(primary.name)}_signed.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: sigAllPages
            ? `Embedded signature across all ${out.pageCount} pages.`
            : `Embedded signature cleanly on page ${previewPage}.`,
        };
      } else if (activeTool === 'protect') {
        if (protectMode === 'encrypt') {
          const out = await encryptPdfDocument(primary.bytes, {
            userPassword,
            ownerPassword,
            algorithm: encryptAlgo,
            allowPrinting: allowPrint,
            allowCopying: allowCopy,
            allowModifying: allowModify,
          });
          const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
          nextResult = {
            toolId: 'protect',
            filename: `${stripExtension(primary.name)}_protected.pdf`,
            mimeType: 'application/pdf',
            blob,
            bytes: out.bytes,
            inputBytesTotal: totalInputBytes,
            outputBytesTotal: out.bytes.byteLength,
            pageCount: out.pageCount,
            durationMs: Math.max(1, Math.round(performance.now() - startTime)),
            summary: `Encrypted locally with ${out.algorithmUsed} password protection. Permissions: ${
              allowPrint ? 'Print OK' : 'No Print'
            } · ${allowCopy ? 'Copy OK' : 'No Copy'}.`,
          };
        } else {
          const out = await decryptPdfDocument(primary.bytes, decryptPassword, setProgress);
          const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
          nextResult = {
            toolId: 'protect',
            filename: `${stripExtension(primary.name)}_unlocked.pdf`,
            mimeType: 'application/pdf',
            blob,
            bytes: out.bytes,
            inputBytesTotal: totalInputBytes,
            outputBytesTotal: out.bytes.byteLength,
            pageCount: out.pageCount,
            durationMs: Math.max(1, Math.round(performance.now() - startTime)),
            summary:
              out.method === 'lossless'
                ? 'Password verified and encryption removed losslessly inside your browser.'
                : 'Password verified and decrypted into an unrestricted PDF.',
          };
        }
      } else if (activeTool === 'split') {
        const selectedPages = thumbnails.filter((t) => t.selected).map((t) => t.pageNumber);
        if (selectedPages.length === 0) {
          throw new Error('Select at least one page to extract or split.');
        }
        const out = await splitOrExtractPdf(primary.bytes, splitMode, selectedPages, primary.name);
        if (out.kind === 'pdf') {
          const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
          nextResult = {
            toolId: 'split',
            filename: out.filename,
            mimeType: 'application/pdf',
            blob,
            bytes: out.bytes,
            inputBytesTotal: totalInputBytes,
            outputBytesTotal: out.bytes.byteLength,
            pageCount: out.pageCount,
            durationMs: Math.max(1, Math.round(performance.now() - startTime)),
            summary: `Extracted ${out.pageCount} selected page${out.pageCount > 1 ? 's' : ''} into a clean PDF.`,
          };
        } else {
          nextResult = {
            toolId: 'split',
            filename: out.filename,
            mimeType: 'application/zip',
            blob: out.blob,
            inputBytesTotal: totalInputBytes,
            outputBytesTotal: out.blob.size,
            pageCount: out.pageCount,
            durationMs: Math.max(1, Math.round(performance.now() - startTime)),
            summary: `Split ${out.pageCount} pages into individual PDF files inside a ZIP archive.`,
            splitPages: out.splitPages,
          };
        }
      } else if (activeTool === 'compress') {
        const out = await compressPdfDocument(primary.bytes, compressPreset, setProgress);
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const savedPct = Math.max(
          0,
          Math.round(((totalInputBytes - out.bytes.byteLength) / Math.max(1, totalInputBytes)) * 100)
        );
        nextResult = {
          toolId: 'compress',
          filename: `${stripExtension(primary.name)}_compressed.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary:
            savedPct > 0
              ? `Reduced by ${savedPct}% (${formatBytes(totalInputBytes - out.bytes.byteLength)} saved). ${out.note}`
              : out.note,
        };
      } else if (activeTool === 'images-to-pdf') {
        const out = await imagesToPdfDocument(files, {
          pageSize: imgPageSize,
          orientation: imgOrientation,
          margin: imgMargin,
        });
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        nextResult = {
          toolId: 'images-to-pdf',
          filename: `${stripExtension(primary.name)}_converted.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Converted ${files.length} image${files.length > 1 ? 's' : ''} into a ${out.pageCount}-page PDF.`,
        };
      } else if (activeTool === 'pdf-to-images') {
        const out = await pdfToImagesExport(
          primary.bytes,
          exportImgFormat,
          exportImgScale,
          primary.name,
          setProgress
        );
        out.pages.forEach((p) => resultUrlCleanupRef.current.push(p.url));
        nextResult = {
          toolId: 'pdf-to-images',
          filename: out.downloadFilename,
          mimeType: out.mimeType,
          blob: out.downloadBlob,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.downloadBlob.size,
          pageCount: out.pages.length,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Rendered ${out.pages.length} page${out.pages.length > 1 ? 's' : ''} at ${exportImgScale}x scale as ${exportImgFormat.toUpperCase()}.`,
          renderedImages: out.pages,
        };
      } else if (activeTool === 'organize') {
        const configs = thumbnails.map((t) => ({
          originalIndex: t.pageIndex,
          rotation: t.rotation,
          deleted: t.deleted,
        }));
        const out = await organizePdfPages(primary.bytes, configs);
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        nextResult = {
          toolId: 'organize',
          filename: `${stripExtension(primary.name)}_organized.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Saved ${out.pageCount} organized page${out.pageCount > 1 ? 's' : ''} with updated sequence & rotations.`,
        };
      } else if (activeTool === 'watermark') {
        const out = await watermarkPdfDocument(primary.bytes, {
          text: wmText,
          opacity: wmOpacity,
          fontSize: wmFontSize,
          colorHex: wmColor,
          layout: wmLayout,
          applyTo: wmApplyTo,
        });
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        nextResult = {
          toolId: 'watermark',
          filename: `${stripExtension(primary.name)}_watermarked.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Stamped "${wmText.trim() || 'CONFIDENTIAL'}" (${wmLayout}) across ${
            wmApplyTo === 'first' ? 'page 1' : `all ${out.pageCount} pages`
          }.`,
        };
      } else if (activeTool === 'page-numbers') {
        const out = await addPageNumbersToPdf(primary.bytes, {
          position: numPosition,
          format: numFormat,
          startPage: Math.max(1, numStartPage),
          fontSize: numFontSize,
        });
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        nextResult = {
          toolId: 'page-numbers',
          filename: `${stripExtension(primary.name)}_numbered.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Added "${numFormat}" numbering (${numPosition.replace('-', ' ')}) starting page ${numStartPage}.`,
        };
      } else if (activeTool === 'metadata') {
        const out = await updateOrStripMetadata(primary.bytes, {
          title: metaTitle,
          author: metaAuthor,
          subject: metaSubject,
          keywords: metaKeywords,
          stripAll: metaStripAll,
        });
        const blob = new Blob([out.bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        nextResult = {
          toolId: 'metadata',
          filename: `${stripExtension(primary.name)}_${metaStripAll ? 'scrubbed' : 'metadata'}.pdf`,
          mimeType: 'application/pdf',
          blob,
          bytes: out.bytes,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: out.bytes.byteLength,
          pageCount: out.pageCount,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: metaStripAll
            ? 'All author, title, subject, keyword, and software producer tags scrubbed.'
            : 'Updated document metadata properties cleanly.',
        };
      } else {
        const pages = await extractPdfText(primary.bytes, setProgress);
        const fullText = pages
          .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
          .join('\n\n');
        const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
        const totalWords = pages.reduce((acc, p) => acc + p.wordCount, 0);
        nextResult = {
          toolId: 'extract-text',
          filename: `${stripExtension(primary.name)}_text.txt`,
          mimeType: 'text/plain',
          blob,
          inputBytesTotal: totalInputBytes,
          outputBytesTotal: blob.size,
          pageCount: pages.length,
          durationMs: Math.max(1, Math.round(performance.now() - startTime)),
          summary: `Extracted ${totalWords.toLocaleString()} words across ${pages.length} pages.`,
          extractedPages: pages,
        };
      }

      setProgress(100);
      setResult(nextResult);
      setRenameScope('result');
      setShowRenamePanel(Boolean(nextResult.splitPages && nextResult.splitPages.length > 1));

      const now = Date.now();
      const newBatchItems: ProcessedBatchItem[] = nextResult.splitPages?.length
        ? nextResult.splitPages.map((sp) => ({
            id: `batch-split-${now}-${sp.pageNumber}-${Math.random().toString(36).slice(2, 6)}`,
            toolId: activeTool,
            toolTitle: toolDef.title,
            originalFilename: sp.filename,
            filename: sp.filename,
            mimeType: 'application/pdf',
            blob: sp.blob,
            sizeBytes: sp.sizeBytes,
            pageCount: 1,
            createdAt: now,
          }))
        : [
            {
              id: `batch-${now}-${Math.random().toString(36).slice(2, 6)}`,
              toolId: activeTool,
              toolTitle: toolDef.title,
              originalFilename: nextResult.filename,
              filename: nextResult.filename,
              mimeType: nextResult.mimeType,
              blob: nextResult.blob,
              sizeBytes: nextResult.outputBytesTotal,
              pageCount: nextResult.pageCount,
              createdAt: now,
            },
          ];

      setActiveResultBatchIds(newBatchItems.map((b) => b.id));
      setProcessedBatch((prev) => [...newBatchItems, ...prev].slice(0, 30));

      persistHistory({
        id: `${now}-${Math.random()}`,
        toolId: activeTool,
        toolTitle: toolDef.title,
        filename: nextResult.filename,
        inputBytes: nextResult.inputBytesTotal,
        outputBytes: nextResult.outputBytesTotal,
        durationMs: nextResult.durationMs,
        timestamp: now,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Processing failed. Please check the file and retry.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChainToTool = (targetTool: ToolId) => {
    if (!result?.bytes) return;
    const chainedFile: LoadedFileItem = {
      id: `chained-${Date.now()}`,
      name: result.filename,
      size: result.bytes.byteLength,
      type: 'application/pdf',
      bytes: result.bytes,
      pageCount: result.pageCount,
    };
    setFiles([chainedFile]);
    setResult(null);
    setErrorMsg(null);
    setPreviewPage(1);
    onSelectTool(targetTool);
  };

  const handleCopyAllText = async () => {
    if (!result?.extractedPages) return;
    const combined = result.extractedPages
      .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(combined);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setErrorMsg('Clipboard access denied by browser. Use Download .TXT instead.');
    }
  };

  const resultRenameTargets: BatchRenameTargetItem[] = useMemo(() => {
    if (!result) return [];
    if (result.splitPages && result.splitPages.length > 0) {
      return result.splitPages.map((sp) => ({
        id: `split-${sp.pageNumber}`,
        originalFilename: sp.filename,
        currentFilename: sp.filename,
        sizeBytes: sp.sizeBytes,
        blob: sp.blob,
        metaLabel: `Page ${sp.pageNumber}`,
      }));
    }
    if (result.renderedImages && result.renderedImages.length > 0) {
      return result.renderedImages.map((img) => ({
        id: `img-${img.pageNumber}`,
        originalFilename: img.filename,
        currentFilename: img.filename,
        sizeBytes: img.blob.size,
        blob: img.blob,
        metaLabel: `Page ${img.pageNumber} · ${img.width}×${img.height}`,
      }));
    }
    return [
      {
        id: 'current-result',
        originalFilename: result.filename,
        currentFilename: result.filename,
        sizeBytes: result.outputBytesTotal,
        blob: result.blob,
        metaLabel: result.pageCount ? `${result.pageCount} pages` : undefined,
      },
    ];
  }, [result]);

  const sessionRenameTargets: BatchRenameTargetItem[] = useMemo(
    () =>
      processedBatch.map((item) => ({
        id: item.id,
        originalFilename: item.originalFilename,
        currentFilename: item.filename,
        sizeBytes: item.sizeBytes,
        blob: item.blob,
        metaLabel: item.toolTitle,
      })),
    [processedBatch]
  );

  const handleApplyResultRenames = async (renamedById: Record<string, string>) => {
    if (!result) return;
    if (result.splitPages && result.splitPages.length > 0) {
      const updatedSplit = result.splitPages.map((sp) => ({
        ...sp,
        filename: renamedById[`split-${sp.pageNumber}`] ?? sp.filename,
      }));
      const rebuiltZip = await createZipFromRenamedFiles(
        updatedSplit.map((sp) => ({ filename: sp.filename, blob: sp.blob }))
      );
      setResult((prev) =>
        prev
          ? {
              ...prev,
              splitPages: updatedSplit,
              blob: rebuiltZip,
              outputBytesTotal: rebuiltZip.size,
            }
          : prev
      );
      setProcessedBatch((prev) =>
        prev.map((item) => {
          const idx = activeResultBatchIds.indexOf(item.id);
          if (idx >= 0 && updatedSplit[idx]) {
            return { ...item, filename: updatedSplit[idx].filename };
          }
          return item;
        })
      );
      return;
    }

    if (result.renderedImages && result.renderedImages.length > 0) {
      const updatedImgs = result.renderedImages.map((img) => ({
        ...img,
        filename: renamedById[`img-${img.pageNumber}`] ?? img.filename,
      }));
      const nextBlob =
        result.mimeType === 'application/zip'
          ? await createZipFromRenamedFiles(
              updatedImgs.map((img) => ({ filename: img.filename, blob: img.blob }))
            )
          : updatedImgs[0].blob;
      const nextSingleFilename =
        updatedImgs.length === 1 ? updatedImgs[0].filename : result.filename;
      setResult((prev) =>
        prev
          ? {
              ...prev,
              filename: nextSingleFilename,
              renderedImages: updatedImgs,
              blob: nextBlob,
              outputBytesTotal: nextBlob.size,
            }
          : prev
      );
      return;
    }

    const nextName = renamedById['current-result'];
    if (!nextName) return;
    setResult((prev) => (prev ? { ...prev, filename: nextName } : prev));
    setProcessedBatch((prev) =>
      prev.map((item) =>
        activeResultBatchIds.includes(item.id) ? { ...item, filename: nextName } : item
      )
    );
  };

  const handleApplySessionRenames = (renamedById: Record<string, string>) => {
    setProcessedBatch((prev) =>
      prev.map((item) => ({
        ...item,
        filename: renamedById[item.id] ?? item.filename,
      }))
    );
    if (activeResultBatchIds.length === 1 && renamedById[activeResultBatchIds[0]]) {
      const nextName = renamedById[activeResultBatchIds[0]];
      setResult((prev) => (prev ? { ...prev, filename: nextName } : prev));
    }
  };

  const handleDownloadRenamedZip = async (
    entries: { filename: string; blob: Blob }[],
    archiveName: string
  ) => {
    const zipBlob = await createZipFromRenamedFiles(entries);
    triggerDownload(zipBlob, archiveName);
  };

  const moveBatchItem = (index: number, dir: -1 | 1) => {
    setProcessedBatch((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeBatchItem = (id: string) => {
    setProcessedBatch((prev) => prev.filter((item) => item.id !== id));
  };

  const totalInputBytes = files.reduce((acc, f) => acc + f.size, 0);
  const chainOptions = result?.bytes ? CHAIN_SUGGESTIONS[activeTool] ?? [] : [];
  const showSingleLivePreview =
    files.length > 0 &&
    activeTool !== 'images-to-pdf' &&
    activeTool !== 'split' &&
    activeTool !== 'organize' &&
    !(activeTool === 'protect' && detectedEncryption?.encrypted);

  return (
    <section id="workbench" className="pb-20 -mt-10 relative z-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* One-Click Power Recipes Bar */}
        <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          {POWER_RECIPES.map((recipe) => (
            <button
              key={recipe.id}
              type="button"
              onClick={() => void handleActivateRecipe(recipe.id)}
              className="group text-left px-4 py-3 rounded-xl bg-[#111827] hover:bg-[#1E293B] border border-slate-800 hover:border-slate-600 text-white transition-all duration-150 ease-settle hover:-translate-y-0.5 active:scale-[0.99] flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono text-[#FCA5A5]">
                  <Zap className="w-3 h-3 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                  <span>{recipe.stepsLabel}</span>
                </div>
                <p className="font-display text-sm font-semibold text-white truncate mt-0.5">
                  {recipe.title}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>

        {/* Single-Elevation Main Workbench Shell */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/5 overflow-hidden">
          {/* Top Tool Strip */}
          <div className="border-b border-slate-200 bg-[#F8F9FB] px-4 py-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 min-w-max" role="tablist" aria-label="PDF tools">
              {TOOLS.map((tool) => {
                const Icon = TOOL_ICONS[tool.id];
                const active = tool.id === activeTool;
                return (
                  <button
                    key={tool.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      setActiveRecipeNote(null);
                      onSelectTool(tool.id);
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#F87171]' : 'text-slate-400'}`} />
                    <span>{tool.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeRecipeNote && (
            <div className="px-6 py-2.5 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center justify-between gap-4 text-xs text-[#991B1B]">
              <span className="font-medium">{activeRecipeNote}</span>
              <button
                type="button"
                onClick={() => setActiveRecipeNote(null)}
                aria-label="Dismiss recipe note"
                className="text-[#991B1B] hover:text-slate-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Active Tool Header */}
          <div
            key={activeTool}
            className="animate-panel-swap px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <span>{toolDef.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Output: {toolDef.outputLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{toolDef.diagramTag}</span>
              </div>
              <h2 className="font-display text-xl lg:text-2xl font-bold text-slate-900">
                {toolDef.title}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">{toolDef.description}</p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleLoadSample()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-[#F8F9FB] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C81E3A]" />
                <span>
                  {activeTool === 'images-to-pdf'
                    ? 'Load Sample Images'
                    : activeTool === 'merge'
                    ? 'Load 2 Sample PDFs'
                    : 'Load Sample PDF'}
                </span>
              </button>

              {files.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setThumbnails([]);
                    setResult(null);
                    setErrorMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 border border-transparent hover:border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Main 2-Pane Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Stage */}
            <div className="lg:col-span-8 p-6 space-y-6">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    void ingestFileList(e.dataTransfer.files);
                  }
                }}
                className={`relative border border-dashed rounded-xl p-5 text-center transition-colors ${
                  isDragging
                    ? 'border-[#C81E3A] bg-[#C81E3A]/5'
                    : 'border-slate-300 bg-[#F8F9FB]/80 hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={toolDef.accepts}
                  multiple={toolDef.multiple}
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void ingestFileList(e.target.files);
                      e.target.value = '';
                    }
                  }}
                  className="sr-only"
                  id="workbench-file-input"
                />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 text-left">
                    <div
                      className={`w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 transition-transform duration-150 ease-settle ${
                        isDragging ? 'scale-110 -translate-y-0.5 border-[#C81E3A]' : ''
                      }`}
                    >
                      <Upload
                        className={`w-5 h-5 transition-colors ${
                          isDragging ? 'text-[#C81E3A]' : 'text-slate-700'
                        }`}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {activeTool === 'images-to-pdf'
                          ? 'Drop JPG, PNG, or WebP images anywhere'
                          : toolDef.multiple
                          ? 'Drop multiple PDF files here or anywhere on page'
                          : 'Drop your PDF file here or anywhere on page'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Zero server uploads · Instant browser execution
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="workbench-file-input"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#C81E3A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {files.length > 0 && toolDef.multiple ? 'Add More Files' : 'Choose File'}
                  </label>
                </div>
              </div>

              {/* Loaded Files Queue */}
              {files.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span>
                      Loaded Queue ({files.length} {files.length === 1 ? 'file' : 'files'})
                    </span>
                    <span className="font-mono tabular-nums">
                      Total Input: {formatBytes(totalInputBytes)}
                    </span>
                  </div>
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
                    {files.map((file, idx) => (
                      <div
                        key={file.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {file.previewUrl ? (
                            <img
                              src={file.previewUrl}
                              alt={file.name}
                              className="w-9 h-9 rounded object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded bg-[#F8F9FB] border border-slate-200 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-[#C81E3A]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {file.name}
                            </p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums">
                              {formatBytes(file.size)}
                              {typeof file.pageCount === 'number'
                                ? ` · ${file.pageCount} page${file.pageCount === 1 ? '' : 's'}`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {toolDef.multiple && files.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() => moveFile(idx, -1)}
                                disabled={idx === 0}
                                aria-label={`Move ${file.name} up`}
                                className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-slate-100 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveFile(idx, 1)}
                                disabled={idx === files.length - 1}
                                aria-label={`Move ${file.name} down`}
                                className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-slate-100 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFile(file.id)}
                            aria-label={`Remove ${file.name}`}
                            className="p-1.5 text-slate-400 hover:text-[#C81E3A] rounded hover:bg-slate-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Encrypted Status Card when locked PDF is loaded in Protect & Unlock */}
              {activeTool === 'protect' && files.length > 0 && detectedEncryption?.encrypted && (
                <div className="border border-slate-200 rounded-xl bg-[#0B0F17] text-white p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#C81E3A] flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[#FCA5A5]">
                      Encrypted PDF Detected{detectedEncryption.algorithm ? ` · ${detectedEncryption.algorithm}` : ''}
                    </p>
                    <h4 className="font-display text-base font-bold mt-0.5">
                      Document is password-locked
                    </h4>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Enter the user or owner password in the configuration panel on the right to
                      decrypt and remove restrictions locally.
                    </p>
                  </div>
                </div>
              )}

              {/* Live Interactive PDF Page Preview */}
              {showSingleLivePreview && (
                <LivePdfPreview
                  bytes={files[0].bytes}
                  activeTool={activeTool}
                  pageNumber={previewPage}
                  onPageChange={setPreviewPage}
                  isProcessing={isProcessing}
                  wmText={wmText}
                  wmLayout={wmLayout}
                  wmOpacity={wmOpacity}
                  wmColor={wmColor}
                  wmApplyTo={wmApplyTo}
                  numPosition={numPosition}
                  numFormat={numFormat}
                  numStartPage={numStartPage}
                  signatureDataUrl={signatureDataUrl}
                  sigPos={sigPos}
                  sigWidthRatio={sigWidthRatio}
                  onSigPositionChange={setSigPos}
                />
              )}

              {/* Visual Page Thumbnail Grid for Split & Organize */}
              {(activeTool === 'split' || activeTool === 'organize') && files.length > 0 && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <p className="text-xs font-semibold text-slate-900">
                      {activeTool === 'split'
                        ? 'Click pages to select or deselect'
                        : 'Rotate, reorder, or remove individual pages'}
                    </p>
                    {activeTool === 'split' ? (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => selectSplitPreset('all')}
                          className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          All
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => selectSplitPreset('odd')}
                          className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          Odd
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => selectSplitPreset('even')}
                          className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          Even
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => selectSplitPreset('none')}
                          className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={rotateAllThumbs}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F8F9FB] border border-slate-200 rounded text-slate-700 hover:text-slate-900 cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Rotate All 90°</span>
                        </button>
                        <button
                          type="button"
                          onClick={resetOrganizeThumbs}
                          className="px-2.5 py-1 text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          Reset Pages
                        </button>
                      </div>
                    )}
                  </div>

                  {loadingThumbs ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className="h-44 rounded-lg bg-slate-100 animate-pulse border border-slate-200"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {thumbnails.map((thumb, idx) => {
                        const isSplit = activeTool === 'split';
                        const isActive = isSplit ? thumb.selected : !thumb.deleted;

                        return (
                          <div
                            key={`${thumb.pageNumber}-${idx}`}
                            className={`border rounded-lg p-2.5 flex flex-col justify-between transition-colors ${
                              isActive
                                ? isSplit
                                  ? 'border-slate-900 bg-[#F8F9FB]'
                                  : 'border-slate-200 bg-white'
                                : 'border-slate-200 bg-slate-50 opacity-50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                isSplit ? handleToggleSplitThumb(thumb.pageNumber) : undefined
                              }
                              className={`relative aspect-[3/4] bg-white border border-slate-200 rounded overflow-hidden flex items-center justify-center ${
                                isSplit ? 'cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              <img
                                src={thumb.dataUrl}
                                alt={`Page ${thumb.pageNumber}`}
                                style={{ transform: `rotate(${thumb.rotation}deg)` }}
                                className="max-w-full max-h-full object-contain transition-transform duration-150"
                              />
                              {isSplit && thumb.selected && (
                                <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded bg-slate-900 text-white flex items-center justify-center">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </button>

                            <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600">
                              <span>
                                P.{thumb.pageNumber}
                                {thumb.rotation > 0 ? ` (${thumb.rotation}°)` : ''}
                              </span>
                              <span>
                                {thumb.widthPt}×{thumb.heightPt}
                              </span>
                            </div>

                            {activeTool === 'organize' && (
                              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveThumb(idx, -1)}
                                  disabled={idx === 0}
                                  aria-label={`Move page ${thumb.pageNumber} left`}
                                  className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => rotateThumb(idx)}
                                  aria-label={`Rotate page ${thumb.pageNumber} 90 degrees`}
                                  className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  <RotateCw className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleDeleteThumb(idx)}
                                  aria-label={
                                    thumb.deleted
                                      ? `Restore page ${thumb.pageNumber}`
                                      : `Delete page ${thumb.pageNumber}`
                                  }
                                  className={`p-1 cursor-pointer ${
                                    thumb.deleted
                                      ? 'text-[#16A34A] font-semibold'
                                      : 'text-slate-500 hover:text-[#C81E3A]'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveThumb(idx, 1)}
                                  disabled={idx === thumbnails.length - 1}
                                  aria-label={`Move page ${thumb.pageNumber} right`}
                                  className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Output & Chaining Result Box */}
              {result && (
                <div className="animate-result-reveal border-2 border-slate-900 rounded-xl p-5 bg-[#F8F9FB]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#16A34A]">
                        Completed locally in {result.durationMs} ms
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5 break-all">
                        {result.filename}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">{result.summary}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 mt-1.5">
                        {formatBytes(result.inputBytesTotal)} → {formatBytes(result.outputBytesTotal)}
                        {result.pageCount ? ` · ${result.pageCount} pages` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setRenameScope('result');
                          setShowRenamePanel((v) => !v);
                        }}
                        className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          showRenamePanel
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-900 border-slate-300 hover:border-slate-900'
                        }`}
                      >
                        <Tag className="w-4 h-4" />
                        <span>
                          {result.splitPages && result.splitPages.length > 1
                            ? `Batch Rename (${result.splitPages.length})`
                            : result.renderedImages && result.renderedImages.length > 1
                            ? `Batch Rename (${result.renderedImages.length})`
                            : 'Rename Output'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerDownload(result.blob, result.filename)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {result.mimeType === 'application/zip'
                            ? 'Download ZIP'
                            : result.mimeType === 'text/plain'
                            ? 'Download TXT'
                            : 'Download Result'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Integrated Batch Rename Utility */}
                  {showRenamePanel && (
                    <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                      {processedBatch.length > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-600">
                            Rename Scope:
                          </span>
                          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                            <button
                              type="button"
                              onClick={() => setRenameScope('result')}
                              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                renameScope === 'result'
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Current Output ({resultRenameTargets.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenameScope('session')}
                              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                renameScope === 'session'
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Session Batch ({processedBatch.length})
                            </button>
                          </div>
                        </div>
                      )}

                      {renameScope === 'session' && processedBatch.length > 1 ? (
                        <BatchRenamePanel
                          key="session-rename-panel"
                          title="Session Output Batch"
                          subtitle="Rename all processed PDFs and exports from this session, reorder them, or bundle into a ZIP."
                          items={sessionRenameTargets}
                          defaultArchiveName="mypdfconverto_session_batch.zip"
                          allowReorder
                          onMoveItem={moveBatchItem}
                          onRemoveItem={removeBatchItem}
                          onClearAll={() => {
                            setProcessedBatch([]);
                            setRenameScope('result');
                          }}
                          onApplyRenames={handleApplySessionRenames}
                          onDownloadSingle={triggerDownload}
                          onDownloadZip={handleDownloadRenamedZip}
                        />
                      ) : (
                        <BatchRenamePanel
                          key={`result-rename-panel-${result.toolId}-${resultRenameTargets.length}`}
                          title={
                            resultRenameTargets.length > 1
                              ? 'Rename Exported Pages in Batch'
                              : 'Custom Output Filename'
                          }
                          subtitle="Add custom prefixes, suffixes, find/replace rules, or sequential numbering before downloading."
                          items={resultRenameTargets}
                          defaultArchiveName={
                            result.filename.endsWith('.zip')
                              ? result.filename
                              : `${stripExtension(result.filename)}_batch.zip`
                          }
                          onApplyRenames={(map) => void handleApplyResultRenames(map)}
                          onDownloadSingle={triggerDownload}
                          onDownloadZip={handleDownloadRenamedZip}
                        />
                      )}
                    </div>
                  )}

                  {/* Individual Split PDF Pages Quick List */}
                  {result.splitPages && result.splitPages.length > 0 && !showRenamePanel && (
                    <div className="mt-5 pt-4 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-700 mb-2.5">
                        Split PDF Files ({result.splitPages.length})
                      </p>
                      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 max-h-56 overflow-y-auto">
                        {result.splitPages.map((sp) => (
                          <div
                            key={sp.pageNumber}
                            className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono tabular-nums text-slate-400">
                                P.{String(sp.pageNumber).padStart(2, '0')}
                              </span>
                              <span className="font-mono text-slate-800 truncate">
                                {sp.filename}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono tabular-nums text-slate-500">
                                {formatBytes(sp.sizeBytes)}
                              </span>
                              <button
                                type="button"
                                onClick={() => triggerDownload(sp.blob, sp.filename)}
                                className="text-[#C81E3A] hover:underline font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Visual Size Bar for Compression */}
                  {result.toolId === 'compress' && result.inputBytesTotal > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600">
                        <span>Before: {formatBytes(result.inputBytesTotal)}</span>
                        <span>After: {formatBytes(result.outputBytesTotal)}</span>
                      </div>
                      <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#16A34A] rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                8,
                                Math.round(
                                  (result.outputBytesTotal / result.inputBytesTotal) * 100
                                )
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* PDF-to-Images Preview Gallery */}
                  {result.renderedImages && result.renderedImages.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-700 mb-3">
                        Rendered Page Previews ({result.renderedImages.length})
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {result.renderedImages.map((img) => (
                          <div
                            key={img.pageNumber}
                            className="bg-white border border-slate-200 rounded-lg p-2 flex flex-col justify-between"
                          >
                            <img
                              src={img.url}
                              alt={`Rendered page ${img.pageNumber}`}
                              className="w-full aspect-[3/4] object-contain bg-slate-50 rounded"
                            />
                            <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600">
                              <span>P.{img.pageNumber}</span>
                              <button
                                type="button"
                                onClick={() => triggerDownload(img.blob, img.filename)}
                                className="text-[#C81E3A] hover:underline font-sans font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Extract-Text Interactive Viewer */}
                  {result.extractedPages && result.extractedPages.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-slate-200">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                        <input
                          type="search"
                          value={textFilter}
                          onChange={(e) => setTextFilter(e.target.value)}
                          placeholder="Search inside extracted text..."
                          aria-label="Search extracted text"
                          className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg w-full sm:w-64 focus:outline-none focus:border-slate-900"
                        />
                        <button
                          type="button"
                          onClick={handleCopyAllText}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 hover:border-slate-900 rounded-lg text-slate-900 cursor-pointer shrink-0"
                        >
                          {copiedText ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                              <span>Copied to Clipboard</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy All Text</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="max-h-72 overflow-y-auto bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                        {result.extractedPages
                          .filter(
                            (p) =>
                              !textFilter.trim() ||
                              p.text.toLowerCase().includes(textFilter.trim().toLowerCase())
                          )
                          .map((p) => (
                            <div key={p.pageNumber} className="p-4">
                              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 font-mono tabular-nums">
                                <span>Page {p.pageNumber}</span>
                                <span>{p.wordCount} words</span>
                              </div>
                              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                                {p.text || '(No selectable text detected on this page)'}
                              </pre>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* One-Click Chaining Bar */}
                  {chainOptions.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-600 mr-1">
                        Send output directly to:
                      </span>
                      {chainOptions.map((opt) => (
                        <button
                          key={opt.targetId}
                          type="button"
                          onClick={() => handleChainToTool(opt.targetId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 hover:border-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>{opt.label}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Error Banner */}
              {errorMsg && (
                <div
                  role="alert"
                  className="border border-[#C81E3A]/30 bg-[#C81E3A]/5 rounded-xl px-4 py-3 flex items-start gap-2.5 text-sm text-[#991B1B]"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            {/* Right Pane: Tool Configuration & Run Action */}
            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 bg-[#F8F9FB]/60 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <h3 className="font-display text-sm font-bold text-slate-900">Configuration</h3>

                {activeTool === 'merge' && (
                  <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
                    <p>
                      Add two or more PDFs in the queue on the left. Use the up/down arrows to set
                      exact document order before merging.
                    </p>
                    <p className="font-mono tabular-nums text-slate-800 pt-2 border-t border-slate-200">
                      Combined pages: {files.reduce((acc, f) => acc + (f.pageCount ?? 0), 0)}
                    </p>
                  </div>
                )}

                {activeTool === 'sign' && (
                  <div className="space-y-4">
                    <SignaturePad onChange={setSignatureDataUrl} />

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Signature Width ({Math.round(sigWidthRatio * 100)}% of page)
                      </label>
                      <input
                        type="range"
                        min={0.14}
                        max={0.44}
                        step={0.02}
                        value={sigWidthRatio}
                        onChange={(e) => setSigWidthRatio(parseFloat(e.target.value))}
                        className="w-full accent-slate-900"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 p-3 bg-white border border-slate-200 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sigAllPages}
                        onChange={(e) => setSigAllPages(e.target.checked)}
                        className="rounded accent-[#C81E3A]"
                      />
                      <span className="text-xs font-medium text-slate-800">
                        Stamp signature on every page
                      </span>
                    </label>
                  </div>
                )}

                {activeTool === 'protect' && (
                  <div className="space-y-4">
                    {/* Encrypt vs Decrypt Mode Toggle */}
                    <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setProtectMode('encrypt')}
                        className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          protectMode === 'encrypt'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Encrypt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setProtectMode('decrypt')}
                        className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          protectMode === 'decrypt'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Decrypt</span>
                      </button>
                    </div>

                    {protectMode === 'encrypt' ? (
                      <>
                        <div>
                          <label
                            htmlFor="encrypt-user-pass"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            Document Open Password
                          </label>
                          <div className="relative">
                            <input
                              id="encrypt-user-pass"
                              type={showPass ? 'text' : 'password'}
                              value={userPassword}
                              onChange={(e) => setUserPassword(e.target.value)}
                              placeholder="Enter strong password..."
                              className="w-full pl-3 pr-9 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPass((s) => !s)}
                              aria-label={showPass ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                            >
                              {showPass ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          {userPassword.length > 0 && (
                            <p className="mt-1.5 text-[11px] font-medium flex items-center gap-1.5">
                              <ShieldCheck
                                className={`w-3.5 h-3.5 ${
                                  userPassword.length >= 10
                                    ? 'text-[#16A34A]'
                                    : userPassword.length >= 6
                                    ? 'text-[#D97706]'
                                    : 'text-[#C81E3A]'
                                }`}
                              />
                              <span
                                className={
                                  userPassword.length >= 10
                                    ? 'text-[#16A34A]'
                                    : userPassword.length >= 6
                                    ? 'text-[#B45309]'
                                    : 'text-[#C81E3A]'
                                }
                              >
                                {userPassword.length >= 10
                                  ? 'Strong password (10+ characters)'
                                  : userPassword.length >= 6
                                  ? 'Fair password (6+ characters)'
                                  : 'Weak password (use at least 6 characters)'}
                              </span>
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="encrypt-owner-pass"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            Owner / Permissions Password (Optional)
                          </label>
                          <input
                            id="encrypt-owner-pass"
                            type={showPass ? 'text' : 'password'}
                            value={ownerPassword}
                            onChange={(e) => setOwnerPassword(e.target.value)}
                            placeholder="Defaults to open password if blank"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1.5">
                            Encryption Standard
                          </label>
                          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                            {(['AES-256', 'RC4'] as const).map((algo) => (
                              <button
                                key={algo}
                                type="button"
                                onClick={() => setEncryptAlgo(algo)}
                                className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                                  encryptAlgo === algo
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600'
                                }`}
                              >
                                {algo === 'AES-256' ? 'AES-256 (Modern)' : 'RC4 128-bit'}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2 pt-1">
                          <p className="text-xs font-medium text-slate-700">Document Permissions</p>
                          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allowPrint}
                              onChange={(e) => setAllowPrint(e.target.checked)}
                              className="rounded accent-[#C81E3A]"
                            />
                            <span>Allow printing</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allowCopy}
                              onChange={(e) => setAllowCopy(e.target.checked)}
                              className="rounded accent-[#C81E3A]"
                            />
                            <span>Allow copying text &amp; images</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allowModify}
                              onChange={(e) => setAllowModify(e.target.checked)}
                              className="rounded accent-[#C81E3A]"
                            />
                            <span>Allow editing &amp; annotations</span>
                          </label>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor="decrypt-pass"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            PDF Password to Unlock
                          </label>
                          <div className="relative">
                            <input
                              id="decrypt-pass"
                              type={showPass ? 'text' : 'password'}
                              value={decryptPassword}
                              onChange={(e) => setDecryptPassword(e.target.value)}
                              placeholder="Enter user or owner password..."
                              className="w-full pl-3 pr-9 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPass((s) => !s)}
                              aria-label={showPass ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                            >
                              {showPass ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Supports AES-256, AES-128, and RC4 encrypted PDFs. Decryption runs strictly
                          in browser memory—your password is never transmitted.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTool === 'split' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Output Mode
                      </label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setSplitMode('extract')}
                          className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                            splitMode === 'extract'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          Single PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => setSplitMode('split-all')}
                          className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                            splitMode === 'split-all'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          Separate ZIP
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="split-range-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Page Range (e.g. 1-2, 4)
                      </label>
                      <input
                        id="split-range-input"
                        type="text"
                        value={splitRangeInput}
                        onChange={(e) => handleSplitRangeText(e.target.value)}
                        placeholder="1-3, 5"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>
                )}

                {activeTool === 'compress' && (
                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          id: 'balanced',
                          title: 'Balanced (Lossless)',
                          desc: 'Strips redundant object streams while keeping vector fonts 100% sharp.',
                        },
                        {
                          id: 'compact',
                          title: 'Compact (Recommended)',
                          desc: 'Re-encodes heavy pages at crisp 1.45x resolution for major size savings.',
                        },
                        {
                          id: 'extreme',
                          title: 'Maximum Compression',
                          desc: 'Smallest footprint for email attachments and rapid mobile sharing.',
                        },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCompressPreset(preset.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          compressPreset === preset.id
                            ? 'bg-white border-slate-900'
                            : 'bg-white/60 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{preset.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {preset.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                {activeTool === 'images-to-pdf' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Page Size
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        {(['a4', 'letter', 'fit'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setImgPageSize(sz)}
                            className={`py-1.5 text-xs font-medium rounded-md uppercase cursor-pointer ${
                              imgPageSize === sz ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                            }`}
                          >
                            {sz === 'fit' ? 'Fit' : sz}
                          </button>
                        ))}
                      </div>
                    </div>

                    {imgPageSize !== 'fit' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Orientation
                        </label>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                          {(['portrait', 'landscape'] as const).map((ori) => (
                            <button
                              key={ori}
                              type="button"
                              onClick={() => setImgOrientation(ori)}
                              className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                                imgOrientation === ori
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600'
                              }`}
                            >
                              {ori}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Page Margin
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        {(['none', 'small', 'large'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setImgMargin(m)}
                            className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                              imgMargin === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTool === 'pdf-to-images' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Image Format
                      </label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        {(['png', 'jpeg'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setExportImgFormat(fmt)}
                            className={`py-1.5 text-xs font-medium rounded-md uppercase cursor-pointer ${
                              exportImgFormat === fmt
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600'
                            }`}
                          >
                            {fmt === 'jpeg' ? 'JPG' : 'PNG'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Render Resolution
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        {([1, 2, 3] as const).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => setExportImgScale(sc)}
                            className={`py-1.5 text-xs font-medium rounded-md font-mono cursor-pointer ${
                              exportImgScale === sc
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600'
                            }`}
                          >
                            {sc}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTool === 'organize' && (
                  <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
                    <p>
                      Use the page grid to rotate individual pages by 90°, shift page order left or
                      right, or remove unwanted pages before exporting.
                    </p>
                    <p className="font-mono tabular-nums text-slate-800 pt-2 border-t border-slate-200">
                      Remaining pages: {thumbnails.filter((t) => !t.deleted).length}
                    </p>
                  </div>
                )}

                {activeTool === 'watermark' && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="wm-text"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Watermark Text
                      </label>
                      <input
                        id="wm-text"
                        type="text"
                        value={wmText}
                        onChange={(e) => setWmText(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Placement
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        {(['diagonal', 'center', 'tiled'] as const).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => setWmLayout(l)}
                            className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                              wmLayout === l ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Opacity ({Math.round(wmOpacity * 100)}%)
                        </label>
                        <input
                          type="range"
                          min={0.1}
                          max={0.75}
                          step={0.05}
                          value={wmOpacity}
                          onChange={(e) => setWmOpacity(parseFloat(e.target.value))}
                          className="w-full accent-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Size ({wmFontSize}pt)
                        </label>
                        <input
                          type="range"
                          min={20}
                          max={72}
                          step={2}
                          value={wmFontSize}
                          onChange={(e) => setWmFontSize(parseInt(e.target.value, 10))}
                          className="w-full accent-slate-900"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">Ink Color</span>
                      <div className="flex items-center gap-2">
                        {[
                          { hex: '#C81E3A', label: 'Vermilion' },
                          { hex: '#0F172A', label: 'Obsidian' },
                          { hex: '#1D4ED8', label: 'Cobalt' },
                          { hex: '#475569', label: 'Slate' },
                        ].map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            aria-label={c.label}
                            onClick={() => setWmColor(c.hex)}
                            style={{ backgroundColor: c.hex }}
                            className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                              wmColor === c.hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Apply To
                      </label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setWmApplyTo('all')}
                          className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                            wmApplyTo === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                          }`}
                        >
                          All Pages
                        </button>
                        <button
                          type="button"
                          onClick={() => setWmApplyTo('first')}
                          className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                            wmApplyTo === 'first'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          First Page Only
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTool === 'page-numbers' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Position
                      </label>
                      <select
                        value={numPosition}
                        onChange={(e) =>
                          setNumPosition(
                            e.target.value as
                              | 'bottom-center'
                              | 'bottom-right'
                              | 'bottom-left'
                              | 'top-center'
                              | 'top-right'
                          )
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      >
                        <option value="bottom-center">Bottom Center</option>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="top-center">Top Center</option>
                        <option value="top-right">Top Right</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Label Format
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                        {(['1', '1 / N', 'Page 1 of N'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setNumFormat(fmt)}
                            className={`py-1.5 text-[11px] font-medium rounded-md cursor-pointer ${
                              numFormat === fmt ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                            }`}
                          >
                            {fmt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="num-start"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Start Page
                        </label>
                        <input
                          id="num-start"
                          type="number"
                          min={1}
                          value={numStartPage}
                          onChange={(e) => setNumStartPage(Math.max(1, parseInt(e.target.value || '1', 10)))}
                          className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="num-size"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Font Size (pt)
                        </label>
                        <input
                          id="num-size"
                          type="number"
                          min={8}
                          max={18}
                          value={numFontSize}
                          onChange={(e) =>
                            setNumFontSize(Math.min(18, Math.max(8, parseInt(e.target.value || '10', 10))))
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTool === 'metadata' && (
                  <div className="space-y-3">
                    <label className="flex items-center gap-2.5 p-3 bg-white border border-slate-200 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={metaStripAll}
                        onChange={(e) => setMetaStripAll(e.target.checked)}
                        className="rounded accent-[#C81E3A]"
                      />
                      <span className="text-xs font-semibold text-slate-900">
                        Scrub all metadata tags for privacy
                      </span>
                    </label>

                    {!metaStripAll && (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={metaTitle}
                          onChange={(e) => setMetaTitle(e.target.value)}
                          placeholder="Document Title"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={metaAuthor}
                          onChange={(e) => setMetaAuthor(e.target.value)}
                          placeholder="Author Name"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={metaSubject}
                          onChange={(e) => setMetaSubject(e.target.value)}
                          placeholder="Subject"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={metaKeywords}
                          onChange={(e) => setMetaKeywords(e.target.value)}
                          placeholder="Keywords (comma separated)"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    )}
                  </div>
                )}

                {activeTool === 'extract-text' && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Reads selectable text layers from every page locally, preserving line breaks
                    and word counts for instant search, clipboard copy, or TXT export.
                  </p>
                )}
              </div>

              {/* Execution CTA + Progress */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                {isProcessing && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
                      <span>Processing locally...</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C81E3A] transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleRunTool}
                  disabled={isProcessing}
                  className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] disabled:opacity-50 rounded-lg transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] focus-visible:ring-offset-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Running Locally...</span>
                    </>
                  ) : (
                    <span>
                      {activeTool === 'protect'
                        ? protectMode === 'encrypt'
                          ? 'Encrypt & Protect PDF'
                          : 'Decrypt & Unlock PDF'
                        : `Run ${toolDef.title}`}
                    </span>
                  )}
                </button>
              </div>
            </aside>
          </div>
        </div>

        {/* Session Output Batch Rename Bar (Accessible when switching tools or after clearing result) */}
        {!result && processedBatch.length > 0 && (
          <div className="mt-6 space-y-3">
            <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Tag className="w-4 h-4 text-[#C81E3A] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Processed Output Batch ({processedBatch.length}{' '}
                    {processedBatch.length === 1 ? 'file' : 'files'} ready)
                  </p>
                  <p className="text-xs text-slate-500">
                    Batch-rename all processed files from this session and download individually or as a ZIP.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSessionBatchDrawer((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#C81E3A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>
                  {showSessionBatchDrawer ? 'Hide Batch Rename' : 'Open Batch Rename'}
                </span>
              </button>
            </div>

            {showSessionBatchDrawer && (
              <BatchRenamePanel
                title="Session Output Batch"
                subtitle="Apply prefixes, suffixes, and sequential numbering across every output processed in this tab."
                items={sessionRenameTargets}
                defaultArchiveName="mypdfconverto_session_batch.zip"
                allowReorder
                onMoveItem={moveBatchItem}
                onRemoveItem={removeBatchItem}
                onClearAll={() => {
                  setProcessedBatch([]);
                  setShowSessionBatchDrawer(false);
                }}
                onApplyRenames={handleApplySessionRenames}
                onDownloadSingle={triggerDownload}
                onDownloadZip={handleDownloadRenamedZip}
              />
            )}
          </div>
        )}

        {/* Local Session History */}
        {history.length > 0 && (
          <div className="mt-6 bg-white border border-slate-200 rounded-xl px-6 py-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-900">
                Recent Local Conversions (Browser Only)
              </p>
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs text-slate-500 hover:text-slate-900 underline cursor-pointer"
              >
                Clear History
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="py-2 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {item.toolTitle}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600 truncate max-w-xs sm:max-w-md">
                      {item.filename}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {formatBytes(item.inputBytes)} → {formatBytes(item.outputBytes)} ·{' '}
                    {item.durationMs} ms
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt';
import { decryptPDF, isEncrypted } from '@pdfsmaller/pdf-decrypt';
import {
  BatchRenameConfig,
  ExtractedPageText,
  PageThumbnail,
  PdfMetadataInfo,
  RenderedImagePage,
  SplitPdfPage,
} from '../types/pdf';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value >= 100 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${sizes[i]}`;
}

export function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

export function parsePageRange(input: string, maxPages: number): number[] {
  const cleaned = input.trim();
  if (!cleaned) return [];
  const selected = new Set<number>();
  const parts = cleaned.split(',');

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    if (part.includes('-')) {
      const [startRaw, endRaw] = part.split('-').map((s) => parseInt(s.trim(), 10));
      if (!Number.isNaN(startRaw) && !Number.isNaN(endRaw)) {
        const start = Math.max(1, Math.min(startRaw, endRaw));
        const end = Math.min(maxPages, Math.max(startRaw, endRaw));
        for (let p = start; p <= end; p++) {
          selected.add(p);
        }
      }
    } else {
      const pageNum = parseInt(part, 10);
      if (!Number.isNaN(pageNum) && pageNum >= 1 && pageNum <= maxPages) {
        selected.add(pageNum);
      }
    }
  }
  return Array.from(selected).sort((a, b) => a - b);
}

export function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 0.86, g: 0.15, b: 0.15 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return { r, g, b };
}

export async function getPdfPageCount(bytes: Uint8Array): Promise<number | undefined> {
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    return doc.getPageCount();
  } catch (err) {
    const enc = await inspectPdfEncryption(bytes);
    if (enc.encrypted) {
      return undefined;
    }
    throw err;
  }
}

export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadataInfo> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    keywords: doc.getKeywords() ?? '',
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
    pageCount: doc.getPageCount(),
  };
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  maxThumbScale = 0.42
): Promise<PageThumbnail[]> {
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const thumbnails: PageThumbnail[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      // Cap thumbnail canvas width to keep memory crisp & fast
      const scale = Math.min(maxThumbScale, 260 / Math.max(1, baseViewport.width));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      }

      thumbnails.push({
        pageIndex: pageNumber - 1,
        pageNumber,
        widthPt: Math.round(baseViewport.width),
        heightPt: Math.round(baseViewport.height),
        dataUrl: canvas.toDataURL('image/jpeg', 0.82),
        rotation: 0,
        deleted: false,
        selected: true,
      });

      page.cleanup();
    }
  } finally {
    await loadingTask.destroy();
  }

  return thumbnails;
}

export async function renderSinglePagePreview(
  bytes: Uint8Array,
  pageNumber: number,
  targetWidth = 640
): Promise<{ dataUrl: string; widthPt: number; heightPt: number; totalPages: number }> {
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;

  try {
    const safePage = Math.max(1, Math.min(pageNumber, pdf.numPages));
    const page = await pdf.getPage(safePage);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(2.0, targetWidth / Math.max(1, baseViewport.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    }
    page.cleanup();
    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthPt: baseViewport.width,
      heightPt: baseViewport.height,
      totalPages: pdf.numPages,
    };
  } finally {
    await loadingTask.destroy();
  }
}

export async function signPdfDocument(
  bytes: Uint8Array,
  signaturePngDataUrl: string,
  options: {
    pageNumber: number; // 1-based
    xNorm: number; // 0..1 center X from left
    yNorm: number; // 0..1 center Y from top
    widthRatio: number; // 0.12..0.45 of page width
    applyAllPages: boolean;
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pngBytes = Uint8Array.from(
    atob(signaturePngDataUrl.split(',')[1]),
    (c) => c.charCodeAt(0)
  );
  const sigImage = await doc.embedPng(pngBytes);
  const pages = doc.getPages();
  const targetPages = options.applyAllPages
    ? pages
    : [pages[Math.max(0, Math.min(options.pageNumber - 1, pages.length - 1))]];

  for (const page of targetPages) {
    const { width, height } = page.getSize();
    const drawW = width * options.widthRatio;
    const drawH = (sigImage.height / Math.max(1, sigImage.width)) * drawW;

    const x = Math.max(8, Math.min(width - drawW - 8, options.xNorm * width - drawW / 2));
    // PDF Y origin is bottom-left, whereas UI click yNorm is top-left
    const yFromBottom = (1 - options.yNorm) * height - drawH / 2;
    const y = Math.max(8, Math.min(height - drawH - 8, yFromBottom));

    page.drawImage(sigImage, { x, y, width: drawW, height: drawH });
  }

  const outBytes = await doc.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: pages.length };
}

export async function mergePdfDocuments(
  files: { name: string; bytes: Uint8Array }[]
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const merged = await PDFDocument.create();
  merged.setCreator('MyPDFConverto (mypdfconverto.com)');

  for (const file of files) {
    const src = await PDFDocument.load(file.bytes, { ignoreEncryption: true });
    const indices = src.getPageIndices();
    const copiedPages = await merged.copyPages(src, indices);
    for (const page of copiedPages) {
      merged.addPage(page);
    }
  }

  const outBytes = await merged.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: merged.getPageCount() };
}

export async function splitOrExtractPdf(
  bytes: Uint8Array,
  mode: 'extract' | 'split-all',
  selectedPageNumbers: number[],
  baseName: string
): Promise<
  | { kind: 'pdf'; bytes: Uint8Array; pageCount: number; filename: string }
  | {
      kind: 'zip';
      blob: Blob;
      pageCount: number;
      filename: string;
      splitPages: SplitPdfPage[];
    }
> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const validPages = selectedPageNumbers.filter((p) => p >= 1 && p <= total);
  const targets = validPages.length > 0 ? validPages : Array.from({ length: total }, (_, i) => i + 1);

  if (mode === 'extract') {
    const out = await PDFDocument.create();
    out.setCreator('MyPDFConverto (mypdfconverto.com)');
    const copied = await out.copyPages(
      src,
      targets.map((p) => p - 1)
    );
    copied.forEach((page) => out.addPage(page));
    const outBytes = await out.save({ useObjectStreams: true });
    return {
      kind: 'pdf',
      bytes: outBytes,
      pageCount: targets.length,
      filename: `${stripExtension(baseName)}_extracted.pdf`,
    };
  }

  const zip = new JSZip();
  const splitPages: SplitPdfPage[] = [];
  for (const pageNum of targets) {
    const single = await PDFDocument.create();
    single.setCreator('MyPDFConverto (mypdfconverto.com)');
    const [copied] = await single.copyPages(src, [pageNum - 1]);
    single.addPage(copied);
    const singleBytes = await single.save({ useObjectStreams: true });
    const filename = `${stripExtension(baseName)}_page_${String(pageNum).padStart(2, '0')}.pdf`;
    const blob = new Blob([singleBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    zip.file(filename, singleBytes);
    splitPages.push({
      pageNumber: pageNum,
      filename,
      blob,
      sizeBytes: singleBytes.byteLength,
    });
  }
  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return {
    kind: 'zip',
    blob: zipBlob,
    pageCount: targets.length,
    filename: `${stripExtension(baseName)}_split_pages.zip`,
    splitPages,
  };
}

export async function compressPdfDocument(
  bytes: Uint8Array,
  preset: 'balanced' | 'compact' | 'extreme',
  onProgress?: (pct: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number; note: string }> {
  onProgress?.(10);

  // Structural optimization pass first
  const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pageCount = srcDoc.getPageCount();
  const cleanDoc = await PDFDocument.create();
  const copied = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  copied.forEach((p) => cleanDoc.addPage(p));
  const structuralBytes = await cleanDoc.save({ useObjectStreams: true });

  if (preset === 'balanced') {
    onProgress?.(100);
    const bestBytes = structuralBytes.byteLength < bytes.byteLength ? structuralBytes : bytes;
    return {
      bytes: bestBytes,
      pageCount,
      note:
        bestBytes === bytes
          ? 'Document is already structurally dense; lossless copy preserved.'
          : 'Lossless object-stream optimization applied while preserving sharp vector fonts.',
    };
  }

  // Raster optimization pass for image-heavy / scanned PDFs
  const renderScale = preset === 'compact' ? 1.45 : 1.05;
  const jpegQuality = preset === 'compact' ? 0.72 : 0.52;

  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const rasterDoc = await PDFDocument.create();

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      }

      const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
      const jpgBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
      const embedded = await rasterDoc.embedJpg(jpgBytes);
      const outPage = rasterDoc.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      page.cleanup();
      onProgress?.(Math.round(15 + (pageNumber / pdf.numPages) * 80));
    }
  } finally {
    await loadingTask.destroy();
  }

  const rasterBytes = await rasterDoc.save({ useObjectStreams: true });
  onProgress?.(100);

  // Pick smaller between structural and rasterized so user never receives a larger file
  if (rasterBytes.byteLength < structuralBytes.byteLength && rasterBytes.byteLength < bytes.byteLength) {
    return {
      bytes: rasterBytes,
      pageCount,
      note:
        preset === 'compact'
          ? 'Balanced image re-encoding applied for crisp readability and smaller footprint.'
          : 'Aggressive raster compression applied for maximum file-size reduction.',
    };
  }

  const fallbackBytes = structuralBytes.byteLength < bytes.byteLength ? structuralBytes : bytes;
  return {
    bytes: fallbackBytes,
    pageCount,
    note: 'Vector text PDF detected—preserved vector structure to prevent unnecessary file growth.',
  };
}

async function imageBytesToPngOrJpg(
  bytes: Uint8Array,
  mimeType: string
): Promise<{ kind: 'png' | 'jpg'; data: Uint8Array }> {
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return { kind: 'jpg', data: bytes };
  }
  if (mimeType === 'image/png') {
    return { kind: 'png', data: bytes };
  }
  // Convert WebP or other formats to PNG via canvas
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType || 'image/webp' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image format.'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1200;
    canvas.height = img.naturalHeight || 900;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0);
    }
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBytes = Uint8Array.from(atob(pngDataUrl.split(',')[1]), (c) => c.charCodeAt(0));
    return { kind: 'png', data: pngBytes };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function imagesToPdfDocument(
  files: { name: string; bytes: Uint8Array; type: string }[],
  options: {
    pageSize: 'a4' | 'letter' | 'fit';
    orientation: 'portrait' | 'landscape';
    margin: 'none' | 'small' | 'large';
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.create();
  doc.setCreator('MyPDFConverto (mypdfconverto.com)');

  const marginMap = { none: 0, small: 24, large: 48 };
  const marginPt = marginMap[options.margin];

  for (const file of files) {
    const normalized = await imageBytesToPngOrJpg(file.bytes, file.type);
    const embedded =
      normalized.kind === 'jpg'
        ? await doc.embedJpg(normalized.data)
        : await doc.embedPng(normalized.data);

    const imgW = embedded.width;
    const imgH = embedded.height;

    let pageW: number;
    let pageH: number;

    if (options.pageSize === 'fit') {
      pageW = imgW + marginPt * 2;
      pageH = imgH + marginPt * 2;
    } else {
      const baseW = options.pageSize === 'a4' ? 595.28 : 612;
      const baseH = options.pageSize === 'a4' ? 841.89 : 792;
      if (options.orientation === 'landscape') {
        pageW = baseH;
        pageH = baseW;
      } else {
        pageW = baseW;
        pageH = baseH;
      }
    }

    const page = doc.addPage([pageW, pageH]);
    const availW = Math.max(10, pageW - marginPt * 2);
    const availH = Math.max(10, pageH - marginPt * 2);
    const scale = Math.min(availW / imgW, availH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });
  }

  const outBytes = await doc.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: doc.getPageCount() };
}

export async function pdfToImagesExport(
  bytes: Uint8Array,
  format: 'png' | 'jpeg',
  scale: 1 | 2 | 3,
  baseName: string,
  onProgress?: (pct: number) => void
): Promise<{
  pages: RenderedImagePage[];
  downloadBlob: Blob;
  downloadFilename: string;
  mimeType: string;
}> {
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const pages: RenderedImagePage[] = [];
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (format === 'jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Canvas export failed.'))),
          mimeType,
          format === 'jpeg' ? 0.92 : undefined
        );
      });

      const filename = `${stripExtension(baseName)}_page_${String(pageNumber).padStart(2, '0')}.${ext}`;
      pages.push({
        pageNumber,
        filename,
        blob,
        url: URL.createObjectURL(blob),
        width: canvas.width,
        height: canvas.height,
      });

      page.cleanup();
      onProgress?.(Math.round((pageNumber / pdf.numPages) * 90));
    }
  } finally {
    await loadingTask.destroy();
  }

  if (pages.length === 1) {
    onProgress?.(100);
    return {
      pages,
      downloadBlob: pages[0].blob,
      downloadFilename: pages[0].filename,
      mimeType,
    };
  }

  const zip = new JSZip();
  for (const p of pages) {
    zip.file(p.filename, p.blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  onProgress?.(100);

  return {
    pages,
    downloadBlob: zipBlob,
    downloadFilename: `${stripExtension(baseName)}_${ext}_pages.zip`,
    mimeType: 'application/zip',
  };
}

export async function organizePdfPages(
  bytes: Uint8Array,
  configs: { originalIndex: number; rotation: number; deleted: boolean }[]
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const active = configs.filter((c) => !c.deleted);
  if (active.length === 0) {
    throw new Error('At least one page must remain in the document.');
  }

  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  out.setCreator('MyPDFConverto (mypdfconverto.com)');

  const copied = await out.copyPages(
    src,
    active.map((c) => c.originalIndex)
  );

  copied.forEach((page, i) => {
    const existingAngle = page.getRotation().angle;
    const added = active[i].rotation;
    if (added !== 0) {
      page.setRotation(degrees((existingAngle + added) % 360));
    }
    out.addPage(page);
  });

  const outBytes = await out.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: out.getPageCount() };
}

export async function watermarkPdfDocument(
  bytes: Uint8Array,
  options: {
    text: string;
    opacity: number;
    fontSize: number;
    colorHex: string;
    layout: 'diagonal' | 'center' | 'tiled';
    applyTo: 'all' | 'first';
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const cleanText = options.text.trim() || 'CONFIDENTIAL';
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const { r, g, b } = hexToRgbNormalized(options.colorHex);
  const pages = doc.getPages();

  const targetPages = options.applyTo === 'first' ? pages.slice(0, 1) : pages;

  let canUseWinAnsi = true;
  try {
    font.encodeText(cleanText);
  } catch {
    canUseWinAnsi = false;
  }

  if (!canUseWinAnsi) {
    // Render Unicode/non-Latin watermark onto a high-DPI transparent PNG
    const canvas = document.createElement('canvas');
    const measureCtx = canvas.getContext('2d');
    const pxSize = Math.max(36, options.fontSize * 2);
    if (measureCtx) {
      measureCtx.font = `700 ${pxSize}px sans-serif`;
      const m = measureCtx.measureText(cleanText);
      canvas.width = Math.max(120, Math.ceil(m.width) + 40);
      canvas.height = Math.max(80, Math.ceil(pxSize * 1.6));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = `700 ${pxSize}px sans-serif`;
        ctx.fillStyle = options.colorHex;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cleanText, canvas.width / 2, canvas.height / 2);
      }
    }
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBytes = Uint8Array.from(atob(pngDataUrl.split(',')[1]), (c) => c.charCodeAt(0));
    const wmImg = await doc.embedPng(pngBytes);
    const drawW = canvas.width / 2;
    const drawH = canvas.height / 2;

    for (const page of targetPages) {
      const { width, height } = page.getSize();
      if (options.layout === 'center') {
        page.drawImage(wmImg, {
          x: Math.max(16, (width - drawW) / 2),
          y: Math.max(16, (height - drawH) / 2),
          width: drawW,
          height: drawH,
          opacity: options.opacity,
        });
      } else if (options.layout === 'diagonal') {
        const angleRad = Math.PI / 4;
        page.drawImage(wmImg, {
          x: width / 2 - (drawW / 2) * Math.cos(angleRad),
          y: height / 2 - (drawW / 2) * Math.sin(angleRad),
          width: drawW,
          height: drawH,
          opacity: options.opacity,
          rotate: degrees(45),
        });
      } else {
        const stepX = Math.max(160, drawW + 50);
        const stepY = Math.max(120, drawH * 2.2);
        for (let y = 40; y < height; y += stepY) {
          for (let x = 20; x < width; x += stepX) {
            page.drawImage(wmImg, {
              x,
              y,
              width: drawW * 0.65,
              height: drawH * 0.65,
              opacity: options.opacity * 0.85,
              rotate: degrees(32),
            });
          }
        }
      }
    }

    const outBytes = await doc.save({ useObjectStreams: true });
    return { bytes: outBytes, pageCount: doc.getPageCount() };
  }

  for (const page of targetPages) {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(cleanText, options.fontSize);

    if (options.layout === 'center') {
      page.drawText(cleanText, {
        x: Math.max(20, (width - textWidth) / 2),
        y: height / 2 - options.fontSize / 3,
        size: options.fontSize,
        font,
        color: rgb(r, g, b),
        opacity: options.opacity,
      });
    } else if (options.layout === 'diagonal') {
      const angleRad = Math.PI / 4;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      const cx = width / 2;
      const cy = height / 2;
      page.drawText(cleanText, {
        x: cx - (textWidth / 2) * cos,
        y: cy - (textWidth / 2) * sin,
        size: options.fontSize,
        font,
        color: rgb(r, g, b),
        opacity: options.opacity,
        rotate: degrees(45),
      });
    } else {
      const stepX = Math.max(160, textWidth + 70);
      const stepY = Math.max(120, options.fontSize * 3.2);
      for (let y = 40; y < height; y += stepY) {
        for (let x = 20; x < width; x += stepX) {
          page.drawText(cleanText, {
            x,
            y,
            size: Math.max(14, options.fontSize * 0.6),
            font,
            color: rgb(r, g, b),
            opacity: options.opacity * 0.85,
            rotate: degrees(32),
          });
        }
      }
    }
  }

  const outBytes = await doc.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: doc.getPageCount() };
}

export async function addPageNumbersToPdf(
  bytes: Uint8Array,
  options: {
    position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
    format: '1' | '1 / N' | 'Page 1 of N';
    startPage: number;
    fontSize: number;
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const margin = 28;

  pages.forEach((page, idx) => {
    const pageNum = idx + 1;
    if (pageNum < options.startPage) return;

    const { width, height } = page.getSize();
    const label =
      options.format === '1'
        ? `${pageNum}`
        : options.format === '1 / N'
        ? `${pageNum} / ${total}`
        : `Page ${pageNum} of ${total}`;

    const textW = font.widthOfTextAtSize(label, options.fontSize);

    let x = (width - textW) / 2;
    if (options.position.endsWith('left')) x = margin;
    if (options.position.endsWith('right')) x = width - textW - margin;

    const y = options.position.startsWith('top') ? height - margin : margin * 0.75;

    page.drawText(label, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(0.15, 0.2, 0.28),
    });
  });

  const outBytes = await doc.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: total };
}

export async function updateOrStripMetadata(
  bytes: Uint8Array,
  options: {
    title: string;
    author: string;
    subject: string;
    keywords: string;
    stripAll: boolean;
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, src.getPageIndices());
  copied.forEach((p) => out.addPage(p));

  if (options.stripAll) {
    out.setTitle('');
    out.setAuthor('');
    out.setSubject('');
    out.setKeywords([]);
    out.setCreator('');
    out.setProducer('');
  } else {
    out.setTitle(options.title);
    out.setAuthor(options.author);
    out.setSubject(options.subject);
    const kw = options.keywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    out.setKeywords(kw);
    out.setCreator('MyPDFConverto');
    out.setProducer('mypdfconverto.com');
  }

  const outBytes = await out.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: out.getPageCount() };
}

export async function inspectPdfEncryption(bytes: Uint8Array): Promise<{
  encrypted: boolean;
  algorithm?: 'AES-256' | 'RC4';
  version?: number;
  revision?: number;
  keyLength?: number;
}> {
  try {
    return await isEncrypted(bytes);
  } catch {
    return { encrypted: false };
  }
}

export async function encryptPdfDocument(
  bytes: Uint8Array,
  options: {
    userPassword: string;
    ownerPassword?: string;
    algorithm: 'AES-256' | 'RC4';
    allowPrinting: boolean;
    allowCopying: boolean;
    allowModifying: boolean;
  }
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  algorithmUsed: 'AES-256' | 'RC4';
}> {
  const status = await inspectPdfEncryption(bytes);
  if (status.encrypted) {
    throw new Error('This PDF is already password-protected. Switch to Unlock mode to decrypt it first.');
  }

  const trimmedUser = options.userPassword;
  if (!trimmedUser) {
    throw new Error('Enter a document open password before encrypting.');
  }

  const canSubtle = typeof globalThis.crypto !== 'undefined' && Boolean(globalThis.crypto.subtle);
  const effectiveAlgo: 'AES-256' | 'RC4' =
    options.algorithm === 'AES-256' && !canSubtle ? 'RC4' : options.algorithm;

  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pageCount = doc.getPageCount();

  const encryptedBytes = await encryptPDF(bytes, trimmedUser, {
    ownerPassword: options.ownerPassword?.trim() || trimmedUser,
    algorithm: effectiveAlgo,
    allowPrinting: options.allowPrinting,
    allowHighQualityPrint: options.allowPrinting,
    allowCopying: options.allowCopying,
    allowExtraction: options.allowCopying,
    allowModifying: options.allowModifying,
    allowAnnotating: options.allowModifying,
    allowFillingForms: options.allowModifying,
    allowAssembly: options.allowModifying,
  });

  return { bytes: encryptedBytes, pageCount, algorithmUsed: effectiveAlgo };
}

export async function decryptPdfDocument(
  bytes: Uint8Array,
  password: string,
  onProgress?: (pct: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number; method: 'lossless' | 'rendered' }> {
  if (!password) {
    throw new Error('Enter the password required to unlock this PDF.');
  }

  const status = await inspectPdfEncryption(bytes);
  if (!status.encrypted) {
    throw new Error('This PDF is not encrypted.');
  }

  try {
    onProgress?.(35);
    const decrypted = await decryptPDF(bytes, password);
    onProgress?.(90);
    const doc = await PDFDocument.load(decrypted, { ignoreEncryption: true });
    const pageCount = doc.getPageCount();
    onProgress?.(100);
    return { bytes: decrypted, pageCount, method: 'lossless' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('incorrect password')) {
      throw new Error('Incorrect password. Verify your user or owner password and try again.');
    }
    if (!msg.toLowerCase().includes('unsupported')) {
      throw err instanceof Error ? err : new Error('Failed to decrypt PDF.');
    }

    // Fallback for AES-128 (V=4, R=4) PDFs via pdfjs-dist password decryption
    const copy = new Uint8Array(bytes);
    const loadingTask = pdfjsLib.getDocument({ data: copy, password });
    let pdf;
    try {
      pdf = await loadingTask.promise;
    } catch {
      await loadingTask.destroy();
      throw new Error('Incorrect password or unsupported PDF encryption.');
    }

    const outDoc = await PDFDocument.create();
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        }
        const pngDataUrl = canvas.toDataURL('image/png');
        const pngBytes = Uint8Array.from(atob(pngDataUrl.split(',')[1]), (c) => c.charCodeAt(0));
        const img = await outDoc.embedPng(pngBytes);
        const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
        outPage.drawImage(img, {
          x: 0,
          y: 0,
          width: baseViewport.width,
          height: baseViewport.height,
        });
        page.cleanup();
        onProgress?.(Math.round((pageNumber / pdf.numPages) * 95));
      }
      const outBytes = await outDoc.save({ useObjectStreams: true });
      onProgress?.(100);
      return { bytes: outBytes, pageCount: outDoc.getPageCount(), method: 'rendered' };
    } finally {
      await loadingTask.destroy();
    }
  }
}

export async function extractPdfText(
  bytes: Uint8Array,
  onProgress?: (pct: number) => void
): Promise<ExtractedPageText[]> {
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const results: ExtractedPageText[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      let lastY: number | null = null;
      const lines: string[] = [];
      let currentLine = '';

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 5) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && item.str && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
        }
        if (y !== null) lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());

      const text = lines.join('\n');
      const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
      results.push({ pageNumber, text, wordCount });

      page.cleanup();
      onProgress?.(Math.round((pageNumber / pdf.numPages) * 100));
    }
  } finally {
    await loadingTask.destroy();
  }

  return results;
}

export async function generateSamplePdf(
  title = 'Q4_Enterprise_Proposal_Sample.pdf',
  pages = 4
): Promise<{ name: string; bytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.create();
  doc.setTitle('Sample Proposal Document');
  doc.setAuthor('MyPDFConverto Studio');
  doc.setSubject('Sample Multi-Page PDF for Instant Testing');
  doc.setKeywords(['sample', 'proposal', 'mypdfconverto']);
  doc.setCreator('MyPDFConverto Sample Generator');

  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const sectionHeadings = [
    '01. Executive Summary & Local Privacy Brief',
    '02. Performance Benchmarks & Latency Metrics',
    '03. Security Architecture & Metadata Hygiene',
    '04. Rollout Schedule & Verification Checklist',
  ];

  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();

    // Header band
    page.drawRectangle({
      x: 48,
      y: height - 92,
      width: width - 96,
      height: 44,
      color: rgb(0.96, 0.97, 0.98),
      borderColor: rgb(0.86, 0.89, 0.92),
      borderWidth: 1,
    });

    page.drawRectangle({
      x: 48,
      y: height - 92,
      width: 6,
      height: 44,
      color: rgb(0.82, 0.14, 0.18),
    });

    page.drawText('MYPDFCONVERTO · SAMPLE DOCUMENT', {
      x: 66,
      y: height - 68,
      size: 10,
      font: bold,
      color: rgb(0.4, 0.45, 0.53),
    });

    page.drawText(`Page ${i + 1} of ${pages}`, {
      x: width - 115,
      y: height - 68,
      size: 10,
      font: regular,
      color: rgb(0.4, 0.45, 0.53),
    });

    // Title
    const heading = sectionHeadings[i % sectionHeadings.length];
    page.drawText(heading, {
      x: 48,
      y: height - 146,
      size: 20,
      font: bold,
      color: rgb(0.06, 0.09, 0.16),
    });

    const paragraphs = [
      'This sample PDF was generated directly inside your browser so you can test merging, splitting, compressing, rotating, watermarking, metadata scrubbing, and text extraction immediately.',
      'Unlike cloud converters that transfer your documents across external servers, MyPDFConverto performs every geometric transformation locally in client memory.',
      'Try chaining actions: after splitting or rotating pages here, click "Compress Output" or "Add Watermark" to pass this exact PDF straight into the next workflow without downloading twice.',
    ];

    let cursorY = height - 190;
    for (const para of paragraphs) {
      const words = para.split(' ');
      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (regular.widthOfTextAtSize(candidate, 11.5) > width - 96) {
          page.drawText(line, {
            x: 48,
            y: cursorY,
            size: 11.5,
            font: regular,
            color: rgb(0.24, 0.3, 0.38),
          });
          cursorY -= 18;
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) {
        page.drawText(line, {
          x: 48,
          y: cursorY,
          size: 11.5,
          font: regular,
          color: rgb(0.24, 0.3, 0.38),
        });
        cursorY -= 28;
      }
    }

    // Precision grid graphic on page
    page.drawRectangle({
      x: 48,
      y: 180,
      width: width - 96,
      height: 220,
      color: rgb(0.985, 0.988, 0.992),
      borderColor: rgb(0.88, 0.9, 0.93),
      borderWidth: 1,
    });

    page.drawText(`Document Block 0${i + 1} — Verified Vector Canvas`, {
      x: 68,
      y: 368,
      size: 12,
      font: bold,
      color: rgb(0.06, 0.09, 0.16),
    });

    const rows = [
      ['Transfer Overhead', '0 ms (Local Memory)'],
      ['Server Storage', 'None (Zero-Upload)'],
      ['Page Format', 'A4 · 595 x 842 pt'],
      ['Section Index', `0${i + 1} / 0${pages}`],
    ];

    rows.forEach(([label, val], rIdx) => {
      const rowY = 325 - rIdx * 34;
      page.drawLine({
        start: { x: 68, y: rowY - 10 },
        end: { x: width - 68, y: rowY - 10 },
        thickness: 0.75,
        color: rgb(0.9, 0.92, 0.94),
      });
      page.drawText(label, {
        x: 68,
        y: rowY,
        size: 10.5,
        font: regular,
        color: rgb(0.4, 0.45, 0.53),
      });
      page.drawText(val, {
        x: 260,
        y: rowY,
        size: 10.5,
        font: bold,
        color: rgb(0.06, 0.09, 0.16),
      });
    });

    // Footer
    page.drawText('Generated locally by mypdfconverto.com', {
      x: 48,
      y: 52,
      size: 9,
      font: regular,
      color: rgb(0.55, 0.6, 0.68),
    });
  }

  const outBytes = await doc.save({ useObjectStreams: true });
  return { name: title, bytes: outBytes, pageCount: pages };
}

export async function generateSampleImages(): Promise<
  { name: string; bytes: Uint8Array; type: string; previewUrl: string }[]
> {
  const specs = [
    { name: 'scan_receipt_01.png', label: '01. Architectural Spec Sheet', accent: '#C81E3A' },
    { name: 'scan_receipt_02.png', label: '02. Signed Delivery Confirmation', accent: '#0F172A' },
  ];

  const out: { name: string; bytes: Uint8Array; type: string; previewUrl: string }[] = [];

  for (const spec of specs) {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

      ctx.fillStyle = spec.accent;
      ctx.fillRect(48, 48, canvas.width - 96, 18);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText(spec.label, 90, 160);

      ctx.fillStyle = '#64748B';
      ctx.font = '22px sans-serif';
      ctx.fillText('Generated sample image for MyPDFConverto Images-to-PDF engine', 90, 210);

      for (let line = 0; line < 8; line++) {
        ctx.fillStyle = line % 2 === 0 ? '#F1F5F9' : '#E2E8F0';
        ctx.fillRect(90, 290 + line * 84, canvas.width - 180, 42);
      }
    }

    const dataUrl = canvas.toDataURL('image/png');
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
    out.push({
      name: spec.name,
      bytes,
      type: 'image/png',
      previewUrl: dataUrl,
    });
  }

  return out;
}

export function sanitizeFilenameSegment(raw: string): string {
  return raw.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim();
}

export function extractFileExtension(filename: string): string {
  const match = filename.match(/(\.[^./\\]+)$/);
  return match ? match[1] : '.pdf';
}

export function formatSequenceNumber(
  index: number,
  startNumber: number,
  pattern: BatchRenameConfig['numberPattern']
): string {
  if (pattern === 'none') return '';
  const value = Math.max(0, startNumber) + index;
  if (pattern === '1') return String(value);
  if (pattern === '01') return String(value).padStart(2, '0');
  if (pattern === '001') return String(value).padStart(3, '0');
  return `page-${String(value).padStart(2, '0')}`;
}

export function buildRenamedFilename(
  originalFilename: string,
  index: number,
  config: BatchRenameConfig
): string {
  const ext = extractFileExtension(originalFilename);
  let baseStem = config.baseOverride.trim()
    ? sanitizeFilenameSegment(config.baseOverride)
    : sanitizeFilenameSegment(stripExtension(originalFilename));

  if (config.findText) {
    baseStem = baseStem.split(config.findText).join(sanitizeFilenameSegment(config.replaceText));
  }

  if (!baseStem) {
    baseStem = 'document';
  }

  if (config.caseMode === 'lower') {
    baseStem = baseStem.toLowerCase();
  } else if (config.caseMode === 'kebab') {
    baseStem = baseStem
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  } else if (config.caseMode === 'snake') {
    baseStem = baseStem
      .toLowerCase()
      .replace(/[\s-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }

  const cleanPrefix = sanitizeFilenameSegment(config.prefix);
  const cleanSuffix = sanitizeFilenameSegment(config.suffix);
  const numToken = formatSequenceNumber(index, config.startNumber, config.numberPattern);

  const orderedParts: string[] = [];
  if (cleanPrefix) orderedParts.push(cleanPrefix);
  if (numToken && config.numberPosition === 'after-prefix') orderedParts.push(numToken);
  if (baseStem) orderedParts.push(baseStem);
  if (numToken && config.numberPosition === 'after-name') orderedParts.push(numToken);
  if (cleanSuffix) orderedParts.push(cleanSuffix);
  if (numToken && config.numberPosition === 'end') orderedParts.push(numToken);

  const joined = orderedParts.filter(Boolean).join(config.separator);
  const safeStem = sanitizeFilenameSegment(joined) || 'document';
  return `${safeStem}${ext}`;
}

export async function createZipFromRenamedFiles(
  items: { filename: string; blob: Blob }[]
): Promise<Blob> {
  const zip = new JSZip();
  const seen = new Map<string, number>();

  for (const item of items) {
    let targetName = item.filename;
    const count = seen.get(targetName.toLowerCase()) ?? 0;
    if (count > 0) {
      const ext = extractFileExtension(targetName);
      const stem = stripExtension(targetName);
      targetName = `${stem} (${count + 1})${ext}`;
    }
    seen.set(item.filename.toLowerCase(), count + 1);
    zip.file(targetName, item.blob);
  }

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

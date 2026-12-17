export type ToolId =
  | 'merge'
  | 'split'
  | 'compress'
  | 'sign'
  | 'protect'
  | 'images-to-pdf'
  | 'pdf-to-images'
  | 'organize'
  | 'watermark'
  | 'page-numbers'
  | 'metadata'
  | 'extract-text';

export type ToolCategory = 'all' | 'organize' | 'convert' | 'optimize' | 'edit';

export interface ToolDefinition {
  id: ToolId;
  title: string;
  shortLabel: string;
  category: Exclude<ToolCategory, 'all'>;
  categoryLabel: string;
  description: string;
  accepts: string;
  multiple: boolean;
  outputLabel: string;
  diagramTag: string;
  keywords: string[];
}

export interface LoadedFileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  bytes: Uint8Array;
  pageCount?: number;
  previewUrl?: string;
}

export interface PageThumbnail {
  pageIndex: number; // 0-based
  pageNumber: number; // 1-based
  widthPt: number;
  heightPt: number;
  dataUrl: string;
  rotation: number; // added rotation: 0, 90, 180, 270
  deleted: boolean;
  selected: boolean;
}

export interface PdfMetadataInfo {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  pageCount: number;
}

export interface ExtractedPageText {
  pageNumber: number;
  text: string;
  wordCount: number;
}

export interface RenderedImagePage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export interface SplitPdfPage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  sizeBytes: number;
}

export interface WorkbenchResult {
  toolId: ToolId;
  filename: string;
  mimeType: string;
  blob: Blob;
  bytes?: Uint8Array;
  inputBytesTotal: number;
  outputBytesTotal: number;
  pageCount?: number;
  durationMs: number;
  summary: string;
  renderedImages?: RenderedImagePage[];
  extractedPages?: ExtractedPageText[];
  splitPages?: SplitPdfPage[];
}

export type BatchRenameNumberPattern = 'none' | '1' | '01' | '001' | 'page-01';
export type BatchRenameSeparator = '_' | '-' | ' ' | '';
export type BatchRenameCaseMode = 'original' | 'lower' | 'kebab' | 'snake';
export type BatchRenameNumberPosition = 'after-prefix' | 'after-name' | 'end';

export interface BatchRenameConfig {
  prefix: string;
  baseOverride: string;
  findText: string;
  replaceText: string;
  suffix: string;
  numberPattern: BatchRenameNumberPattern;
  numberPosition: BatchRenameNumberPosition;
  startNumber: number;
  separator: BatchRenameSeparator;
  caseMode: BatchRenameCaseMode;
}

export interface ProcessedBatchItem {
  id: string;
  toolId: ToolId;
  toolTitle: string;
  originalFilename: string;
  filename: string;
  mimeType: string;
  blob: Blob;
  sizeBytes: number;
  pageCount?: number;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  toolId: ToolId;
  toolTitle: string;
  filename: string;
  inputBytes: number;
  outputBytes: number;
  durationMs: number;
  timestamp: number;
}

export interface PowerRecipe {
  id: string;
  title: string;
  subtitle: string;
  stepsLabel: string;
  primaryTool: ToolId;
}

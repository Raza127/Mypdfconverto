import { PowerRecipe, ToolDefinition } from '../types/pdf';

export const TOOLS: ToolDefinition[] = [
  {
    id: 'merge',
    title: 'Merge PDF',
    shortLabel: 'Merge',
    category: 'organize',
    categoryLabel: 'Organize',
    description: 'Combine multiple PDFs in any sequence with instant local assembly.',
    accepts: '.pdf,application/pdf',
    multiple: true,
    outputLabel: 'Single PDF',
    diagramTag: 'A + B → AB',
    keywords: ['combine pdf', 'join pdf', 'merge documents'],
  },
  {
    id: 'compress',
    title: 'Compress PDF',
    shortLabel: 'Compress',
    category: 'optimize',
    categoryLabel: 'Optimize',
    description: 'Shrink heavy PDFs with calibrated presets and real KB/MB savings preview.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Smaller PDF',
    diagramTag: '12 MB → 2 MB',
    keywords: ['reduce pdf size', 'shrink pdf', 'optimize pdf'],
  },
  {
    id: 'sign',
    title: 'Sign PDF',
    shortLabel: 'Sign PDF',
    category: 'edit',
    categoryLabel: 'Edit & Security',
    description: 'Draw or type your signature and click anywhere on the live PDF page to place it.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Signed PDF',
    diagramTag: 'Draw → Stamp',
    keywords: ['sign pdf', 'esignature', 'draw signature on pdf'],
  },
  {
    id: 'protect',
    title: 'Protect & Unlock PDF',
    shortLabel: 'Lock / Unlock',
    category: 'edit',
    categoryLabel: 'Edit & Security',
    description: 'Encrypt PDFs with AES-256 passwords & permissions, or unlock protected PDFs locally.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Secured / Unlocked PDF',
    diagramTag: 'AES-256 · Lock/Unlock',
    keywords: ['encrypt pdf', 'decrypt pdf', 'password protect pdf', 'unlock pdf', 'remove pdf password'],
  },
  {
    id: 'split',
    title: 'Split & Extract',
    shortLabel: 'Split',
    category: 'organize',
    categoryLabel: 'Organize',
    description: 'Select visual page thumbnails or page ranges and export as PDF or ZIP.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'PDF / ZIP',
    diagramTag: '1-6 → 2,4',
    keywords: ['extract pages', 'split pdf', 'separate pages'],
  },
  {
    id: 'images-to-pdf',
    title: 'Images to PDF',
    shortLabel: 'Img → PDF',
    category: 'convert',
    categoryLabel: 'Convert',
    description: 'Turn JPG, PNG, and WebP photos or scans into a crisp multi-page PDF.',
    accepts: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
    multiple: true,
    outputLabel: 'Multi-page PDF',
    diagramTag: 'JPG/PNG → PDF',
    keywords: ['jpg to pdf', 'png to pdf', 'webp to pdf'],
  },
  {
    id: 'pdf-to-images',
    title: 'PDF to Images',
    shortLabel: 'PDF → Img',
    category: 'convert',
    categoryLabel: 'Convert',
    description: 'Render pages into high-DPI PNG or JPG files with single or ZIP download.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'PNG / JPG / ZIP',
    diagramTag: 'PDF → 3x PNG',
    keywords: ['pdf to png', 'pdf to jpg', 'render pdf pages'],
  },
  {
    id: 'organize',
    title: 'Rotate & Reorder',
    shortLabel: 'Organize',
    category: 'organize',
    categoryLabel: 'Organize',
    description: 'Rotate individual pages 90°, drag sequence order, and remove unwanted pages.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Organized PDF',
    diagramTag: '90° · Reorder',
    keywords: ['rotate pdf', 'reorder pages', 'delete pdf pages'],
  },
  {
    id: 'watermark',
    title: 'Watermark PDF',
    shortLabel: 'Watermark',
    category: 'edit',
    categoryLabel: 'Edit & Security',
    description: 'Stamp live-previewed diagonal, center, or tiled watermarks across pages.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Stamped PDF',
    diagramTag: 'CONFIDENTIAL',
    keywords: ['stamp pdf', 'confidential watermark', 'draft stamp'],
  },
  {
    id: 'page-numbers',
    title: 'Page Numbers',
    shortLabel: 'Page #',
    category: 'edit',
    categoryLabel: 'Edit & Security',
    description: 'Add clean header or footer page numbering with live placement preview.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Numbered PDF',
    diagramTag: 'Page 1 of N',
    keywords: ['number pdf pages', 'footer pagination', 'pdf bates'],
  },
  {
    id: 'metadata',
    title: 'Metadata & Scrub',
    shortLabel: 'Metadata',
    category: 'edit',
    categoryLabel: 'Edit & Security',
    description: 'Inspect hidden author and software tags, edit fields, or scrub everything clean.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'Clean PDF',
    diagramTag: 'Strip Tags',
    keywords: ['remove pdf metadata', 'edit pdf properties', 'privacy scrub'],
  },
  {
    id: 'extract-text',
    title: 'Extract Text',
    shortLabel: 'Extract Text',
    category: 'convert',
    categoryLabel: 'Convert',
    description: 'Pull clean searchable text page-by-page for instant copy or TXT download.',
    accepts: '.pdf,application/pdf',
    multiple: false,
    outputLabel: 'TXT / Copy',
    diagramTag: 'PDF → TXT',
    keywords: ['pdf to text', 'copy text from pdf', 'pdf reader'],
  },
];

export const POWER_RECIPES: PowerRecipe[] = [
  {
    id: 'email-ready',
    title: 'Email-Ready Pack',
    subtitle: 'Combine multiple files then shrink size for fast attachment delivery.',
    stepsLabel: 'Merge → Compress',
    primaryTool: 'merge',
  },
  {
    id: 'client-confidential',
    title: 'Client-Safe Contract',
    subtitle: 'Stamp a clean watermark, sign directly, and scrub hidden metadata.',
    stepsLabel: 'Sign → Watermark → Scrub',
    primaryTool: 'sign',
  },
  {
    id: 'print-archive',
    title: 'Print-Ready Archive',
    subtitle: 'Fix sideways scans, number every page, and export a uniform PDF.',
    stepsLabel: 'Rotate → Page # → Optimize',
    primaryTool: 'organize',
  },
];

export const CHAIN_SUGGESTIONS: Record<string, { targetId: ToolDefinition['id']; label: string }[]> = {
  merge: [
    { targetId: 'compress', label: 'Compress Output' },
    { targetId: 'page-numbers', label: 'Add Page Numbers' },
    { targetId: 'watermark', label: 'Add Watermark' },
    { targetId: 'sign', label: 'Sign PDF' },
  ],
  sign: [
    { targetId: 'protect', label: 'Encrypt with Password' },
    { targetId: 'watermark', label: 'Add Watermark' },
    { targetId: 'metadata', label: 'Scrub Metadata' },
    { targetId: 'compress', label: 'Compress Output' },
  ],
  protect: [
    { targetId: 'compress', label: 'Compress Unlocked' },
    { targetId: 'sign', label: 'Sign Unlocked' },
    { targetId: 'watermark', label: 'Watermark Unlocked' },
  ],
  split: [
    { targetId: 'compress', label: 'Compress Extracted' },
    { targetId: 'sign', label: 'Sign Output' },
    { targetId: 'pdf-to-images', label: 'Export as Images' },
  ],
  'images-to-pdf': [
    { targetId: 'compress', label: 'Compress PDF' },
    { targetId: 'page-numbers', label: 'Add Page Numbers' },
    { targetId: 'sign', label: 'Sign PDF' },
  ],
  organize: [
    { targetId: 'page-numbers', label: 'Add Page Numbers' },
    { targetId: 'compress', label: 'Compress PDF' },
    { targetId: 'metadata', label: 'Scrub Metadata' },
  ],
  compress: [
    { targetId: 'sign', label: 'Sign PDF' },
    { targetId: 'watermark', label: 'Add Watermark' },
    { targetId: 'metadata', label: 'Scrub Metadata' },
  ],
  watermark: [
    { targetId: 'compress', label: 'Compress Output' },
    { targetId: 'metadata', label: 'Scrub Metadata' },
    { targetId: 'pdf-to-images', label: 'Export as Images' },
  ],
  'page-numbers': [
    { targetId: 'compress', label: 'Compress Output' },
    { targetId: 'watermark', label: 'Add Watermark' },
  ],
  metadata: [
    { targetId: 'compress', label: 'Compress Output' },
  ],
};

export interface ComparisonRow {
  criterion: string;
  myPdfConverto: string;
  cloudCompetitors: string;
}

export const COMPETITIVE_COMPARISON: ComparisonRow[] = [
  {
    criterion: 'Document Privacy',
    myPdfConverto: '100% browser memory · zero server upload',
    cloudCompetitors: 'Uploaded to remote servers & third-party CDNs',
  },
  {
    criterion: 'Live Visual Studio',
    myPdfConverto: 'See real PDF pages, signatures & watermarks live',
    cloudCompetitors: 'Blind form inputs before downloading result',
  },
  {
    criterion: 'Daily Task Limits',
    myPdfConverto: 'Unlimited tasks · no account or paywall',
    cloudCompetitors: '2 tasks per day before upgrade prompt',
  },
  {
    criterion: 'Multi-Step Workflows',
    myPdfConverto: 'One-click tool chaining directly in memory',
    cloudCompetitors: 'Download and re-upload between every tool',
  },
  {
    criterion: 'Draw & Stamp Signature',
    myPdfConverto: 'Built-in signature pad + click-to-place on page',
    cloudCompetitors: 'Locked behind paid e-sign subscriptions',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Do my confidential contracts or IDs ever leave my computer?',
    answer:
      'Never. MyPDFConverto runs the entire PDF assembly, rendering, signing, and compression pipeline inside your local browser session. Even if you go offline after opening the page, every tool keeps working.',
  },
  {
    question: 'How does Sign PDF work without creating an account?',
    answer:
      'Draw your signature with a mouse, trackpad, or touch screen (or type a clean script signature), click directly on the live page preview where you want it placed, and export a crisp, permanently embedded PDF immediately.',
  },
  {
    question: 'How does one-click tool chaining save time compared to other PDF sites?',
    answer:
      'On traditional converters, merging files, signing, watermarking, and compressing requires four separate uploads and downloads. Here, clicking "Continue in next tool" passes the generated PDF directly in memory.',
  },
  {
    question: 'Is there any limit on file count or page volume?',
    answer:
      'There are no artificial task counters, watermarks on free exports, or sign-up gates. Practical capacity depends only on your device memory—most laptops handle hundreds of pages smoothly.',
  },
];

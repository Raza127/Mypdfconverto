import { ToolId } from '../types/pdf';

export type SitePage = 'home' | 'about' | 'privacy' | 'terms' | 'disclaimer' | 'contact';

export interface ToolSeoGuide {
  seoTitle: string;
  seoDescription: string;
  heading: string;
  steps: string[];
  bestPractice: string;
}

export const TOOL_SEO_GUIDES: Record<ToolId, ToolSeoGuide> = {
  merge: {
    seoTitle: 'Merge PDF Files Online Free – Zero Upload | MyPDFConverto',
    seoDescription:
      'Combine multiple PDF documents in seconds without uploading files to any server. Reorder pages and download a clean merged PDF on mypdfconverto.com.',
    heading: 'How to Merge Multiple PDFs Safely in Your Browser',
    steps: [
      'Select or drag two or more PDF documents into the Merge PDF workbench queue.',
      'Use the up and down arrow controls to arrange files in the exact reading sequence.',
      'Click Run Merge PDF to combine all pages into one file, then download or chain directly to Compress.',
    ],
    bestPractice:
      'If you are sending combined invoices or contracts over email, chain the merged PDF directly into Compress PDF right after merging to keep attachment sizes under 5 MB.',
  },
  compress: {
    seoTitle: 'Compress PDF Size Online Free – Keep Text Sharp | MyPDFConverto',
    seoDescription:
      'Reduce PDF file size locally in your browser with Balanced, Compact, and Maximum presets. See exact KB saved with zero server uploads.',
    heading: 'How to Reduce PDF Size Without Ruining Readability',
    steps: [
      'Load your heavy PDF document into the Compress PDF tool.',
      'Pick Balanced (lossless object optimization for vector reports) or Compact (1.45x image optimization for scanned PDFs).',
      'Click Run Compress PDF to review exact before-and-after byte savings and download.',
    ],
    bestPractice:
      'Use Balanced mode for text-heavy resumes and legal contracts so fonts stay 100% vector-sharp. Use Compact or Maximum for camera-scanned receipts and image portfolios.',
  },
  sign: {
    seoTitle: 'Sign PDF Online Free – Draw or Type eSignature | MyPDFConverto',
    seoDescription:
      'Draw or type your signature and click anywhere on your live PDF page preview to sign documents privately in your browser on mypdfconverto.com.',
    heading: 'How to Sign a PDF Document Without Creating an Account',
    steps: [
      'Upload the contract or form you want to sign and browse to the signature page in the Live Document Preview.',
      'Draw your signature on the pad (or switch to Type for a script signature) and pick black, blue, or crimson ink.',
      'Click directly on the PDF page preview to position your signature, adjust width, and click Run Sign PDF.',
    ],
    bestPractice:
      'After signing a contract, chain the output straight into Protect & Unlock PDF to lock editing permissions or into Metadata & Scrub to clear software fingerprints.',
  },
  protect: {
    seoTitle: 'Password Protect & Unlock PDF Online (AES-256) | MyPDFConverto',
    seoDescription:
      'Encrypt PDF files with AES-256 passwords and print/copy permissions, or decrypt locked PDFs locally in your browser without uploading passwords.',
    heading: 'How to Encrypt or Unlock a Password-Protected PDF Locally',
    steps: [
      'Load any PDF into Lock / Unlock—the tool automatically detects whether the document is already encrypted.',
      'To lock a file, enter a strong open password, choose AES-256 (recommended) or RC4 128-bit, and set print/copy/edit permissions.',
      'To unlock a file, enter the user or owner password in Decrypt mode and export an unrestricted PDF.',
    ],
    bestPractice:
      'Always prefer AES-256 over legacy RC4 when sharing confidential financial statements or identity records, and set a separate Owner Password if you only want to restrict editing.',
  },
  split: {
    seoTitle: 'Split PDF & Extract Pages Online Free | MyPDFConverto',
    seoDescription:
      'Preview every PDF page visually, select custom ranges like 1-3, 5, and extract into a single PDF or individual ZIP files on mypdfconverto.com.',
    heading: 'How to Extract Specific Pages or Split Every Page Into a ZIP',
    steps: [
      'Drop your multi-page PDF to render interactive thumbnails of every page.',
      'Click pages directly or type a range (such as 1-3, 5) using the All, Odd, or Even shortcuts.',
      'Choose Single PDF to combine selected pages, or Separate ZIP to save each page as its own PDF.',
    ],
    bestPractice:
      'Use Separate ZIP when distributing individual paystubs, certificates, or student scorecards from one master packet.',
  },
  'images-to-pdf': {
    seoTitle: 'Convert JPG, PNG & WebP Images to PDF Free | MyPDFConverto',
    seoDescription:
      'Turn JPG, PNG, and WebP photos or scans into a uniform A4 or US Letter multi-page PDF locally in your browser.',
    heading: 'How to Convert Photos and Scans Into a Print-Ready PDF',
    steps: [
      'Add one or more JPG, PNG, or WebP images and reorder them with the queue arrows.',
      'Select A4, US Letter, or Fit-to-Image sizing along with portrait or landscape orientation and margin width.',
      'Click Run Images to PDF and optionally chain into Compress PDF if camera photos made the PDF large.',
    ],
    bestPractice:
      'Choose Fit-to-Image when combining screenshots of varying dimensions, and A4 Portrait with Small margins when submitting scanned IDs or forms.',
  },
  'pdf-to-images': {
    seoTitle: 'PDF to PNG & JPG High-DPI Converter Free | MyPDFConverto',
    seoDescription:
      'Render PDF pages to sharp 1x, 2x, or 3x PNG and JPG images with instant single-page or ZIP download on mypdfconverto.com.',
    heading: 'How to Export PDF Pages as High-Resolution PNG or JPG Images',
    steps: [
      'Load your PDF document and choose PNG (best for crisp text and diagrams) or JPG (smaller file size).',
      'Pick 1x for quick thumbnails, 2x for web and slide decks, or 3x for high-resolution print graphics.',
      'Save individual rendered pages directly from the gallery or download all pages together as a ZIP archive.',
    ],
    bestPractice:
      'PNG at 2x resolution keeps charts, UI mockups, and typography razor-sharp without JPEG compression artifacts.',
  },
  organize: {
    seoTitle: 'Rotate, Reorder & Delete PDF Pages Free | MyPDFConverto',
    seoDescription:
      'Fix sideways PDF scans, rearrange page order, and delete blank pages visually inside your browser on mypdfconverto.com.',
    heading: 'How to Fix Sideways Scans and Reorder PDF Pages',
    steps: [
      'Drop your PDF to inspect all page thumbnails alongside their page dimensions.',
      'Click the rotate icon on individual pages (or Rotate All 90°), move pages left or right, and mark blank pages for removal.',
      'Click Run Rotate & Reorder to save a clean restructured PDF.',
    ],
    bestPractice:
      'Use Page Numbers right after organizing pages so your final packet has sequential numbering matching the new order.',
  },
  watermark: {
    seoTitle: 'Add Watermark to PDF Online Free – Live Preview | MyPDFConverto',
    seoDescription:
      'Stamp diagonal, centered, or tiled text watermarks onto PDFs with live preview, custom opacity, and Unicode support.',
    heading: 'How to Stamp Custom Watermarks With Live Page Preview',
    steps: [
      'Load your PDF and type your watermark label (such as CONFIDENTIAL, DRAFT, or company name).',
      'Preview diagonal, center, or tiled placement live on top of your actual PDF page while tuning opacity and color.',
      'Choose All Pages or First Page Only, then export your stamped PDF.',
    ],
    bestPractice:
      'An opacity between 18% and 28% in diagonal layout marks ownership clearly while keeping underlying contracts completely legible.',
  },
  'page-numbers': {
    seoTitle: 'Add Page Numbers to PDF Online Free | MyPDFConverto',
    seoDescription:
      'Insert crisp header or footer page numbers (1, 1/N, Page 1 of N) across any PDF starting from any page.',
    heading: 'How to Number PDF Pages Cleanly for Reports & Legal Filings',
    steps: [
      'Load your document and pick a header or footer anchor in the Configuration panel.',
      'Select your preferred format (1, 1 / N, or Page 1 of N) and set Start Page (e.g., 2 to skip a cover sheet).',
      'Verify alignment in the Live Document Preview and click Run Add Page Numbers.',
    ],
    bestPractice:
      'Set Start Page to 2 on proposals or academic papers that include an unnumbered title cover page.',
  },
  metadata: {
    seoTitle: 'Edit or Remove PDF Metadata Online Free | MyPDFConverto',
    seoDescription:
      'Inspect hidden author, title, subject, and software tags inside PDF files, edit properties, or scrub metadata clean for privacy.',
    heading: 'How to Inspect and Scrub Hidden PDF Metadata Before Sharing',
    steps: [
      'Upload any PDF to automatically read its embedded Title, Author, Subject, and Keywords fields.',
      'Edit the fields for search indexing or check "Scrub all metadata tags for privacy" to strip identifying fields.',
      'Click Run Metadata & Scrub to export a clean copy.',
    ],
    bestPractice:
      'Scrubbing metadata before uploading documents publicly removes employee names, internal folder paths, and desktop software versions.',
  },
  'extract-text': {
    seoTitle: 'Extract Text from PDF Online Free – Copy or TXT | MyPDFConverto',
    seoDescription:
      'Extract selectable text page-by-page from PDF documents, search inside results, copy to clipboard, or download as TXT locally.',
    heading: 'How to Extract and Search Text Inside Any PDF Locally',
    steps: [
      'Load a text-based PDF into Extract Text and click Run Extract Text.',
      'Use the built-in search filter to locate specific clauses, numbers, or phrases page by page.',
      'Click Copy All Text to paste directly into an editor or Download TXT for archiving.',
    ],
    bestPractice:
      'Works instantly on digitally created PDFs (invoices, ebooks, contracts). If a file is a flat camera scan with zero selectable text layer, export pages via PDF to Images for visual review.',
  },
};

export interface EditorialArticle {
  id: string;
  category: string;
  readTime: string;
  title: string;
  summary: string;
  paragraphs: string[];
}

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    id: 'reduce-pdf-size-clarity',
    category: 'Optimization Guide',
    readTime: '4 min read',
    title: 'How to Reduce PDF File Size Without Blurring Text or Diagrams',
    summary:
      'Understand the difference between lossless object-stream compression and image rasterization so your PDFs stay crisp under strict email limits.',
    paragraphs: [
      'Most people assume compressing a PDF always lowers image quality, but PDF bloat comes from two completely different sources: unoptimized internal object streams and oversized embedded raster photos. Knowing which one dominates your file lets you shrink documents dramatically without sacrificing readability.',
      'Vector documents exported from Microsoft Word, Google Docs, or accounting suites contain crisp mathematical outlines for fonts and tables. Running Balanced (Lossless) compression on these files strips duplicate resources and packs structural streams cleanly without converting any text into pixels.',
      'By contrast, smartphone scans and camera photos saved inside a PDF can easily hit 15 MB for five pages. Compact mode re-samples embedded raster pages at 1.45x screen resolution using calibrated JPEG encoding—typically cutting file size by 60% to 85% while keeping signatures, stamps, and body paragraphs completely clear.',
    ],
  },
  {
    id: 'aes256-vs-rc4-pdf',
    category: 'Document Security',
    readTime: '5 min read',
    title: 'AES-256 vs. RC4 PDF Encryption: Which Standard Should You Use?',
    summary:
      'Learn how modern PDF 2.0 AES-256 encryption protects sensitive contracts compared to legacy RC4 permissions, and how owner passwords work.',
    paragraphs: [
      'When sending tax filings, NDAs, or employee onboarding packets, password-protecting a PDF is one of the fastest safeguards available. However, not all PDF encryption algorithms offer the same level of defense.',
      'Legacy RC4 128-bit encryption (PDF 1.4+) ensures compatibility with very old desktop readers from the early 2000s, yet cryptographic researchers have long demonstrated weaknesses in RC4 key scheduling. AES-256 (PDF 2.0, ISO 32000-2) uses SHA-256/512 key derivation and 256-bit block encryption via your browser’s Web Crypto engine, making brute-force attacks computationally infeasible.',
      'You can also distinguish between an Open (User) password and an Owner password. Setting an Open password blocks anyone from viewing the file without entering the secret phrase, while an Owner password governs print, copy, and annotation flags in compliant PDF viewers.',
    ],
  },
  {
    id: 'zero-upload-privacy',
    category: 'Privacy Architecture',
    readTime: '3 min read',
    title: 'Why Client-Side Browser Processing Protects Confidential Documents',
    summary:
      'Traditional online PDF converters upload files to remote servers before processing. Browser-native execution removes transfer risk and upload latency altogether.',
    paragraphs: [
      'Every time you upload a passport scan, bank statement, or legal agreement to a traditional cloud converter, your file traverses public networks, lands in temporary object storage on an external data center, and sits there until an automated cleanup job runs.',
      'Client-side PDF processing flips that model completely. Modern browsers expose high-speed binary buffers, offscreen HTML5 canvases, and native Web Crypto primitives directly inside your local tab. Merging, splitting, signing, watermarking, and encrypting happen directly in local RAM at hardware speed.',
      'Because zero bytes are transmitted over the network, there is no upload progress bar, no server queue during peak hours, and zero risk of a third-party server breach exposing your client documents.',
    ],
  },
];

export const PAGE_SEO: Record<SitePage, { title: string; description: string }> = {
  home: {
    title: 'MyPDFConverto – Free Private PDF Converter, Sign, Lock & Compress',
    description:
      'Merge, compress, sign, password-encrypt, split, and convert PDFs directly in your browser on mypdfconverto.com. Zero server uploads, unlimited free tasks.',
  },
  about: {
    title: 'About Us – Client-Side PDF Architecture | MyPDFConverto',
    description:
      'Learn how mypdfconverto.com delivers fast, unlimited PDF conversion, signing, and AES-256 encryption inside your browser with zero server uploads.',
  },
  privacy: {
    title: 'Privacy Policy & AdSense Cookie Disclosure | MyPDFConverto',
    description:
      'Read the Privacy Policy for mypdfconverto.com covering zero-upload local PDF processing, browser storage, and Google AdSense cookie disclosures.',
  },
  terms: {
    title: 'Terms of Service | MyPDFConverto',
    description:
      'Terms of Service governing access and use of the client-side PDF tools and guides on mypdfconverto.com.',
  },
  disclaimer: {
    title: 'Disclaimer | MyPDFConverto',
    description:
      'Important legal, security, and document accuracy disclaimer for users of mypdfconverto.com.',
  },
  contact: {
    title: 'Contact Support | MyPDFConverto',
    description:
      'Contact the MyPDFConverto team for feature requests, bug reports, partnership inquiries, or compliance questions.',
  },
};

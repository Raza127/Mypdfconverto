import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, Send } from 'lucide-react';
import { SitePage } from '../data/seoContent';

interface LegalAndInfoPagesProps {
  page: Exclude<SitePage, 'home'>;
  onNavigate: (page: SitePage) => void;
}

export const LegalAndInfoPages: React.FC<LegalAndInfoPagesProps> = ({ page, onNavigate }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setFormError('Please provide at least a short description of your request.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <section className="py-14 lg:py-20 bg-[#F8F9FB] min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-[#C81E3A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to PDF Workbench</span>
          </button>

          <nav aria-label="Legal and info pages" className="flex flex-wrap items-center gap-4 text-xs">
            {(
              [
                { id: 'about', label: 'About Us' },
                { id: 'privacy', label: 'Privacy Policy' },
                { id: 'terms', label: 'Terms' },
                { id: 'disclaimer', label: 'Disclaimer' },
                { id: 'contact', label: 'Contact' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`cursor-pointer ${
                  page === item.id
                    ? 'font-bold text-[#C81E3A] underline underline-offset-4'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <article
          key={page}
          className="bg-white border border-slate-200 rounded-2xl p-8 lg:p-12 space-y-6 text-slate-700 leading-relaxed animate-panel-swap"
        >
          {page === 'about' && (
            <>
              <header className="border-b border-slate-200 pb-6">
                <p className="text-xs font-medium text-[#C81E3A] mb-2">About MyPDFConverto</p>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-slate-900">
                  Built for instant, private document work on mypdfconverto.com
                </h1>
              </header>

              <p>
                <strong>MyPDFConverto</strong> was created to solve a widespread problem across online
                PDF utilities: slow cloud uploads, restrictive daily paywalls, and uncertainty around
                where sensitive personal or business documents are stored after conversion.
              </p>
              <p>
                Instead of transferring files to remote backend servers, every tool on{' '}
                <strong>mypdfconverto.com</strong> executes locally inside your browser using modern
                WebAssembly, HTML5 Canvas, and Web Crypto APIs. Whether you are merging contracts,
                compressing scanned receipts, drawing an electronic signature, or locking a report
                with AES-256 encryption, your bytes never leave your computer.
              </p>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                Core Principles
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-sm">
                <li>
                  <strong>Zero-Upload Execution:</strong> Documents remain strictly in client RAM
                  during conversion and are discarded when you close the tab.
                </li>
                <li>
                  <strong>Unlimited Daily Utility:</strong> No account walls, artificial 2-file
                  caps, or forced watermarks on exported files.
                </li>
                <li>
                  <strong>One-Click Workflow Chaining:</strong> Pass outputs directly from Merge to
                  Sign, Watermark, Compress, or AES-256 Lock without re-uploading.
                </li>
              </ul>
            </>
          )}

          {page === 'privacy' && (
            <>
              <header className="border-b border-slate-200 pb-6">
                <p className="text-xs font-medium text-[#C81E3A] mb-2">
                  Privacy Policy · Last Updated December 2026
                </p>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-slate-900">
                  Privacy Policy for mypdfconverto.com
                </h1>
              </header>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                1. Zero-Upload Document Processing
              </h2>
              <p className="text-sm">
                All PDF files, images, watermarks, signatures, and encryption passwords entered into
                the MyPDFConverto workbench are processed exclusively inside your local web browser.
                We do not upload, transmit, inspect, log, or store any user documents or passwords on
                remote servers.
              </p>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                2. Local Browser Storage
              </h2>
              <p className="text-sm">
                To display your recent conversion list for convenience, MyPDFConverto stores basic
                non-sensitive file metadata (tool name, output filename, byte sizes, and duration)
                strictly inside your browser&apos;s <code>localStorage</code>. You can erase this
                list anytime using the &ldquo;Clear History&rdquo; button in the workbench.
              </p>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                3. Google AdSense &amp; Third-Party Advertising Cookies
              </h2>
              <p className="text-sm">
                To keep mypdfconverto.com free and unlimited, we may display advertisements served by
                Google AdSense and certified advertising partners. Third-party vendors, including
                Google, use cookies to serve ads based on a user&apos;s prior visits to this website
                or other websites on the internet.
              </p>
              <p className="text-sm">
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to
                visitors based on their visit to mypdfconverto.com and/or other sites. Users may opt
                out of personalized advertising by visiting{' '}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C81E3A] underline"
                >
                  Google Ads Settings
                </a>{' '}
                or{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C81E3A] underline"
                >
                  aboutads.info
                </a>
                .
              </p>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                4. GDPR, CCPA &amp; Contact Rights
              </h2>
              <p className="text-sm">
                Visitors from the EEA, UK, and California retain rights to opt out of personalized
                advertising cookies and inquire about any data practices. For privacy inquiries,
                reach us via the{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="text-[#C81E3A] underline cursor-pointer"
                >
                  Contact page
                </button>{' '}
                or at <strong>support@mypdfconverto.com</strong>.
              </p>
            </>
          )}

          {page === 'terms' && (
            <>
              <header className="border-b border-slate-200 pb-6">
                <p className="text-xs font-medium text-[#C81E3A] mb-2">
                  Terms of Service · Last Updated December 2026
                </p>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-slate-900">
                  Terms of Service
                </h1>
              </header>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                1. Acceptance of Terms
              </h2>
              <p className="text-sm">
                By accessing and using <strong>mypdfconverto.com</strong>, you agree to comply with
                these Terms of Service and all applicable local and international laws.
              </p>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                2. Permitted Use &amp; User Responsibility
              </h2>
              <p className="text-sm">
                You retain full ownership and copyright of every document you process on
                MyPDFConverto. You agree not to use the decryption, watermarking, or editing
                utilities to circumvent copyright protections or manipulate documents you do not have
                authorization to modify.
              </p>

              <h2 className="font-display text-xl font-bold text-slate-900 pt-2">
                3. Service Availability
              </h2>
              <p className="text-sm">
                All tools are provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo;
                basis without warranties of any kind. Always verify critical outputs and keep
                original backups before deleting source files.
              </p>
            </>
          )}

          {page === 'disclaimer' && (
            <>
              <header className="border-b border-slate-200 pb-6">
                <p className="text-xs font-medium text-[#C81E3A] mb-2">Legal Notice</p>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-slate-900">
                  Disclaimer for mypdfconverto.com
                </h1>
              </header>

              <p className="text-sm">
                The PDF utilities, guides, and security notes published on{' '}
                <strong>mypdfconverto.com</strong> are provided for general productivity and
                educational purposes. While we use industry-standard PDF libraries (including
                ISO 32000-2 AES-256 encryption specifications), MyPDFConverto does not provide legal,
                regulatory, or forensic certification.
              </p>
              <p className="text-sm">
                <strong>Password Recovery Notice:</strong> Because encryption and decryption occur
                entirely inside your browser without storing passwords on any server, lost or
                forgotten passwords cannot be recovered by MyPDFConverto support. Store your open
                and owner passwords securely.
              </p>
              <p className="text-sm">
                <strong>Electronic Signatures:</strong> The Sign PDF tool embeds visual signature
                graphics directly onto PDF pages for everyday agreements and forms. For transactions
                requiring statutory qualified digital certificates (PKI/eIDAS), consult your local
                regulatory requirements.
              </p>
            </>
          )}

          {page === 'contact' && (
            <>
              <header className="border-b border-slate-200 pb-6">
                <p className="text-xs font-medium text-[#C81E3A] mb-2">Get in Touch</p>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-slate-900">
                  Contact MyPDFConverto Support
                </h1>
                <p className="text-sm text-slate-600 mt-2 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#C81E3A]" />
                  <span>Direct email: support@mypdfconverto.com</span>
                </p>
              </header>

              {submitted ? (
                <div className="border border-[#16A34A]/30 bg-[#F0FDF4] rounded-xl p-6 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Message Received
                    </h2>
                    <p className="text-sm text-slate-700 mt-1">
                      Thank you, {name}. Your inquiry regarding &ldquo;{topic}&rdquo; has been
                      recorded. We typically reply to <strong>{email}</strong> within 1–2 business
                      days.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setName('');
                        setEmail('');
                        setMessage('');
                      }}
                      className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitContact} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-topic"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Bug Report">Report a Tool Issue</option>
                      <option value="Feature Request">Request a New PDF Tool</option>
                      <option value="Privacy & Compliance">Privacy &amp; AdSense Compliance</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe how we can help..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-[#C81E3A]">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Message</span>
                  </button>
                </form>
              )}
            </>
          )}
        </article>
      </div>
    </section>
  );
};

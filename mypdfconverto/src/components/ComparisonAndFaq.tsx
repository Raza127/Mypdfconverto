import React, { useState } from 'react';
import { Check, Minus, ChevronDown } from 'lucide-react';
import { COMPETITIVE_COMPARISON, FAQ_ITEMS } from '../data/tools';
import { SitePage } from '../data/seoContent';

interface ComparisonAndFaqProps {
  onJumpToWorkbench: () => void;
  onNavigatePage: (page: SitePage) => void;
}

export const ComparisonAndFaq: React.FC<ComparisonAndFaqProps> = ({
  onJumpToWorkbench,
  onNavigatePage,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Competitive Comparison Matrix */}
      <section id="compare" className="py-20 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-[#C81E3A] mb-2">Competitive Advantage</p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              How MyPDFConverto compares to cloud PDF sites
            </h2>
            <p className="text-base text-slate-600 mt-3">
              Designed specifically to solve the three biggest frustrations users hit on legacy
              PDF converters: upload delays, privacy doubts, and daily paywalls.
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8F9FB]">
                  <th className="py-3.5 px-6 text-xs font-semibold text-slate-600">Capability</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slate-900">
                    MyPDFConverto (mypdfconverto.com)
                  </th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slate-500">
                    Traditional Cloud PDF Sites
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {COMPETITIVE_COMPARISON.map((row) => (
                  <tr key={row.criterion} className="hover:bg-[#F8F9FB]/60 transition-colors">
                    <td className="py-4 px-6 font-medium text-slate-900 whitespace-nowrap">
                      {row.criterion}
                    </td>
                    <td className="py-4 px-6 text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <Check className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                        <span>{row.myPdfConverto}</span>
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Minus className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>{row.cloudCompetitors}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SEO & User FAQ */}
      <section id="faq" className="py-20 border-t border-slate-200 bg-[#F8F9FB]">
        <div className="max-w-4xl mx-auto px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-xs font-medium text-[#C81E3A] mb-2">Questions &amp; Answers</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Everything you need to know about local PDF processing
            </h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C81E3A]"
                  >
                    <span className="font-display text-base font-semibold text-slate-900">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ease-settle ${
                        isOpen ? 'rotate-180 text-slate-900' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed animate-panel-swap">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-12 bg-white border border-slate-200 rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Ready to convert your first document?
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Drop any PDF or image batch into the workbench or test with a 1-click sample file.
              </p>
            </div>
            <button
              type="button"
              onClick={onJumpToWorkbench}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch PDF Workbench
            </button>
          </div>
        </div>
      </section>
    </>
  );
};

interface SiteFooterProps {
  onNavigatePage: (page: SitePage) => void;
  onJumpToSection: (sectionId: string) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigatePage,
  onJumpToSection,
}) => {
  return (
    <footer className="border-t border-slate-200 bg-white py-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 text-sm text-slate-500">
        <div>
          <p className="font-display font-bold text-slate-900">MyPDFConverto</p>
          <p className="text-xs text-slate-500 mt-1">
            mypdfconverto.com · Client-side PDF converter, e-signature &amp; AES-256 security studio
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <a
            href="#workbench"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('workbench');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            Workbench
          </a>
          <a
            href="#tools"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('tools');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            All 12 Tools
          </a>
          <a
            href="#guides"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('guides');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            PDF Guides
          </a>
          <a
            href="?page=about"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('about');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            About Us
          </a>
          <a
            href="?page=privacy"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('privacy');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            Privacy Policy
          </a>
          <a
            href="?page=terms"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('terms');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            Terms of Service
          </a>
          <a
            href="?page=disclaimer"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('disclaimer');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            Disclaimer
          </a>
          <a
            href="?page=contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('contact');
            }}
            className="hover:text-slate-900 transition-colors"
          >
            Contact Us
          </a>
        </nav>

        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} mypdfconverto.com. All files processed locally.
        </p>
      </div>
    </footer>
  );
};

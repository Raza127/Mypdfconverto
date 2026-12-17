import React, { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { EDITORIAL_ARTICLES, TOOL_SEO_GUIDES } from '../data/seoContent';
import { ToolId } from '../types/pdf';

interface EditorialGuidesProps {
  activeTool: ToolId;
}

export const EditorialGuides: React.FC<EditorialGuidesProps> = ({ activeTool }) => {
  const guide = TOOL_SEO_GUIDES[activeTool];
  const [expandedArticleId, setExpandedArticleId] = useState<string>(EDITORIAL_ARTICLES[0].id);

  return (
    <section id="guides" className="py-20 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-14">
        {/* Active Tool Step-by-Step How-To Guide */}
        <div
          key={activeTool}
          className="bg-[#F8F9FB] border border-slate-200 rounded-2xl p-8 lg:p-10 animate-panel-swap"
        >
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#C81E3A] mb-2">
              Active Tool Guide · Step-by-Step Instructions
            </p>
            <h2 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 text-balance">
              {guide.heading}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {guide.steps.map((stepText, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="font-mono text-xs font-semibold text-[#C81E3A] mb-2">
                  Step 0{idx + 1}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{stepText}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t border-slate-200 flex items-start gap-3">
            <BookOpen className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
            <p className="text-sm text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Best Practice: </strong>
              {guide.bestPractice}
            </p>
          </div>
        </div>

        {/* Original Editorial Knowledge Base (High-Value Content for Search & AdSense) */}
        <div>
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-medium text-[#C81E3A] mb-2">Document Knowledge Base</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Practical guides on PDF compression, encryption, and privacy
            </h2>
          </div>

          <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
            {EDITORIAL_ARTICLES.map((article) => {
              const isOpen = expandedArticleId === article.id;
              return (
                <article key={article.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedArticleId(isOpen ? '' : article.id)}
                    className="w-full px-6 py-6 text-left flex items-start justify-between gap-4 hover:bg-[#F8F9FB]/70 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                        <span>{article.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.readTime}</span>
                      </div>
                      <h3 className="font-display text-lg lg:text-xl font-bold text-slate-900">
                        {article.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 max-w-3xl">{article.summary}</p>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform duration-200 ease-settle ${
                        isOpen ? 'rotate-180 text-slate-900' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-7 pt-1 space-y-4 max-w-4xl text-sm text-slate-700 leading-relaxed animate-panel-swap">
                      {article.paragraphs.map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

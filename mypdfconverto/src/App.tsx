/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Upload, ArrowRight } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Workbench } from './components/Workbench';
import { ToolDirectory, TOOL_ICONS } from './components/ToolDirectory';
import { WhyLocalSection } from './components/WhyLocalSection';
import { ComparisonAndFaq, SiteFooter } from './components/ComparisonAndFaq';
import { EditorialGuides } from './components/EditorialGuides';
import { LegalAndInfoPages } from './components/LegalAndInfoPages';
import { HeroPdfAnimation } from './components/HeroPdfAnimation';
import { PAGE_SEO, SitePage, TOOL_SEO_GUIDES } from './data/seoContent';
import { TOOLS } from './data/tools';
import { ToolId } from './types/pdf';

const HERO_FEATURED_IDS: ToolId[] = [
  'merge',
  'compress',
  'sign',
  'protect',
  'split',
  'images-to-pdf',
];

const VALID_PAGES: SitePage[] = ['home', 'about', 'privacy', 'terms', 'disclaimer', 'contact'];

function getInitialRoute(): { page: SitePage; tool: ToolId; hasExplicitTool: boolean } {
  try {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get('page') as SitePage | null;
    const toolParam = params.get('tool') as ToolId | null;
    const validTool = TOOLS.some((t) => t.id === toolParam);
    const validPage = pageParam && VALID_PAGES.includes(pageParam) ? pageParam : 'home';
    return {
      page: validPage,
      tool: validTool && toolParam ? toolParam : 'sign',
      hasExplicitTool: Boolean(validTool && toolParam),
    };
  } catch {
    return { page: 'home', tool: 'sign', hasExplicitTool: false };
  }
}

export default function App() {
  const initial = getInitialRoute();
  const [currentPage, setCurrentPage] = useState<SitePage>(initial.page);
  const [activeTool, setActiveTool] = useState<ToolId>(initial.tool);
  const [hasExplicitTool, setHasExplicitTool] = useState<boolean>(initial.hasExplicitTool);
  const [globalDragActive, setGlobalDragActive] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState<File[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  // Sync dynamic <title>, <meta name="description">, og tags, and canonical URL for SEO
  useEffect(() => {
    const seo =
      currentPage === 'home' && hasExplicitTool
        ? {
            title: TOOL_SEO_GUIDES[activeTool].seoTitle,
            description: TOOL_SEO_GUIDES[activeTool].seoDescription,
          }
        : PAGE_SEO[currentPage];

    document.title = seo.title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', seo.description);
    setMeta('meta[property="og:title"]', seo.title);
    setMeta('meta[property="og:description"]', seo.description);
    setMeta('meta[name="twitter:title"]', seo.title);
    setMeta('meta[name="twitter:description"]', seo.description);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      const canonicalHref =
        currentPage !== 'home'
          ? `https://mypdfconverto.com/?page=${currentPage}`
          : hasExplicitTool
          ? `https://mypdfconverto.com/?tool=${activeTool}`
          : 'https://mypdfconverto.com/';
      canonicalEl.setAttribute('href', canonicalHref);
    }
  }, [currentPage, activeTool, hasExplicitTool]);

  // Listen for browser back/forward button navigation
  useEffect(() => {
    const onPopState = () => {
      const route = getInitialRoute();
      setCurrentPage(route.page);
      setActiveTool(route.tool);
      setHasExplicitTool(route.hasExplicitTool);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const updateUrl = (page: SitePage, tool?: ToolId) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('page');
      url.searchParams.delete('tool');
      if (page !== 'home') {
        url.searchParams.set('page', page);
      } else if (tool) {
        url.searchParams.set('tool', tool);
      }
      window.history.pushState({}, '', url.toString());
    } catch {
      // Ignore history push failures in restricted frames
    }
  };

  const navigatePage = (page: SitePage) => {
    setCurrentPage(page);
    if (page !== 'home') {
      updateUrl(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      updateUrl('home', hasExplicitTool ? activeTool : undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const jumpToSection = (sectionId: string) => {
    if (currentPage !== 'home') {
      setCurrentPage('home');
      updateUrl('home', hasExplicitTool ? activeTool : undefined);
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectTool = (id: ToolId, scroll = true) => {
    setActiveTool(id);
    setHasExplicitTool(true);
    setCurrentPage('home');
    updateUrl('home', id);
    if (scroll) {
      setTimeout(() => {
        document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setGlobalDragActive(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setGlobalDragActive(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      dragDepthRef.current = 0;
      setGlobalDragActive(false);
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      setCurrentPage('home');
      setDroppedFiles(Array.from(e.dataTransfer.files));
      setTimeout(() => {
        document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  const heroTools = HERO_FEATURED_IDS.map((id) => TOOLS.find((t) => t.id === id)!);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F172A]">
      <Navbar
        currentPage={currentPage}
        onJumpToSection={jumpToSection}
        onNavigatePage={navigatePage}
      />

      {/* Global Window Drop Overlay */}
      {globalDragActive && (
        <div className="fixed inset-0 z-50 bg-[#0B0F17]/90 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none animate-panel-swap">
          <div className="max-w-lg w-full border-2 border-dashed border-[#EF4444] rounded-2xl p-10 text-center bg-[#111827]">
            <Upload className="w-10 h-10 text-[#F87171] mx-auto mb-3 animate-float-gentle" />
            <p className="font-display text-2xl font-bold text-white">
              Drop files to process locally
            </p>
            <p className="text-sm text-slate-300 mt-1.5">
              Images auto-route to Images-to-PDF · PDFs open directly in your workbench
            </p>
          </div>
        </div>
      )}

      <main className="flex-1">
        {currentPage !== 'home' ? (
          <LegalAndInfoPages page={currentPage} onNavigate={navigatePage} />
        ) : (
          <>
            {/* Dark Obsidian Flagship Hero */}
            <section className="bg-[#0B0F17] text-white pt-12 pb-20 lg:pt-16 lg:pb-24 border-b border-slate-800 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 opacity-[0.07] animate-grid-drift"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                  backgroundSize: '64px 64px',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-[#C81E3A]/20 blur-3xl animate-hero-aura"
              />

              <div className="max-w-7xl mx-auto px-6 lg:px-8 relative">
                <h1 className="sr-only">
                  MyPDFConverto — Free Browser-Native PDF Converter, Sign, Compress &amp; Encrypt
                  Studio
                </h1>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 animate-settle-in">
                    <HeroPdfAnimation
                      activeTool={activeTool}
                      onSelectTool={(id) => handleSelectTool(id, true)}
                    />
                  </div>

                  {/* Quick-Launch Featured Tool Tiles */}
                  <div className="lg:col-span-5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                      {heroTools.map((tool, idx) => {
                        const Icon = TOOL_ICONS[tool.id];
                        const active = activeTool === tool.id;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            style={{ animationDelay: `${idx * 45}ms` }}
                            onClick={() => handleSelectTool(tool.id, true)}
                            className={`animate-settle-in group text-left px-3.5 py-3 rounded-xl border transition-all duration-150 ease-settle flex items-center justify-between gap-2 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98] ${
                              active
                                ? 'bg-[#C81E3A] border-[#C81E3A] text-white'
                                : 'bg-[#111827] border-slate-800 hover:border-slate-500 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                                  active ? 'text-white' : 'text-[#F87171]'
                                }`}
                              />
                              <span className="text-xs font-semibold truncate">
                                {tool.shortLabel}
                              </span>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 opacity-60 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Live 12-Tool Interactive Workbench */}
            <Workbench
              activeTool={activeTool}
              onSelectTool={(id) => handleSelectTool(id, false)}
              fileInputRef={fileInputRef}
              externalDroppedFiles={droppedFiles}
              onConsumeExternalFiles={() => setDroppedFiles(null)}
            />

            {/* Complete Searchable 12-Tool Directory */}
            <ToolDirectory
              activeTool={activeTool}
              onSelectTool={(id) => handleSelectTool(id, true)}
            />

            {/* Tool-Specific How-To Guide & Editorial Knowledge Base */}
            <EditorialGuides activeTool={activeTool} />

            {/* Zero-Upload Architecture & Editorial Studio Visual */}
            <WhyLocalSection />

            {/* Competitive Matrix & FAQ */}
            <ComparisonAndFaq
              onJumpToWorkbench={() => jumpToSection('workbench')}
              onNavigatePage={navigatePage}
            />
          </>
        )}
      </main>

      <SiteFooter onNavigatePage={navigatePage} onJumpToSection={jumpToSection} />
    </div>
  );
}

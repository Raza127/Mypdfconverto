import React from 'react';
import { SitePage } from '../data/seoContent';

interface NavbarProps {
  currentPage: SitePage;
  onJumpToSection: (sectionId: string) => void;
  onNavigatePage: (page: SitePage) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onJumpToSection,
  onNavigatePage,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#0B0F17]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigatePage('home');
          }}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] rounded-sm"
        >
          MyPDFConverto
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <a
            href="#workbench"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('workbench');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Workbench
          </a>
          <a
            href="#tools"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('tools');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            All Tools
          </a>
          <a
            href="#guides"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('guides');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Guides
          </a>
          <a
            href="?page=about"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('about');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              currentPage === 'about' ? 'text-white underline' : ''
            }`}
          >
            About
          </a>
          <a
            href="?page=contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePage('contact');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              currentPage === 'contact' ? 'text-white underline' : ''
            }`}
          >
            Contact
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onJumpToSection('workbench')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#DC2626] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F17]"
          >
            Open Workbench
          </button>
        </div>
      </div>
    </header>
  );
};

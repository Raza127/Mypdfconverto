import React, { useMemo, useState } from 'react';
import {
  Combine,
  Scissors,
  Minimize2,
  ImagePlus,
  Images,
  RotateCw,
  Stamp,
  Hash,
  FileSearch,
  FileText,
  PenTool,
  Lock,
  ArrowUpRight,
  Search,
} from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolCategory, ToolId } from '../types/pdf';

interface ToolDirectoryProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
}

export const TOOL_ICONS: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  merge: Combine,
  split: Scissors,
  compress: Minimize2,
  sign: PenTool,
  protect: Lock,
  'images-to-pdf': ImagePlus,
  'pdf-to-images': Images,
  organize: RotateCw,
  watermark: Stamp,
  'page-numbers': Hash,
  metadata: FileSearch,
  'extract-text': FileText,
};

const CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: 'all', label: 'All 12 Tools' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'edit', label: 'Edit & Security' },
];

export const ToolDirectory: React.FC<ToolDirectoryProps> = ({ activeTool, onSelectTool }) => {
  const [category, setCategory] = useState<ToolCategory>('all');
  const [query, setQuery] = useState('');

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchCat = category === 'all' || tool.category === category;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  return (
    <section id="tools" className="py-20 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#C81E3A] mb-2">Complete Utility Suite</p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              12 local PDF tools engineered for zero-wait workflows
            </h2>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find tool (e.g. sign, compress, jpg)..."
              aria-label="Filter PDF tools"
              className="pl-9 pr-4 py-2 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 w-full sm:w-72"
            />
          </div>
        </div>

        {/* Category Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter tools by category"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F8F9FB] border border-slate-200 rounded-lg mb-8"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {filteredTools.length === 0 ? (
          <div className="border border-slate-200 rounded-xl p-10 text-center bg-[#F8F9FB]">
            <p className="text-sm font-medium text-slate-900 mb-1">No matching tools found</p>
            <p className="text-xs text-slate-500 mb-4">
              Try clearing your search or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTools.map((tool, index) => {
              const Icon = TOOL_ICONS[tool.id];
              const isSelected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className={`group text-left p-6 rounded-xl border transition-all duration-150 ease-settle flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] ${
                    isSelected
                      ? 'bg-[#0B0F17] border-[#0B0F17] text-white'
                      : 'bg-white border-slate-200 hover:border-slate-900 hover:-translate-y-0.5 text-slate-900'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-5">
                      <div
                        className={`flex items-center gap-2 text-xs ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        <span className="font-mono tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{tool.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{tool.diagramTag}</span>
                      </div>
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#C81E3A] text-white'
                            : 'bg-[#F8F9FB] border border-slate-200 text-slate-700 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    <h3 className="font-display text-lg font-bold mb-1.5">{tool.title}</h3>
                    <p
                      className={`text-sm leading-relaxed ${
                        isSelected ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {tool.description}
                    </p>
                  </div>

                  <div
                    className={`mt-5 pt-4 border-t flex items-center justify-between text-xs font-semibold ${
                      isSelected
                        ? 'border-slate-800 text-white'
                        : 'border-slate-100 text-slate-900'
                    }`}
                  >
                    <span>{isSelected ? 'Loaded in Workbench' : `Open ${tool.shortLabel}`}</span>
                    <ArrowUpRight
                      className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                        isSelected ? 'text-[#F87171]' : 'text-slate-400 group-hover:text-[#C81E3A]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eraser,
  FileCheck2,
  Layers,
  Lock,
  Minimize2,
  ShieldCheck,
} from 'lucide-react';

interface PillarItem {
  id: 0 | 1 | 2;
  num: string;
  title: string;
  description: string;
  tag: string;
}

const PILLARS: PillarItem[] = [
  {
    id: 0,
    num: '01.',
    title: 'Zero-Upload Browser Execution',
    description:
      'Files stay strictly inside local client memory. No remote storage buckets, no server logs, and no accidental data retention.',
    tag: 'Client RAM Only · 0 KB Sent',
  },
  {
    id: 1,
    num: '02.',
    title: 'One-Click Workflow Chaining',
    description:
      'Merge documents, add page numbers, stamp a watermark, and compress the output in four straight clicks without downloading intermediate copies.',
    tag: '4-Step In-Memory Chain',
  },
  {
    id: 2,
    num: '03.',
    title: 'Honest Compression & Metadata Control',
    description:
      'See exact byte savings before downloading, and strip hidden author or software fingerprints with a single toggle.',
    tag: 'Exact Byte Math & Scrubbing',
  },
];

const METRICS = [
  { value: '0 KB', label: 'Uploaded to external servers' },
  { value: '12 Tools', label: 'Merge, split, sign, lock, compress & edit' },
  { value: 'Unlimited', label: 'Daily conversions without paywalls' },
  { value: '1-Click', label: 'In-memory chaining between tools' },
];

export const WhyLocalSection: React.FC = () => {
  const [imgError, setImgError] = useState(false);
  const [activePillar, setActivePillar] = useState<0 | 1 | 2>(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [chainStep, setChainStep] = useState(0);

  // Auto-cycle active architectural pillar smoothly unless hovered
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActivePillar((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [paused]);

  // Animate the 4-step chaining relay when pillar 1 is active
  useEffect(() => {
    const relay = window.setInterval(() => {
      setChainStep((prev) => (prev + 1) % 4);
    }, 850);
    return () => window.clearInterval(relay);
  }, []);

  const handlePhotoMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ x: nx * 8, y: ny * 8 });
  };

  return (
    <section
      id="why-local"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="py-20 border-t border-slate-200 bg-[#F8F9FB]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Column: Interactive Editorial Pillars */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#C81E3A] mb-2">
                Why MyPDFConverto Wins on Speed &amp; Trust
              </p>
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 text-balance mb-5">
                Built to eliminate upload waits, queues, and privacy leaks
              </h2>
              <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-xl">
                Most online PDF converters send your contracts, tax records, and ID scans to remote
                cloud servers before throttling you after two tasks. MyPDFConverto executes every
                operation directly inside your browser tab.
              </p>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 bg-white rounded-xl overflow-hidden">
              {PILLARS.map((pillar) => {
                const isActive = activePillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onMouseEnter={() => setActivePillar(pillar.id)}
                    onClick={() => setActivePillar(pillar.id)}
                    className={`w-full text-left px-6 py-5 transition-colors duration-200 ease-settle cursor-pointer relative block ${
                      isActive ? 'bg-[#F8F9FB]' : 'bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <h3
                        className={`font-display text-base font-semibold transition-colors ${
                          isActive ? 'text-[#C81E3A]' : 'text-slate-900'
                        }`}
                      >
                        {pillar.num} {pillar.title}
                      </h3>
                      <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap shrink-0 hidden sm:inline">
                        {pillar.tag}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
                    {isActive && !paused && (
                      <span
                        key={`pillar-prog-${activePillar}`}
                        aria-hidden="true"
                        className="animate-pdf-progress absolute inset-x-0 bottom-0 h-[2px] bg-[#C81E3A]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Smart Drafting Table Studio Visual with Synchronized PDF Overlay */}
          <div className="lg:col-span-6">
            <div
              onMouseMove={handlePhotoMouseMove}
              onMouseLeave={() => setTilt({ x: 0, y: 0 })}
              className="h-full min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-white relative group"
            >
              {!imgError ? (
                <img
                  src="/src/assets/images/editorial_paper_studio_1797502249868.jpg"
                  alt="Precision stacked architectural paper sheets with matte black straightedge and vermilion bookmark ribbon"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  style={{
                    transform: `scale(1.04) translate3d(${-tilt.x}px, ${-tilt.y}px, 0)`,
                  }}
                  className="w-full h-full lg:h-full object-cover transition-transform duration-300 ease-out"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-slate-100 to-slate-200 text-center">
                  <FileCheck2 className="w-10 h-10 text-[#C81E3A] mb-3" />
                  <p className="font-display text-lg font-semibold text-slate-900">
                    Local Precision Document Studio
                  </p>
                  <p className="text-xs text-slate-600 mt-1">mypdfconverto.com</p>
                </div>
              )}

              {/* Subtle Optical Laser Scanner Sweep across Paper Stack */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#C81E3A]/15 to-transparent border-b border-[#C81E3A]/45 animate-scan-sweep"
              />

              {/* Interactive Augmented Overlay Projected onto the White Paper Stack */}
              <div className="pointer-events-none absolute inset-x-6 sm:inset-x-12 top-8 sm:top-10 flex justify-center">
                <div
                  key={activePillar}
                  style={{
                    transform: `translate3d(${tilt.x * 0.5}px, ${tilt.y * 0.5}px, 0)`,
                  }}
                  className="animate-panel-swap w-full max-w-sm bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-4 shadow-lg shadow-slate-900/10 transition-transform duration-200 ease-out"
                >
                  {activePillar === 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-slate-900">
                          BROWSER_SANDBOX.PDF
                        </span>
                        <span className="font-mono font-semibold text-[#16A34A] flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>0 KB Sent</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-[#F8F9FB] border border-slate-200">
                          <p className="font-mono text-[11px] font-bold text-slate-900">LOCAL</p>
                          <p className="text-[10px] text-slate-500">Memory RAM</p>
                        </div>
                        <div className="p-2 rounded-lg bg-[#F8F9FB] border border-slate-200 flex flex-col items-center justify-center">
                          <Lock className="w-4 h-4 text-[#C81E3A]" />
                          <p className="text-[10px] text-slate-500 mt-0.5">Tab Isolated</p>
                        </div>
                        <div className="p-2 rounded-lg bg-[#F0FDF4] border border-[#16A34A]/30">
                          <p className="font-mono text-[11px] font-bold text-[#16A34A]">0 ms</p>
                          <p className="text-[10px] text-slate-600">Upload Wait</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activePillar === 1 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-slate-900">
                          IN-MEMORY WORKFLOW CHAIN
                        </span>
                        <span className="font-mono text-[11px] text-[#C81E3A] font-semibold">
                          1-Click Relay
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        {(['Merge', 'Number', 'Watermark', 'Compress'] as const).map(
                          (stepName, idx) => {
                            const lit = idx === chainStep;
                            return (
                              <React.Fragment key={stepName}>
                                <div
                                  className={`px-2 py-1.5 rounded-md text-[11px] font-mono font-semibold border transition-all duration-200 ${
                                    lit
                                      ? 'bg-[#C81E3A] text-white border-[#C81E3A] scale-105'
                                      : 'bg-[#F8F9FB] text-slate-600 border-slate-200'
                                  }`}
                                >
                                  {stepName}
                                </div>
                                {idx < 3 && (
                                  <ArrowRight
                                    className={`w-3 h-3 shrink-0 transition-colors ${
                                      idx < chainStep ? 'text-[#C81E3A]' : 'text-slate-300'
                                    }`}
                                  />
                                )}
                              </React.Fragment>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {activePillar === 2 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-slate-900 flex items-center gap-1.5">
                          <Minimize2 className="w-3.5 h-3.5 text-[#C81E3A]" />
                          <span>4.8 MB → 620 KB</span>
                        </span>
                        <span className="font-mono font-bold text-[#16A34A]">-87%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                        <div className="h-full w-full bg-[#16A34A] animate-pdf-shrink" />
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-slate-600">
                        <span className="flex items-center gap-1">
                          <Eraser className="w-3 h-3 text-[#C81E3A]" />
                          <span>Author &amp; Producer Tags</span>
                        </span>
                        <span className="text-[#16A34A] font-semibold flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>Scrubbed</span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-6">
                <p className="text-xs text-slate-200 font-medium flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-[#F87171]" />
                  <span>Client-Side Architecture · mypdfconverto.com</span>
                </p>
                <p className="font-display text-lg font-semibold text-white mt-0.5">
                  Your hardware processes the file. Zero bytes leave your device.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Metric Strip cleanly separated below hero/split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {METRICS.map((metric, idx) => (
            <div
              key={metric.value}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="animate-settle-in bg-white border border-slate-200 hover:border-slate-900 rounded-xl p-5 transition-all duration-200 ease-settle hover:-translate-y-0.5"
            >
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {metric.value}
              </p>
              <p className="text-xs text-slate-500 mt-1">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

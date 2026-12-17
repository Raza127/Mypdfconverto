import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Download,
  FileArchive,
  RotateCcw,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  BatchRenameCaseMode,
  BatchRenameConfig,
  BatchRenameNumberPattern,
  BatchRenameNumberPosition,
  BatchRenameSeparator,
} from '../types/pdf';
import {
  buildRenamedFilename,
  formatBytes,
  sanitizeFilenameSegment,
} from '../utils/pdfEngine';

export interface BatchRenameTargetItem {
  id: string;
  originalFilename: string;
  currentFilename: string;
  sizeBytes: number;
  blob: Blob;
  metaLabel?: string;
}

interface BatchRenamePanelProps {
  title: string;
  subtitle: string;
  items: BatchRenameTargetItem[];
  defaultArchiveName?: string;
  allowReorder?: boolean;
  onMoveItem?: (index: number, dir: -1 | 1) => void;
  onRemoveItem?: (id: string) => void;
  onClearAll?: () => void;
  onApplyRenames: (renamedById: Record<string, string>) => void;
  onDownloadSingle: (blob: Blob, filename: string) => void;
  onDownloadZip: (entries: { filename: string; blob: Blob }[], archiveName: string) => Promise<void>;
}

const DEFAULT_CONFIG: BatchRenameConfig = {
  prefix: '',
  baseOverride: '',
  findText: '',
  replaceText: '',
  suffix: '',
  numberPattern: '01',
  numberPosition: 'end',
  startNumber: 1,
  separator: '_',
  caseMode: 'original',
};

export const BatchRenamePanel: React.FC<BatchRenamePanelProps> = ({
  title,
  subtitle,
  items,
  defaultArchiveName = 'mypdfconverto_batch.zip',
  allowReorder = false,
  onMoveItem,
  onRemoveItem,
  onClearAll,
  onApplyRenames,
  onDownloadSingle,
  onDownloadZip,
}) => {
  const [config, setConfig] = useState<BatchRenameConfig>(() => ({
    ...DEFAULT_CONFIG,
    numberPattern: items.length > 1 ? '01' : 'none',
  }));
  const [manualOverrides, setManualOverrides] = useState<Record<string, string>>({});
  const [archiveName, setArchiveName] = useState(defaultArchiveName);
  const [justApplied, setJustApplied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const previewNames = useMemo(() => {
    const map: Record<string, string> = {};
    items.forEach((item, idx) => {
      const override = manualOverrides[item.id];
      if (override !== undefined && override.trim().length > 0) {
        map[item.id] = override.trim();
      } else {
        map[item.id] = buildRenamedFilename(item.originalFilename, idx, config);
      }
    });
    return map;
  }, [items, config, manualOverrides]);

  const applyPreset = (preset: 'numbered' | 'date' | 'final' | 'slug' | 'reset') => {
    setManualOverrides({});
    if (preset === 'reset') {
      setConfig({
        ...DEFAULT_CONFIG,
        numberPattern: items.length > 1 ? '01' : 'none',
      });
      return;
    }
    if (preset === 'numbered') {
      setConfig((prev) => ({
        ...prev,
        numberPattern: '01',
        numberPosition: 'end',
        startNumber: 1,
        separator: '_',
      }));
      return;
    }
    if (preset === 'date') {
      const today = new Date().toISOString().slice(0, 10);
      setConfig((prev) => ({
        ...prev,
        prefix: today,
        separator: '_',
      }));
      return;
    }
    if (preset === 'final') {
      setConfig((prev) => ({
        ...prev,
        suffix: 'final',
        separator: '_',
      }));
      return;
    }
    setConfig((prev) => ({
      ...prev,
      caseMode: 'kebab',
      separator: '-',
    }));
  };

  const handleApplyNames = () => {
    onApplyRenames(previewNames);
    setJustApplied(true);
    setTimeout(() => setJustApplied(false), 1800);
  };

  const handleApplyAndDownload = async () => {
    onApplyRenames(previewNames);
    if (items.length === 1) {
      const single = items[0];
      onDownloadSingle(single.blob, previewNames[single.id] || single.currentFilename);
      return;
    }
    setIsZipping(true);
    try {
      const cleanArchive = sanitizeFilenameSegment(archiveName.replace(/\.zip$/i, '')) || 'mypdfconverto_batch';
      const entries = items.map((item) => ({
        filename: previewNames[item.id] || item.currentFilename,
        blob: item.blob,
      }));
      await onDownloadZip(entries, `${cleanArchive}.zip`);
    } finally {
      setIsZipping(false);
    }
  };

  if (items.length === 0) return null;

  return (
    <div className="animate-panel-swap border border-slate-200 rounded-xl bg-white overflow-hidden">
      {/* Header Bar */}
      <div className="px-5 py-4 bg-[#F8F9FB] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Tag className="w-3.5 h-3.5 text-[#C81E3A]" />
            <span>Batch Rename Utility</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {items.length} output {items.length === 1 ? 'file' : 'files'}
            </span>
          </div>
          <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">{title}</h3>
          <p className="text-xs text-slate-600">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => applyPreset('reset')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Pattern</span>
          </button>
          {onClearAll && items.length > 1 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#C81E3A] bg-white border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Batch</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Presets */}
      <div className="px-5 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Quick Patterns:</span>
        {(
          [
            { id: 'numbered', label: '01, 02 Sequence' },
            { id: 'date', label: 'Date Prefix' },
            { id: 'final', label: '_final Suffix' },
            { id: 'slug', label: 'kebab-case' },
          ] as const
        ).map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-[#F8F9FB] hover:bg-slate-900 hover:text-white border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Pattern Controls Grid */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b border-slate-200 bg-[#F8F9FB]/50">
        <div>
          <label
            htmlFor="rename-prefix"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Custom Prefix
          </label>
          <input
            id="rename-prefix"
            type="text"
            value={config.prefix}
            onChange={(e) => setConfig((p) => ({ ...p, prefix: e.target.value }))}
            placeholder="e.g. 2026 or ClientA"
            className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
          />
        </div>

        <div>
          <label
            htmlFor="rename-base"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Base Name Override (Optional)
          </label>
          <input
            id="rename-base"
            type="text"
            value={config.baseOverride}
            onChange={(e) => setConfig((p) => ({ ...p, baseOverride: e.target.value }))}
            placeholder="Leave blank to keep original stem"
            className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
          />
        </div>

        <div>
          <label
            htmlFor="rename-suffix"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Custom Suffix
          </label>
          <input
            id="rename-suffix"
            type="text"
            value={config.suffix}
            onChange={(e) => setConfig((p) => ({ ...p, suffix: e.target.value }))}
            placeholder="e.g. final or signed"
            className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="rename-find"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Find Text
            </label>
            <input
              id="rename-find"
              type="text"
              value={config.findText}
              onChange={(e) => setConfig((p) => ({ ...p, findText: e.target.value }))}
              placeholder="e.g. _Sample"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label
              htmlFor="rename-replace"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Replace With
            </label>
            <input
              id="rename-replace"
              type="text"
              value={config.replaceText}
              onChange={(e) => setConfig((p) => ({ ...p, replaceText: e.target.value }))}
              placeholder="e.g. _Final"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="rename-number-pattern"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Numbering Pattern
          </label>
          <div className="flex items-center gap-2">
            <select
              id="rename-number-pattern"
              value={config.numberPattern}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  numberPattern: e.target.value as BatchRenameNumberPattern,
                }))
              }
              className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            >
              <option value="none">No Numbering</option>
              <option value="1">1, 2, 3</option>
              <option value="01">01, 02, 03</option>
              <option value="001">001, 002, 003</option>
              <option value="page-01">page-01, page-02</option>
            </select>
            <input
              type="number"
              min={0}
              aria-label="Starting number"
              title="Starting number"
              disabled={config.numberPattern === 'none'}
              value={config.startNumber}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  startNumber: Math.max(0, parseInt(e.target.value || '1', 10)),
                }))
              }
              className="w-16 px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg disabled:opacity-40 focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="rename-num-pos"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Number Placement
            </label>
            <select
              id="rename-num-pos"
              disabled={config.numberPattern === 'none'}
              value={config.numberPosition}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  numberPosition: e.target.value as BatchRenameNumberPosition,
                }))
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg disabled:opacity-40 focus:outline-none focus:border-slate-900"
            >
              <option value="end">At End</option>
              <option value="after-name">After Name</option>
              <option value="after-prefix">After Prefix</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="rename-separator"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Separator
            </label>
            <select
              id="rename-separator"
              value={config.separator}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  separator: e.target.value as BatchRenameSeparator,
                }))
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            >
              <option value="_">Underscore (_)</option>
              <option value="-">Hyphen (-)</option>
              <option value=" ">Space ( )</option>
              <option value="">None</option>
            </select>
          </div>
        </div>

        <div className="md:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-700">Case Format:</span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {(
                [
                  { id: 'original', label: 'Original' },
                  { id: 'lower', label: 'lowercase' },
                  { id: 'kebab', label: 'kebab-case' },
                  { id: 'snake', label: 'snake_case' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({ ...p, caseMode: mode.id as BatchRenameCaseMode }))
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    config.caseMode === mode.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Click any target filename below to fine-tune individually.
          </p>
        </div>
      </div>

      {/* Live Preview Table */}
      <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 bg-white">
        {items.map((item, idx) => {
          const nextName = previewNames[item.id] || item.currentFilename;
          const isModified = nextName !== item.currentFilename;

          return (
            <div
              key={item.id}
              className="px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#F8F9FB]/70 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 md:w-[42%]">
                <span className="font-mono tabular-nums text-xs text-slate-400 w-6 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-xs text-slate-500 truncate" title={item.originalFilename}>
                    {item.originalFilename}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-400">
                    {formatBytes(item.sizeBytes)}
                    {item.metaLabel ? ` · ${item.metaLabel}` : ''}
                  </p>
                </div>
              </div>

              <div className="hidden md:flex items-center justify-center shrink-0 text-slate-300">
                <ArrowRight className="w-4 h-4" />
              </div>

              <div className="flex-1 flex items-center gap-2 min-w-0">
                <input
                  type="text"
                  aria-label={`New filename for ${item.originalFilename}`}
                  value={nextName}
                  onChange={(e) =>
                    setManualOverrides((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  className={`flex-1 min-w-0 px-3 py-1.5 text-xs font-mono border rounded-lg focus:outline-none focus:border-slate-900 ${
                    isModified
                      ? 'bg-[#FEF2F2]/40 border-[#C81E3A]/40 text-slate-900 font-semibold'
                      : 'bg-[#F8F9FB] border-slate-200 text-slate-800'
                  }`}
                />

                {allowReorder && items.length > 1 && onMoveItem && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${nextName} up`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label={`Move ${nextName} down`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onDownloadSingle(item.blob, nextName)}
                  title={`Download ${nextName}`}
                  aria-label={`Download ${nextName}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 hover:border-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#C81E3A]" />
                  <span>Save</span>
                </button>

                {onRemoveItem && items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${nextName} from batch`}
                    className="p-1.5 text-slate-400 hover:text-[#C81E3A] rounded hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Action Bar */}
      <div className="px-5 py-4 bg-[#F8F9FB] border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {items.length > 1 ? (
          <div className="flex items-center gap-2 min-w-0">
            <label
              htmlFor="batch-archive-name"
              className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0"
            >
              ZIP Archive:
            </label>
            <input
              id="batch-archive-name"
              type="text"
              value={archiveName}
              onChange={(e) => setArchiveName(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg w-52 focus:outline-none focus:border-slate-900"
            />
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Apply your custom name before downloading or chaining to the next PDF tool.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleApplyNames}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:border-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {justApplied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Names Applied</span>
              </>
            ) : (
              <span>Apply Names</span>
            )}
          </button>

          <button
            type="button"
            disabled={isZipping}
            onClick={() => void handleApplyAndDownload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {items.length > 1 ? (
              <>
                <FileArchive className="w-3.5 h-3.5" />
                <span>
                  {isZipping
                    ? 'Building ZIP...'
                    : `Download Renamed ZIP (${items.length})`}
                </span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Apply &amp; Download</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  X,
  ArrowRight,
  Trash2,
  Loader2,
} from 'lucide-react';
import type {
  SummaryDepth,
  SummaryFocus,
  SummaryRecord,
} from '../types/summary';
import { SAMPLE_DOCUMENTS } from '../lib/sampleDocuments';
import { countTextStats, formatBytes, formatShortDate } from '../lib/formatters';

interface SourcePanelProps {
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;
  pastedText: string;
  onChangeText: (text: string) => void;
  documentTitle: string;
  onChangeTitle: (title: string) => void;
  depth: SummaryDepth;
  onChangeDepth: (depth: SummaryDepth) => void;
  focus: SummaryFocus;
  onChangeFocus: (focus: SummaryFocus) => void;
  customInstructions: string;
  onChangeCustomInstructions: (val: string) => void;
  isSubmitting: boolean;
  onSubmit: () => void;
  history: SummaryRecord[];
  activeRecordId: string | null;
  onSelectHistory: (record: SummaryRecord) => void;
  onDeleteHistory: (id: string) => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}

const DEPTH_OPTIONS: Array<{
  value: SummaryDepth;
  label: string;
  hint: string;
}> = [
  {
    value: 'executive',
    label: 'Executive',
    hint: 'Core thesis, decisive takeaways, metrics, and next steps.',
  },
  {
    value: 'comprehensive',
    label: 'Comprehensive',
    hint: 'Full section-by-section coverage with all key points and caveats.',
  },
  {
    value: 'exhaustive',
    label: 'Exhaustive',
    hint: 'Maximum precision audit capturing every detail, nuance, and edge case.',
  },
];

const FOCUS_OPTIONS: Array<{ value: SummaryFocus; label: string }> = [
  { value: 'analytical', label: 'General Analytical' },
  { value: 'technical', label: 'Technical & Architecture' },
  { value: 'academic', label: 'Research & Academic' },
  { value: 'legal', label: 'Legal & Compliance' },
  { value: 'meeting', label: 'Meeting & Action Notes' },
];

export const SourcePanel: React.FC<SourcePanelProps> = ({
  selectedFile,
  onSelectFile,
  pastedText,
  onChangeText,
  documentTitle,
  onChangeTitle,
  depth,
  onChangeDepth,
  focus,
  onChangeFocus,
  customInstructions,
  onChangeCustomInstructions,
  isSubmitting,
  onSubmit,
  history,
  activeRecordId,
  onSelectHistory,
  onDeleteHistory,
  inputRef,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const textStats = countTextStats(pastedText);
  const canSubmit = !isSubmitting && (Boolean(selectedFile) || pastedText.trim().length > 0);
  const activeDepthMeta = DEPTH_OPTIONS.find((d) => d.value === depth)!;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_DOCUMENTS.find((s) => s.id === sampleId);
    if (!sample) return;
    onSelectFile(null);
    onChangeTitle(sample.title);
    onChangeFocus(sample.focus);
    onChangeText(sample.content);
  };

  return (
    <aside className="w-full lg:w-[420px] xl:w-[440px] shrink-0 flex flex-col gap-6">
      {/* Main Input Card */}
      <section className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-base font-semibold text-slate-900">
            Document Source
          </h1>
          <div className="flex items-center gap-3 text-xs">
            {SAMPLE_DOCUMENTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample.id)}
                className="text-blue-700 hover:text-blue-800 hover:underline font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* File Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border border-dashed rounded-lg p-4 transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/50'
              : 'border-stone-300 bg-stone-50/60 hover:border-stone-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json,.html,.htm,.xml,.log,.png,.jpg,.jpeg,.webp"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              if (file) {
                onSelectFile(file);
              }
              e.target.value = '';
            }}
            className="sr-only"
            id="document-upload-input"
          />

          {selectedFile ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0 text-blue-700">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {formatBytes(selectedFile.size)}
                    {' · '}
                    {selectedFile.name.split('.').pop()?.toUpperCase() || 'FILE'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectFile(null)}
                aria-label="Remove selected file"
                className="p-2 text-slate-400 hover:text-slate-700 rounded-md hover:bg-stone-200/60 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="document-upload-input"
              className="flex flex-col items-center justify-center text-center cursor-pointer py-2 gap-1.5"
            >
              <Upload className="w-5 h-5 text-slate-500" />
              <span className="text-sm font-medium text-slate-800">
                Drop a file or <span className="text-blue-700 underline underline-offset-2">browse</span>
              </span>
              <span className="text-xs text-slate-500">
                PDF, DOCX, TXT, MD, CSV, JSON, or scanned image (max 25 MB)
              </span>
            </label>
          )}
        </div>

        {/* Title & Pasted Content */}
        <div className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="doc-title-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Document Title (optional)
            </label>
            <input
              id="doc-title-input"
              type="text"
              value={documentTitle}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder="Auto-detected from document if blank"
              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="doc-text-input"
                className="text-xs font-medium text-slate-700"
              >
                {selectedFile ? 'Additional Notes or Context (optional)' : 'Or Paste Full Document Text'}
              </label>
              {pastedText.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeText('')}
                  className="text-xs text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
                >
                  Clear text
                </button>
              )}
            </div>
            <textarea
              ref={inputRef}
              id="doc-text-input"
              rows={7}
              value={pastedText}
              onChange={(e) => onChangeText(e.target.value)}
              placeholder={
                selectedFile
                  ? 'Optional context or passages to prioritize alongside the uploaded file...'
                  : 'Paste an article, RFC, transcript, research paper, contract, or notes...'
              }
              className="w-full px-3 py-2.5 text-sm leading-relaxed bg-white border border-stone-200 rounded-lg text-slate-900 placeholder:text-slate-400 resize-y focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 font-sans"
            />
            {pastedText.trim().length > 0 && (
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {textStats.words.toLocaleString()} words · {textStats.chars.toLocaleString()} chars · ~{textStats.readingMinutes} min read
              </p>
            )}
          </div>
        </div>

        <hr className="border-stone-200" />

        {/* Summarization Parameters */}
        <div className="flex flex-col gap-4">
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Summary Precision
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 rounded-lg">
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeDepth(opt.value)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                    depth === opt.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500 leading-snug">
              {activeDepthMeta.hint}
            </p>
          </div>

          <div>
            <label
              htmlFor="focus-lens-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Analytical Lens
            </label>
            <select
              id="focus-lens-select"
              value={focus}
              onChange={(e) => onChangeFocus(e.target.value as SummaryFocus)}
              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            >
              {FOCUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="custom-instructions-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Extraction Focus (optional)
            </label>
            <input
              id="custom-instructions-input"
              type="text"
              value={customInstructions}
              onChange={(e) => onChangeCustomInstructions(e.target.value)}
              placeholder="e.g., Emphasize deadlines, SLA penalties, and open risks"
              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={onSubmit}
          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Summarizing Document...</span>
            </>
          ) : (
            <>
              <span>Generate Structured Report</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </section>

      {/* Session History */}
      {history.length > 0 && (
        <section className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Reports
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {history.length} saved
            </span>
          </div>

          <ul className="divide-y divide-stone-100">
            {history.map((item) => {
              const isActive = item.id === activeRecordId;
              return (
                <li key={item.id} className="py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectHistory(item)}
                    className={`text-left min-w-0 flex-1 rounded-md p-1 -m-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                      isActive ? 'text-blue-700' : 'text-slate-800 hover:text-blue-700'
                    }`}
                  >
                    <p className="text-sm font-medium truncate">
                      {item.data.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
                      {item.data.documentType} · {item.data.sections.length} sections · {formatShortDate(item.source.generatedAt)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHistory(item.id)}
                    aria-label={`Delete ${item.data.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </aside>
  );
};

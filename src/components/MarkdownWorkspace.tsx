import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Copy,
  Check,
  Download,
  SlidersHorizontal,
  RotateCcw,
  AlertCircle,
  FileCode2,
  BookOpen,
} from 'lucide-react';
import type {
  MarkdownExportOptions,
  SummaryRecord,
} from '../types/summary';
import type { WorkspaceView } from './TopBar';
import { StructuredReportView } from './StructuredReportView';
import { countTextStats, formatBytes, formatShortDate } from '../lib/formatters';

interface MarkdownWorkspaceProps {
  record: SummaryRecord | null;
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  markdownContent: string;
  isCustomEdited: boolean;
  onEditMarkdown: (nextMarkdown: string) => void;
  onResetMarkdown: () => void;
  exportOptions: MarkdownExportOptions;
  onChangeExportOptions: (next: MarkdownExportOptions) => void;
  onCopyMarkdown: () => void;
  copied: boolean;
  onDownloadMarkdown: () => void;
  isLoading: boolean;
  loadingStatusText?: string;
  error: string | null;
  onRetry: () => void;
  onLoadSample: () => void;
  onTriggerFilePicker: () => void;
}

export const MarkdownWorkspace: React.FC<MarkdownWorkspaceProps> = ({
  record,
  activeView,
  onSelectView,
  markdownContent,
  isCustomEdited,
  onEditMarkdown,
  onResetMarkdown,
  exportOptions,
  onChangeExportOptions,
  onCopyMarkdown,
  copied,
  onDownloadMarkdown,
  isLoading,
  loadingStatusText,
  error,
  onRetry,
  onLoadSample,
  onTriggerFilePicker,
}) => {
  const [showFormatOptions, setShowFormatOptions] = useState(false);

  const mdStats = countTextStats(markdownContent);

  if (isLoading) {
    return (
      <main className="flex-1 min-w-0 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-slate-900">
              {loadingStatusText || 'Synthesizing document structure and notes...'}
            </p>
            <p className="text-xs text-slate-500">
              Extracting section summaries, key figures, caveats, and action items.
            </p>
          </div>
        </div>

        <div className="space-y-6 animate-pulse">
          <div className="h-8 bg-stone-100 rounded-md w-2/3" />
          <div className="h-20 bg-stone-100 rounded-lg w-full" />
          <div className="space-y-2.5">
            <div className="h-4 bg-stone-100 rounded w-full" />
            <div className="h-4 bg-stone-100 rounded w-11/12" />
            <div className="h-4 bg-stone-100 rounded w-4/5" />
          </div>
          <hr className="border-stone-100" />
          <div className="space-y-3">
            <div className="h-5 bg-stone-100 rounded w-1/3" />
            <div className="h-4 bg-stone-100 rounded w-full" />
            <div className="h-4 bg-stone-100 rounded w-5/6" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex-1 min-w-0 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 flex flex-col items-start justify-center min-h-[420px]">
        <div className="max-w-lg flex flex-col gap-4">
          <div className="flex items-center gap-2.5 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <h2 className="text-base font-semibold">Summarization Failed</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="self-start px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="flex-1 min-w-0 bg-white border border-stone-200 rounded-xl p-6 sm:p-10 flex flex-col justify-between min-h-[540px]">
        <div className="max-w-2xl flex flex-col gap-6 my-auto">
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-semibold text-blue-700">
              Precision Document Intelligence
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Turn entire documents into clean, exhaustive Markdown reports.
            </h2>
            <p className="font-serif text-base leading-relaxed text-slate-600">
              Upload a PDF, Word file, plain text, or paste long-form notes on the left. FolioMark reads the complete document from start to finish and structures every key point, section note, metric, caveat, and action item for immediate Markdown export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onTriggerFilePicker}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              Upload a Document
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-stone-100 rounded-lg hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              Load Sample RFC
            </button>
          </div>

          <hr className="border-stone-200" />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">
                01. Complete Coverage
              </h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Section-by-section synthesis ensures middle and closing chapters receive the same rigor as the introduction.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">
                02. Notes & Figures
              </h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Separates headline takeaways from critical caveats, assumptions, dates, metrics, and action checklists.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-1">
                03. Ready-to-Use .md
              </h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Customize YAML frontmatter, Table of Contents, callouts, and task lists before copying or downloading.
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const { data, source } = record;

  return (
    <main className="flex-1 min-w-0 bg-white border border-stone-200 rounded-xl flex flex-col">
      {/* Report Header & Toolbar */}
      <div className="px-5 sm:px-7 py-4 border-b border-stone-200 flex flex-col gap-4">
        {/* Unboxed metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="font-medium text-slate-800">{data.documentType}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[220px]" title={source.fileName}>
              {source.fileName}
            </span>
            {source.wordCount !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span>{source.wordCount.toLocaleString()} source words</span>
              </>
            )}
            {source.wordCount === undefined && source.fileSizeBytes !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(source.fileSizeBytes)}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{data.sections.length} sections</span>
            <span aria-hidden="true">·</span>
            <span>{mdStats.words.toLocaleString()} output words</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDate(source.generatedAt)}</span>
          </div>
        </div>

        {/* Controls row: View Switcher + Export Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => onSelectView('structured')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                activeView === 'structured'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Structured Brief</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectView('preview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                activeView === 'preview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Markdown Preview
            </button>
            <button
              type="button"
              onClick={() => onSelectView('raw')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                activeView === 'raw'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>Raw .md</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFormatOptions((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                showFormatOptions
                  ? 'bg-stone-100 border-stone-300 text-slate-900'
                  : 'bg-white border-stone-200 text-slate-700 hover:bg-stone-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Markdown Format</span>
            </button>

            <button
              type="button"
              onClick={onCopyMarkdown}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-stone-200 text-slate-700 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadMarkdown}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .md</span>
            </button>
          </div>
        </div>

        {/* Collapsible Markdown Format Options */}
        {showFormatOptions && (
          <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={exportOptions.includeFrontmatter}
                onChange={(e) =>
                  onChangeExportOptions({
                    ...exportOptions,
                    includeFrontmatter: e.target.checked,
                  })
                }
                className="rounded border-stone-300 accent-blue-700"
              />
              <span>YAML Frontmatter</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={exportOptions.includeTableOfContents}
                onChange={(e) =>
                  onChangeExportOptions({
                    ...exportOptions,
                    includeTableOfContents: e.target.checked,
                  })
                }
                className="rounded border-stone-300 accent-blue-700"
              />
              <span>Table of Contents</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={exportOptions.useCalloutBlocks}
                onChange={(e) =>
                  onChangeExportOptions({
                    ...exportOptions,
                    useCalloutBlocks: e.target.checked,
                  })
                }
                className="rounded border-stone-300 accent-blue-700"
              />
              <span>GitHub Callouts</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={exportOptions.includeActionCheckboxes}
                onChange={(e) =>
                  onChangeExportOptions({
                    ...exportOptions,
                    includeActionCheckboxes: e.target.checked,
                  })
                }
                className="rounded border-stone-300 accent-blue-700"
              />
              <span>Task Checkboxes</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={exportOptions.includeMetadataFooter}
                onChange={(e) =>
                  onChangeExportOptions({
                    ...exportOptions,
                    includeMetadataFooter: e.target.checked,
                  })
                }
                className="rounded border-stone-300 accent-blue-700"
              />
              <span>Metadata Footer</span>
            </label>

            {isCustomEdited && (
              <button
                type="button"
                onClick={onResetMarkdown}
                className="ml-auto inline-flex items-center gap-1 text-blue-700 hover:underline font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Revert manual edits</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main View Content */}
      <div className="p-5 sm:p-7 flex-1">
        {activeView === 'structured' && <StructuredReportView data={data} />}

        {activeView === 'preview' && (
          <article className="markdown-prose max-w-3xl mx-auto">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {markdownContent}
            </ReactMarkdown>
          </article>
        )}

        {activeView === 'raw' && (
          <div className="flex flex-col gap-3 h-full">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {isCustomEdited
                  ? 'Editing custom Markdown (format toggles apply after reverting)'
                  : 'Live generated Markdown — edit directly before exporting'}
              </span>
              {isCustomEdited && (
                <button
                  type="button"
                  onClick={onResetMarkdown}
                  className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to generated</span>
                </button>
              )}
            </div>
            <textarea
              aria-label="Raw Markdown Report Editor"
              value={markdownContent}
              onChange={(e) => onEditMarkdown(e.target.value)}
              spellCheck={false}
              className="w-full min-h-[580px] p-4 font-mono text-[13px] leading-relaxed bg-stone-50 border border-stone-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-y"
            />
          </div>
        )}
      </div>
    </main>
  );
};

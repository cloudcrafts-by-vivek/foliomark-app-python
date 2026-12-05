/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, type WorkspaceView } from './components/TopBar';
import { SourcePanel } from './components/SourcePanel';
import { MarkdownWorkspace } from './components/MarkdownWorkspace';
import type {
  MarkdownExportOptions,
  SummaryDepth,
  SummaryFocus,
  SummaryRecord,
} from './types/summary';
import { buildMarkdownReport, toFileSlug } from './lib/markdownBuilder';
import { SAMPLE_DOCUMENTS } from './lib/sampleDocuments';

const HISTORY_STORAGE_KEY = 'foliomark_summary_history_v1';
const EXPORT_OPTIONS_STORAGE_KEY = 'foliomark_export_options_v1';

const DEFAULT_EXPORT_OPTIONS: MarkdownExportOptions = {
  includeFrontmatter: true,
  includeTableOfContents: true,
  useCalloutBlocks: false,
  includeActionCheckboxes: true,
  includeMetadataFooter: true,
};

function loadSavedHistory(): SummaryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedExportOptions(): MarkdownExportOptions {
  try {
    const raw = localStorage.getItem(EXPORT_OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_EXPORT_OPTIONS;
    return { ...DEFAULT_EXPORT_OPTIONS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_EXPORT_OPTIONS;
  }
}

export default function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [depth, setDepth] = useState<SummaryDepth>('comprehensive');
  const [focus, setFocus] = useState<SummaryFocus>('analytical');
  const [customInstructions, setCustomInstructions] = useState('');

  const [history, setHistory] = useState<SummaryRecord[]>(loadSavedHistory);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(() => {
    const saved = loadSavedHistory();
    return saved.length > 0 ? saved[0].id : null;
  });

  const [activeView, setActiveView] = useState<WorkspaceView>('structured');
  const [exportOptions, setExportOptions] = useState<MarkdownExportOptions>(
    loadSavedExportOptions
  );

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatusText, setLoadingStatusText] = useState('Synthesizing document structure and notes...');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const textInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 15)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(
        EXPORT_OPTIONS_STORAGE_KEY,
        JSON.stringify(exportOptions)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [exportOptions]);

  const activeRecord = useMemo(
    () => history.find((item) => item.id === activeRecordId) || null,
    [history, activeRecordId]
  );

  const generatedMarkdown = useMemo(() => {
    if (!activeRecord) return '';
    return buildMarkdownReport(
      activeRecord.data,
      activeRecord.source,
      exportOptions
    );
  }, [activeRecord, exportOptions]);

  const effectiveMarkdown = activeRecord?.customMarkdown ?? generatedMarkdown;
  const isCustomEdited = Boolean(
    activeRecord && activeRecord.customMarkdown !== undefined
  );

  const handleSummarize = async () => {
    if (!selectedFile && !pastedText.trim()) return;

    setIsLoading(true);
    setError(null);
    setLoadingStatusText('Reading document and preparing Gemini analysis...');

    const maxAttempts = 2;
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        if (attempt > 1) {
          setLoadingStatusText(`Retrying request (attempt ${attempt} of ${maxAttempts})...`);
          await new Promise((r) => setTimeout(r, 1200));
        } else {
          setLoadingStatusText('Synthesizing document structure and extracting notes...');
        }

        const formData = new FormData();
        if (selectedFile) {
          formData.append('file', selectedFile);
        }
        if (pastedText.trim()) {
          formData.append('text', pastedText.trim());
        }
        if (documentTitle.trim()) {
          formData.append('title', documentTitle.trim());
        }
        formData.append('depth', depth);
        formData.append('focus', focus);
        if (customInstructions.trim()) {
          formData.append('customInstructions', customInstructions.trim());
        }

        const response = await fetch('/api/summarize', {
          method: 'POST',
          body: formData,
        });

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const text = await response.text();
          if (text.includes('<html>') || response.status === 502 || response.status === 504) {
            throw new Error('SERVER_502_HTML');
          }
          throw new Error(text || `Server responded with status ${response.status}`);
        }

        const payload = await response.json();

        if (!response.ok) {
          throw new Error(
            payload?.error || `Request failed with status ${response.status}`
          );
        }

        const newRecord: SummaryRecord = {
          id:
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          data: payload.data,
          source: payload.source,
        };

        setHistory((prev) => [newRecord, ...prev].slice(0, 15));
        setActiveRecordId(newRecord.id);
        setActiveView('structured');
        setIsLoading(false);
        return;
      } catch (err: unknown) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg !== 'SERVER_502_HTML' && !msg.includes('503') && !msg.includes('ETIMEDOUT')) {
          // If it's a validation or API key error, don't retry
          break;
        }
      }
    }

    setIsLoading(false);
    const finalMsg = lastError instanceof Error ? lastError.message : String(lastError);
    if (finalMsg === 'SERVER_502_HTML') {
      setError(
        'The backend server is starting up or temporarily restarting. Please click "Try Again" in 2 seconds.'
      );
    } else if (finalMsg.includes('GEMINI_API_KEY')) {
      setError(
        'GEMINI_API_KEY is not configured. Please check your API key in the Settings > Secrets panel.'
      );
    } else {
      setError(finalMsg || 'An unexpected error occurred while summarizing. Please try again.');
    }
  };

  const handleEditMarkdown = (nextMarkdown: string) => {
    if (!activeRecord) return;
    setHistory((prev) =>
      prev.map((item) =>
        item.id === activeRecord.id
          ? { ...item, customMarkdown: nextMarkdown }
          : item
      )
    );
  };

  const handleResetMarkdown = () => {
    if (!activeRecord) return;
    setHistory((prev) =>
      prev.map((item) => {
        if (item.id !== activeRecord.id) return item;
        const { customMarkdown: _removed, ...rest } = item;
        return rest;
      })
    );
  };

  const handleCopyMarkdown = async () => {
    if (!effectiveMarkdown) return;
    try {
      await navigator.clipboard.writeText(effectiveMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const el = document.createElement('textarea');
      el.value = effectiveMarkdown;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!activeRecord || !effectiveMarkdown) return;
    const filename = `${toFileSlug(activeRecord.data.title)}.md`;
    const blob = new Blob([effectiveMarkdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleNewDocument = () => {
    setSelectedFile(null);
    setPastedText('');
    setDocumentTitle('');
    setCustomInstructions('');
    setError(null);
    setActiveRecordId(null);
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 50);
  };

  const handleFocusSource = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 150);
  };

  const handleLoadSampleFromEmpty = () => {
    const sample = SAMPLE_DOCUMENTS[0];
    setSelectedFile(null);
    setDocumentTitle(sample.title);
    setFocus(sample.focus);
    setPastedText(sample.content);
    setError(null);
  };

  const handleTriggerFilePicker = () => {
    const el = document.getElementById('document-upload-input');
    el?.click();
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeRecordId === id) {
        setActiveRecordId(next.length > 0 ? next[0].id : null);
      }
      return next;
    });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-stone-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        hasReport={Boolean(activeRecord)}
        onFocusSource={handleFocusSource}
        onNewDocument={handleNewDocument}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row items-start gap-6">
        <SourcePanel
          selectedFile={selectedFile}
          onSelectFile={setSelectedFile}
          pastedText={pastedText}
          onChangeText={setPastedText}
          documentTitle={documentTitle}
          onChangeTitle={setDocumentTitle}
          depth={depth}
          onChangeDepth={setDepth}
          focus={focus}
          onChangeFocus={setFocus}
          customInstructions={customInstructions}
          onChangeCustomInstructions={setCustomInstructions}
          isSubmitting={isLoading}
          onSubmit={handleSummarize}
          history={history}
          activeRecordId={activeRecordId}
          onSelectHistory={(item) => {
            setActiveRecordId(item.id);
            setError(null);
          }}
          onDeleteHistory={handleDeleteHistory}
          inputRef={textInputRef}
        />

        <MarkdownWorkspace
          record={activeRecord}
          activeView={activeView}
          onSelectView={setActiveView}
          markdownContent={effectiveMarkdown}
          isCustomEdited={isCustomEdited}
          onEditMarkdown={handleEditMarkdown}
          onResetMarkdown={handleResetMarkdown}
          exportOptions={exportOptions}
          onChangeExportOptions={setExportOptions}
          onCopyMarkdown={handleCopyMarkdown}
          copied={copied}
          onDownloadMarkdown={handleDownloadMarkdown}
          isLoading={isLoading}
          loadingStatusText={loadingStatusText}
          error={error}
          onRetry={handleSummarize}
          onLoadSample={handleLoadSampleFromEmpty}
          onTriggerFilePicker={handleTriggerFilePicker}
        />
      </div>
    </div>
  );
}

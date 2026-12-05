import React from 'react';

export type WorkspaceView = 'structured' | 'preview' | 'raw';

interface TopBarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  hasReport: boolean;
  onFocusSource: () => void;
  onNewDocument: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  hasReport,
  onFocusSource,
  onNewDocument,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onFocusSource();
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
        >
          FolioMark
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Workspace views"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={onFocusSource}
            className="text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
          >
            Source Input
          </button>
          <button
            type="button"
            onClick={() => onSelectView('structured')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm ${
              hasReport && activeView === 'structured'
                ? 'text-blue-700 border-blue-700'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-stone-300'
            }`}
          >
            Structured Brief
          </button>
          <button
            type="button"
            onClick={() => onSelectView('preview')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm ${
              hasReport && activeView === 'preview'
                ? 'text-blue-700 border-blue-700'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-stone-300'
            }`}
          >
            Markdown Preview
          </button>
          <button
            type="button"
            onClick={() => onSelectView('raw')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm ${
              hasReport && activeView === 'raw'
                ? 'text-blue-700 border-blue-700'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-stone-300'
            }`}
          >
            Markdown Source
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewDocument}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            New Document
          </button>
        </div>
      </div>
    </header>
  );
};

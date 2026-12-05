import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, CheckSquare, Square } from 'lucide-react';
import type { StructuredSummaryData } from '../types/summary';

interface StructuredReportViewProps {
  data: StructuredSummaryData;
}

export const StructuredReportView: React.FC<StructuredReportViewProps> = ({ data }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Record<number, boolean>>({});
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const toggleSection = (index: number) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const toggleAction = (index: number) => {
    setCheckedActions((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const filteredTakeaways = useMemo(() => {
    if (!normalizedQuery) return data.keyTakeaways;
    return data.keyTakeaways.filter(
      (t) =>
        t.title.toLowerCase().includes(normalizedQuery) ||
        t.detail.toLowerCase().includes(normalizedQuery) ||
        t.sourceSection.toLowerCase().includes(normalizedQuery)
    );
  }, [data.keyTakeaways, normalizedQuery]);

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) {
      return data.sections.map((sec, originalIndex) => ({ sec, originalIndex }));
    }
    return data.sections
      .map((sec, originalIndex) => ({ sec, originalIndex }))
      .filter(({ sec }) => {
        const inHeading = sec.heading.toLowerCase().includes(normalizedQuery);
        const inSummary = sec.summary.toLowerCase().includes(normalizedQuery);
        const inPoints = sec.keyPoints.some((p) => p.toLowerCase().includes(normalizedQuery));
        const inNotes = sec.importantNotes.some((n) => n.toLowerCase().includes(normalizedQuery));
        return inHeading || inSummary || inPoints || inNotes;
      });
  }, [data.sections, normalizedQuery]);

  const filteredNotes = useMemo(() => {
    if (!normalizedQuery) return data.importantNotesAndCaveats;
    return data.importantNotesAndCaveats.filter(
      (n) =>
        n.category.toLowerCase().includes(normalizedQuery) ||
        n.note.toLowerCase().includes(normalizedQuery) ||
        n.context.toLowerCase().includes(normalizedQuery)
    );
  }, [data.importantNotesAndCaveats, normalizedQuery]);

  const filteredFacts = useMemo(() => {
    if (!normalizedQuery) return data.factsMetricsAndEntities;
    return data.factsMetricsAndEntities.filter(
      (f) =>
        f.label.toLowerCase().includes(normalizedQuery) ||
        f.value.toLowerCase().includes(normalizedQuery) ||
        f.context.toLowerCase().includes(normalizedQuery)
    );
  }, [data.factsMetricsAndEntities, normalizedQuery]);

  const filteredActions = useMemo(() => {
    if (!normalizedQuery) {
      return data.actionItems.map((act, originalIndex) => ({ act, originalIndex }));
    }
    return data.actionItems
      .map((act, originalIndex) => ({ act, originalIndex }))
      .filter(
        ({ act }) =>
          act.action.toLowerCase().includes(normalizedQuery) ||
          act.ownerOrTarget.toLowerCase().includes(normalizedQuery) ||
          act.priority.toLowerCase().includes(normalizedQuery)
      );
  }, [data.actionItems, normalizedQuery]);

  const totalMatches =
    filteredTakeaways.length +
    filteredSections.length +
    filteredNotes.length +
    filteredFacts.length +
    filteredActions.length;

  const priorityLabel = (priority: 'critical' | 'high' | 'standard') => {
    if (priority === 'critical') return 'Critical';
    if (priority === 'high') return 'High';
    return 'Standard';
  };

  const priorityTextClass = (priority: 'critical' | 'high' | 'standard') => {
    if (priority === 'critical') return 'text-red-700 font-semibold';
    if (priority === 'high') return 'text-amber-700 font-semibold';
    return 'text-slate-600 font-medium';
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Live search across all extracted summary artifacts */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter notes, sections, figures, or action items..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-stone-50 border border-stone-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>
        {normalizedQuery && (
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {totalMatches} matching {totalMatches === 1 ? 'item' : 'items'}
          </span>
        )}
      </div>

      {/* Document Title, Thesis & Executive Summary */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
          {data.title}
        </h2>

        {data.coreThesis && (
          <div className="bg-stone-50 border border-stone-200 rounded-lg p-4">
            <p className="text-xs font-semibold text-slate-500 mb-1">
              Core Thesis
            </p>
            <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed">
              {data.coreThesis}
            </p>
          </div>
        )}

        <div className="max-w-3xl">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">
            Executive Summary
          </h3>
          <p className="font-serif text-base leading-relaxed text-slate-700">
            {data.executiveSummary}
          </p>
        </div>
      </section>

      <hr className="border-stone-200" />

      {/* Key Takeaways */}
      {filteredTakeaways.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-lg font-semibold text-slate-900">
              Key Takeaways
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredTakeaways.length} takeaways
            </span>
          </div>

          <ul className="divide-y divide-stone-100">
            {filteredTakeaways.map((item, idx) => (
              <li key={idx} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
                  <span className={`text-xs ${priorityTextClass(item.priority)}`}>
                    {priorityLabel(item.priority)}
                  </span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span className="font-semibold text-slate-900">{item.title}</span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span className="text-xs text-slate-500">{item.sourceSection}</span>
                </div>
                <p className="mt-1 font-serif text-[15px] leading-relaxed text-slate-700 max-w-3xl">
                  {item.detail}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Section-by-Section Breakdown */}
      {filteredSections.length > 0 && (
        <>
          <hr className="border-stone-200" />
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Section-by-Section Breakdown
              </h3>
              <button
                type="button"
                onClick={() => {
                  const anyCollapsed = filteredSections.some(
                    ({ originalIndex }) => collapsedSections[originalIndex]
                  );
                  if (anyCollapsed) {
                    setCollapsedSections({});
                  } else {
                    const next: Record<number, boolean> = {};
                    filteredSections.forEach(({ originalIndex }) => {
                      next[originalIndex] = true;
                    });
                    setCollapsedSections(next);
                  }
                }}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                {filteredSections.some(({ originalIndex }) => collapsedSections[originalIndex])
                  ? 'Expand all'
                  : 'Collapse all'}
              </button>
            </div>

            <div className="divide-y divide-stone-200 border-t border-b border-stone-200">
              {filteredSections.map(({ sec, originalIndex }) => {
                const isCollapsed = Boolean(collapsedSections[originalIndex]);
                const num = String(originalIndex + 1).padStart(2, '0');
                return (
                  <div key={originalIndex} className="py-4">
                    <button
                      type="button"
                      onClick={() => toggleSection(originalIndex)}
                      className="w-full flex items-center justify-between gap-4 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
                    >
                      <span className="text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                        <span className="font-mono text-xs text-slate-400 mr-2.5 tabular-nums">
                          {num}.
                        </span>
                        {sec.heading}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="mt-3 pl-0 sm:pl-7 flex flex-col gap-3.5 max-w-3xl">
                        {sec.summary && (
                          <p className="font-serif text-[15px] leading-relaxed text-slate-700">
                            {sec.summary}
                          </p>
                        )}

                        {sec.keyPoints.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
                              Key Points
                            </h4>
                            <ul className="space-y-1.5 list-disc pl-5 text-sm text-slate-800">
                              {sec.keyPoints.map((pt, pIdx) => (
                                <li key={pIdx} className="leading-relaxed">
                                  {pt}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {sec.importantNotes.length > 0 && (
                          <div className="bg-stone-50 border border-stone-200 rounded-lg p-3.5">
                            <h4 className="text-xs font-semibold text-slate-700 mb-1.5">
                              Important Notes
                            </h4>
                            <ul className="space-y-1 text-sm text-slate-700 list-disc pl-4">
                              {sec.importantNotes.map((note, nIdx) => (
                                <li key={nIdx} className="leading-relaxed">
                                  {note}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Critical Notes & Caveats */}
      {filteredNotes.length > 0 && (
        <section className="flex flex-col gap-3.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-lg font-semibold text-slate-900">
              Important Notes & Caveats
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredNotes.length} notes
            </span>
          </div>

          <ul className="divide-y divide-stone-100">
            {filteredNotes.map((item, idx) => (
              <li key={idx} className="py-2.5 first:pt-0 last:pb-0 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-slate-900">
                    {item.category}
                  </span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span className="text-xs text-slate-500">{item.context}</span>
                </div>
                <p className="mt-1 text-slate-700 leading-relaxed max-w-3xl">
                  {item.note}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Key Figures, Dates & Entities Table */}
      {filteredFacts.length > 0 && (
        <>
          <hr className="border-stone-200" />
          <section className="flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Key Figures, Dates & Entities
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {filteredFacts.length} items
              </span>
            </div>

            <div className="overflow-x-auto border border-stone-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3.5">Item</th>
                    <th className="py-2.5 px-3.5">Value / Detail</th>
                    <th className="py-2.5 px-3.5">Context</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredFacts.map((fact, idx) => (
                    <tr key={idx} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-2.5 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {fact.label}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-xs text-slate-800 tabular-nums">
                        {fact.value}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">
                        {fact.context}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Action Items */}
      {filteredActions.length > 0 && (
        <>
          <hr className="border-stone-200" />
          <section className="flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Action Items & Recommendations
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {filteredActions.length} items
              </span>
            </div>

            <ul className="divide-y divide-stone-100">
              {filteredActions.map(({ act, originalIndex }) => {
                const isDone = Boolean(checkedActions[originalIndex]);
                return (
                  <li key={originalIndex} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => toggleAction(originalIndex)}
                      className="w-full flex items-start gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
                    >
                      <span className="mt-0.5 text-slate-400 group-hover:text-blue-700 shrink-0">
                        {isDone ? (
                          <CheckSquare className="w-4 h-4 text-blue-700" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm leading-relaxed ${
                            isDone ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {act.action}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {act.priority} · {act.ownerOrTarget}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}

      {normalizedQuery && totalMatches === 0 && (
        <div className="py-10 text-center text-sm text-slate-500">
          No summary notes or points matched "{searchQuery}".
        </div>
      )}
    </div>
  );
};

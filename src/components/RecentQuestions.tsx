import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { getSubjectTheme, type StudyResult } from '../types/study';

interface RecentQuestionsProps {
  history: StudyResult[];
  activeId: string | null;
  onSelect: (item: StudyResult) => void;
  onClearHistory: () => void;
}

export function RecentQuestions({
  history,
  activeId,
  onSelect,
  onClearHistory,
}: RecentQuestionsProps) {
  const [filter, setFilter] = useState<string>('All');

  if (history.length === 0) {
    return null;
  }

  const subjects = ['All', ...Array.from(new Set(history.map((h) => h.subject)))];
  const filtered =
    filter === 'All' ? history : history.filter((item) => item.subject === filter);

  return (
    <section id="recent-answers" className="py-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Your Saved Study Notes
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Click any previous question to review its simple answer and explanation.
            </p>
          </div>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Notes</span>
          </button>
        </div>

        {/* Interactive Filter Tabs */}
        {subjects.length > 2 && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 w-fit">
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setFilter(subj)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === subj
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const theme = getSubjectTheme(item.subject);
            const isSelected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isSelected
                    ? `${theme.softBorder} ${theme.softBg} shadow-sm`
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="w-full">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <span className={theme.softText}>{item.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.level}</span>
                  </div>
                  <h3 className="line-clamp-2 text-sm font-bold text-slate-900">
                    {item.question}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {item.simpleAnswer}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

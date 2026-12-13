import React from 'react';

interface HeaderProps {
  onNewQuestion: () => void;
  hasHistory: boolean;
}

export function Header({ onNewQuestion, hasHistory }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#ask-box"
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-xl"
        >
          Goodnews Study Helper
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#ask-box"
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            Ask Question
          </a>
          <a
            href="#sample-topics"
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            Sample Topics
          </a>
          {hasHistory && (
            <a
              href="#recent-answers"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Saved Notes
            </a>
          )}
          <a
            href="#study-tips"
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            How It Helps
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewQuestion}
            className="min-h-[40px] rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Question
          </button>
        </div>
      </div>
    </header>
  );
}

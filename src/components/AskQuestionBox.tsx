import React from 'react';
import { QuestionPhotoPicker } from './QuestionPhotoPicker';
import {
  BookOpen,
  Calculator,
  Compass,
  Cpu,
  FlaskConical,
  Globe,
  Landmark,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  SAMPLE_QUESTIONS,
  STUDY_LEVELS,
  SUBJECT_THEMES,
  type StudyLevel,
  type SubjectOption,
} from '../types/study';

interface AskQuestionBoxProps {
  question: string;
  onQuestionChange: (value: string) => void;
  subject: SubjectOption;
  onSubjectChange: (subject: SubjectOption) => void;
  level: StudyLevel;
  onLevelChange: (level: StudyLevel) => void;
  onSubmit: (customQuestion?: string, customSubject?: SubjectOption) => void;
  isLoading: boolean;
  photo: string | null;
  photoStatus: string;
  onPickPhoto: (file: File) => void;
  onRemovePhoto: () => void;
  error: string | null;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

const SUBJECT_ICONS: Record<SubjectOption, React.ComponentType<{ className?: string }>> = {
  Auto: Compass,
  Maths: Calculator,
  English: BookOpen,
  Science: FlaskConical,
  History: Landmark,
  Geography: Globe,
  Computing: Cpu,
};

const SUBJECT_LIST: SubjectOption[] = [
  'Auto',
  'Maths',
  'English',
  'Science',
  'History',
  'Geography',
  'Computing',
];

export function AskQuestionBox({
  question,
  onQuestionChange,
  subject,
  onSubjectChange,
  level,
  onLevelChange,
  onSubmit,
  isLoading,
  photo,
  photoStatus,
  onPickPhoto,
  onRemovePhoto,
  error,
  textareaRef,
}: AskQuestionBoxProps) {
  const errorRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [error]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoading && question.trim()) {
      onSubmit();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isLoading && question.trim()) {
        onSubmit();
      }
    }
  };

  const activeTheme = SUBJECT_THEMES[subject] || SUBJECT_THEMES.Auto;

  return (
    <section id="ask-box" className="relative pt-8 pb-6 sm:pt-12 sm:pb-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-8 text-center">
          <h1
            className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Ask any school question, get a{' '}
            <span className="text-blue-600">simple answer</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">
            Maths problems, English grammar, Science ideas, or History facts. Type your question
            below and Goodnews explains it step by step.
          </p>
        </div>

        {/* Colorful Top Accent Strip + Big Ask Question Box */}
        <form
          onSubmit={handleFormSubmit}
          className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-blue-950/5"
        >
          {/* Rainbow notebook stripe */}
          <div className="grid h-2 grid-cols-5" aria-hidden="true">
            <div className="bg-blue-600" />
            <div className="bg-emerald-500" />
            <div className="bg-amber-400" />
            <div className="bg-rose-500" />
            <div className="bg-teal-500" />
          </div>

          <div className="p-5 sm:p-8">
            {/* Subject & School Level Bar */}
            <div className="mb-5 flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose a school subject">
                {SUBJECT_LIST.map((item) => {
                  const Icon = SUBJECT_ICONS[item];
                  const theme = SUBJECT_THEMES[item];
                  const isActive = subject === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => onSubjectChange(item)}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                        isActive
                          ? `${theme.accentBg} ${theme.accentText} border-transparent shadow-sm`
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{theme.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="study-level" className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                  Level
                </label>
                <select
                  id="study-level"
                  value={level}
                  onChange={(e) => onLevelChange(e.target.value as StudyLevel)}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none cursor-pointer"
                >
                  {STUDY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Big Ask Question Textarea */}
            <div>
              <label
                htmlFor="student-question-input"
                className="mb-2.5 block font-display text-lg font-bold text-slate-900 sm:text-xl"
              >
                Ask Question
              </label>
              <textarea
                ref={textareaRef}
                id="student-question-input"
                rows={4}
                value={question}
                onChange={(e) => onQuestionChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your school question here... For example: How do fractions work? Why is the sky blue? What is a noun?"
                maxLength={1500}
                className="w-full resize-y rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-4 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:p-5 sm:text-xl"
              />
            </div>

            <QuestionPhotoPicker
              photo={photo}
              isBusy={isLoading}
              status={photoStatus}
              onPick={onPickPhoto}
              onRemove={onRemovePhoto}
            />

            {error && (
              <div
                ref={errorRef}
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            {/* Action Bar */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
                <span>Selected: {activeTheme.label}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{question.length}/1500 characters</span>
                {question.trim().length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onQuestionChange('')}
                      className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  </>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || !question.trim()}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-blue-600 px-8 py-3.5 text-base font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Finding Simple Answer...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" />
                    <span>Get Simple Answer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Quick Sample Questions */}
        <div id="sample-topics" className={photo ? 'hidden' : 'mt-8'}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700">
              Try a sample school question
            </h2>
            <span className="text-xs text-slate-500">Click any question to answer it</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SAMPLE_QUESTIONS.map((sample) => {
              const theme = SUBJECT_THEMES[sample.subject];
              const Icon = SUBJECT_ICONS[sample.subject];
              return (
                <button
                  key={sample.question}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    onSubjectChange(sample.subject);
                    onQuestionChange(sample.question);
                    onSubmit(sample.question, sample.subject);
                  }}
                  className={`group flex flex-col items-start justify-between rounded-2xl border ${theme.softBorder} ${theme.softBg} p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
                >
                  <div className={`mb-2 inline-flex items-center gap-1.5 text-xs font-bold ${theme.softText}`}>
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{sample.subject}</span>
                  </div>
                  <p className="text-sm font-semibold leading-snug text-slate-900">
                    {sample.question}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

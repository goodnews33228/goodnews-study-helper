import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Lightbulb,
  Square,
  Volume2,
} from 'lucide-react';
import { getSubjectTheme, type StudyResult } from '../types/study';

interface AnswerStageProps {
  result: StudyResult | null;
  isLoading: boolean;
  onAskFollowUp: (question: string) => void;
  onNewQuestion: () => void;
  stageRef: React.RefObject<HTMLElement | null>;
}

export function AnswerStage({
  result,
  isLoading,
  onAskFollowUp,
  onNewQuestion,
  stageRef,
}: AnswerStageProps) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const canSpeak =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    setCopied(false);
    if (canSpeak) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    return () => {
      if (canSpeak) {
        window.speechSynthesis.cancel();
      }
    };
  }, [result?.id, canSpeak]);

  if (isLoading) {
    return (
      <section ref={stageRef} className="py-6" aria-live="polite">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-4 h-4 w-40 rounded bg-slate-200" />
            <div className="mb-6 h-8 w-3/4 rounded bg-slate-200" />
            <div className="mb-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-6">
              <div className="mb-3 h-4 w-28 rounded bg-blue-200" />
              <div className="h-6 w-full rounded bg-blue-200/80" />
              <div className="mt-2 h-6 w-2/3 rounded bg-blue-200/80" />
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="h-4 w-36 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-4 w-5/6 rounded bg-slate-100" />
              </div>
              <div className="space-y-3">
                <div className="h-4 w-36 rounded bg-slate-200" />
                <div className="h-10 w-full rounded-xl bg-slate-100" />
                <div className="h-10 w-full rounded-xl bg-slate-100" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!result) {
    return null;
  }

  const theme = getSubjectTheme(result.subject);
  const formattedTime = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(result.createdAt);

  const handleCopy = async () => {
    const summary = [
      `Question: ${result.question}`,
      `Simple Answer: ${result.simpleAnswer}`,
      `Explanation: ${result.explanation}`,
      result.steps.length > 0
        ? `Steps:\n${result.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
        : '',
      result.exampleOrTip ? `Example / Tip: ${result.exampleOrTip}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be restricted in some preview frames
    }
  };

  const handleToggleSpeech = () => {
    if (!canSpeak) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const speechText = [
      `Simple answer: ${result.simpleAnswer}.`,
      `Explanation: ${result.explanation}.`,
      result.exampleOrTip ? `Example or tip: ${result.exampleOrTip}.` : '',
    ].join(' ');

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section ref={stageRef} className="py-6" aria-live="polite">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {/* Subject Color Header Strip */}
          <div className={`h-2 w-full ${theme.accentBg}`} aria-hidden="true" />

          <div className="p-6 sm:p-8">
            {/* Metadata & Actions Row (Zero-Pill Rule) */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                <span className={theme.softText}>{result.subject}</span>
                <span aria-hidden="true">·</span>
                <span>{result.level}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formattedTime}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canSpeak && (
                  <button
                    type="button"
                    onClick={handleToggleSpeech}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current text-rose-600" />
                        <span>Stop Reading</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4 text-blue-600" />
                        <span>Read Aloud</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-slate-500" />
                      <span>Copy Answer</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Asked Question */}
            <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
              {result.question}
            </h2>

            {/* Simple Answer Showcase */}
            <div className={`mt-6 rounded-2xl border ${theme.softBorder} ${theme.softBg} p-5 sm:p-6`}>
              <p className={`text-xs font-bold tracking-wide ${theme.softText}`}>
                Simple Answer
              </p>
              <p className="mt-2 text-lg font-bold leading-relaxed text-slate-900 sm:text-2xl">
                {result.simpleAnswer}
              </p>
            </div>

            {/* Explanation & Step-by-Step Breakdown */}
            <div className="mt-8 grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Easy Explanation
                </h3>
                <p className="mt-3 text-base leading-relaxed text-slate-700">
                  {result.explanation}
                </p>

                {result.exampleOrTip && (
                  <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                      <Lightbulb className="h-4 w-4 shrink-0 text-amber-600" />
                      <span>Real-Life Example & Tip</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-amber-950 sm:text-base">
                      {result.exampleOrTip}
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Step-by-Step Breakdown
                </h3>
                {result.steps.length > 0 ? (
                  <ol className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/50">
                    {result.steps.map((step, index) => (
                      <li key={index} className="flex items-start gap-3.5 p-4">
                        <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums pt-0.5 shrink-0">
                          {String(index + 1).padStart(2, '0')}.
                        </span>
                        <span className="text-sm leading-relaxed text-slate-800 sm:text-base">
                          {step}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-3 text-sm text-slate-600">
                    Read the simple answer and explanation on the left to review the key idea.
                  </p>
                )}
              </div>
            </div>

            {/* Follow-up & Next Action */}
            <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              {result.followUpQuestion ? (
                <button
                  type="button"
                  onClick={() => onAskFollowUp(result.followUpQuestion)}
                  className="inline-flex min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-left text-sm font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <span>Next to explore: {result.followUpQuestion}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-emerald-700" />
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={onNewQuestion}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask Another Question
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

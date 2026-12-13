import React from 'react';
import { BookOpenCheck, Layers, MessageSquareText } from 'lucide-react';

const STUDY_CARDS = [
  {
    title: 'Direct Simple Answers',
    description:
      'Every question starts with a short, straightforward answer so you see the key result right away.',
    accentBg: 'bg-blue-50',
    accentBorder: 'border-blue-200',
    iconColor: 'text-blue-600',
    Icon: MessageSquareText,
  },
  {
    title: 'Step-by-Step Explanations',
    description:
      'Complex Maths equations, Science processes, and English rules are broken down into numbered steps.',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-200',
    iconColor: 'text-emerald-600',
    Icon: Layers,
  },
  {
    title: 'Real Examples & Read Aloud',
    description:
      'Learn faster with everyday examples, memory tricks, and one-click audio reading for any answer.',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    iconColor: 'text-amber-700',
    Icon: BookOpenCheck,
  },
];

export function StudyTipsSection() {
  return (
    <section id="study-tips" className="border-t border-slate-200/80 bg-white py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Made to make homework clear and stress-free
          </h2>
          <p className="mt-2 text-base text-slate-600">
            Whether you are revising for a test or stuck on one tricky question, Goodnews walks
            you through the answer clearly.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {STUDY_CARDS.map((card) => {
            const Icon = card.Icon;
            return (
              <div
                key={card.title}
                className={`rounded-2xl border ${card.accentBorder} ${card.accentBg} p-6`}
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs">
                  <Icon className={`h-5 w-5 ${card.iconColor}`} />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

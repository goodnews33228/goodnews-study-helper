import React, { useEffect, useRef, useState } from 'react';
import { AnswerStage } from './components/AnswerStage';
import { AskQuestionBox } from './components/AskQuestionBox';
import { Header } from './components/Header';
import { prepareQuestionPhoto } from './lib/questionPhoto';
import { RecentQuestions } from './components/RecentQuestions';
import { StudyTipsSection } from './components/StudyTipsSection';
import type { StudyLevel, StudyResult, SubjectOption } from './types/study';

const STORAGE_KEY = 'goodnews_study_history_v1';

interface ApiStudyPayload {
  question?: string;
  subject: string;
  simpleAnswer: string;
  explanation: string;
  steps: string[];
  exampleOrTip: string;
  followUpQuestion: string;
  error?: string;
}

function loadSavedHistory(): StudyResult[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [question, setQuestion] = useState('');
  const [subject, setSubject] = useState<SubjectOption>('Auto');
  const [level, setLevel] = useState<StudyLevel>('Middle School');
  const [isLoading, setIsLoading] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<StudyResult | null>(null);
  const [history, setHistory] = useState<StudyResult[]>(() => loadSavedHistory());

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const answerStageRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const handleAsk = async (
    customQuestion?: string,
    customSubject?: SubjectOption,
    photoToAsk?: string
  ) => {
    if (isLoading) return;

    const q = photoToAsk ? '' : (customQuestion ?? question).trim();
    const s = customSubject ?? subject;

    if (!q && !photoToAsk) {
      setError('Please type a school question first.');
      textareaRef.current?.focus();
      return;
    }

    setError(null);
    setPhoto(photoToAsk ?? null);
    if (photoToAsk) setCurrentResult(null);
    setIsLoading(true);

    const scrollTimer = photoToAsk ? undefined : window.setTimeout(() => {
      answerStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          subject: s,
          level,
          image: photoToAsk?.split(',')[1],
        }),
      });

      const data: ApiStudyPayload | null = response.headers.get('content-type')?.includes('application/json')
        ? await response.json().catch(() => null)
        : null;

      if (!data) {
        throw new Error('The study helper returned an unexpected response. Please try again.');
      }

      if (!response.ok) {
        throw new Error(data.error || 'Could not get an answer right now.');
      }

      const newResult: StudyResult = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: data.question || q,
        subject: data.subject || (s === 'Auto' ? 'General' : s),
        level,
        simpleAnswer: data.simpleAnswer,
        explanation: data.explanation,
        steps: Array.isArray(data.steps) ? data.steps : [],
        exampleOrTip: data.exampleOrTip,
        followUpQuestion: data.followUpQuestion,
        createdAt: Date.now(),
      };

      setCurrentResult(newResult);
      if (!photoToAsk) {
        setHistory((prev) => [newResult, ...prev.filter((item) => item.question !== q)].slice(0, 12));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(message);
    } finally {
      window.clearTimeout(scrollTimer);
      setIsLoading(false);
    }
  };

  const handlePickPhoto = async (file: File) => {
    if (isLoading || isPreparingPhoto) return;
    setError(null);
    setIsPreparingPhoto(true);
    try {
      const prepared = await prepareQuestionPhoto(file);
      await handleAsk('', subject, prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare the photo.');
    } finally {
      setIsPreparingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhoto(null);
    setCurrentResult(null);
    setError(null);
  };

  const handleNewQuestion = () => {
    if (isLoading || isPreparingPhoto) return;
    if (photo) handleRemovePhoto();
    setQuestion('');
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 250);
  };

  const handleSelectHistory = (item: StudyResult) => {
    if (isLoading || isPreparingPhoto) return;
    setPhoto(null);
    setCurrentResult(item);
    setQuestion(item.question);
    setError(null);
    window.setTimeout(() => {
      answerStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleAskFollowUp = (followUp: string) => {
    setQuestion(followUp);
    void handleAsk(followUp, subject);
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFF] text-slate-900">
      <Header
        onNewQuestion={handleNewQuestion}
        hasHistory={history.length > 0}
      />

      <main className="flex-1">
        <div
          className="bg-[radial-gradient(ellipse_at_top_left,_rgba(59,130,246,0.10),_transparent_50%),radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.09),_transparent_45%)]"
        >
          <AskQuestionBox
            question={question}
            onQuestionChange={(val) => {
              setQuestion(val);
              if (error) setError(null);
            }}
            subject={subject}
            onSubjectChange={setSubject}
            level={level}
            onLevelChange={setLevel}
            onSubmit={handleAsk}
            isLoading={isLoading || isPreparingPhoto}
            photo={photo}
            photoStatus={isLoading && photo ? 'Gemini is reading your question and working through the steps…' : isPreparingPhoto && !isLoading ? 'Preparing your photo…' : ''}
            onPickPhoto={handlePickPhoto}
            onRemovePhoto={handleRemovePhoto}
            error={error}
            textareaRef={textareaRef}
          />

          <AnswerStage
            result={currentResult}
            isLoading={isLoading}
            onAskFollowUp={handleAskFollowUp}
            onNewQuestion={handleNewQuestion}
            stageRef={answerStageRef}
          />
        </div>

        <RecentQuestions
          history={history}
          activeId={currentResult?.id ?? null}
          onSelect={handleSelectHistory}
          onClearHistory={handleClearHistory}
        />

        <StudyTipsSection />
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          Goodnews Study Helper · Clear answers and explanations for every school subject
        </div>
      </footer>
    </div>
  );
}

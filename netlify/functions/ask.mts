import { setTimeout as delay } from 'node:timers/promises';
import { ApiError, GoogleGenAI, Type } from '@google/genai';
import type { Config } from '@netlify/functions';

const primaryModel = 'gemini-4-hydrogen';
const models = [primaryModel, primaryModel, 'gemini-3.5-flash-lite'];
const transientStatuses = new Set([500, 502, 503, 529]);
const blockedReasons = ['SAFETY', 'RECITATION', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII'];
const answerFields = ['subject', 'simpleAnswer', 'explanation', 'exampleOrTip', 'followUpQuestion'] as const;

interface StudyResponse {
  subject: string;
  simpleAnswer: string;
  explanation: string;
  steps: string[];
  exampleOrTip: string;
  followUpQuestion: string;
}

class AnswerError extends Error {}

async function generateStudyAnswer(
  ai: GoogleGenAI,
  model: string,
  question: string,
  subject: string,
  level: string
): Promise<StudyResponse> {
  const subjectHint =
    subject && subject !== 'Auto'
      ? `The student selected the subject: ${subject}.`
      : 'Detect the most relevant school subject (for example: Maths, English, Science, History, Geography, Computing, or General).';

  const levelHint = level || 'Middle School';

  const systemInstruction = [
    'You are Goodnews, a warm, encouraging, crystal-clear school tutor helping students understand any school subject.',
    `Adjust your language complexity for a ${levelHint} student.`,
    subjectHint,
    'Always give:',
    '1. simpleAnswer: A direct, easy-to-read answer in 1 to 2 short sentences (or the exact numeric/grammatical answer first).',
    '2. explanation: A friendly, jargon-free explanation in 2 to 4 sentences that clearly explains why or how it works.',
    '3. steps: 2 to 4 short, clear step-by-step points showing how to arrive at the answer or remember the concept.',
    '4. exampleOrTip: One relatable everyday example or memorable study tip.',
    '5. followUpQuestion: One helpful, curious follow-up question the student might want to ask next.',
    'Keep formatting clean plain text (no markdown asterisks or hash symbols inside fields). Use simple symbols like ×, ÷, ², or fractions when helpful.',
  ].join(' ');

  const response = await ai.models.generateContent({
    model,
    contents: `Student Question: ${question}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: {
            type: Type.STRING,
            description: 'Short subject label such as Maths, English, Science, History, Geography, Computing, or General.',
          },
          simpleAnswer: {
            type: Type.STRING,
            description: 'The direct, simple answer in 1 to 2 sentences.',
          },
          explanation: {
            type: Type.STRING,
            description: 'A warm, clear explanation tailored to the student level.',
          },
          steps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 short step-by-step learning points.',
          },
          exampleOrTip: {
            type: Type.STRING,
            description: 'One relatable everyday example or helpful memory tip.',
          },
          followUpQuestion: {
            type: Type.STRING,
            description: 'One natural follow-up question to keep learning.',
          },
        },
        required: ['subject', 'simpleAnswer', 'explanation', 'steps', 'exampleOrTip', 'followUpQuestion'],
      },
    },
  });

  const blockReason = response.promptFeedback?.blockReason;
  if ((blockReason && blockReason !== 'BLOCKED_REASON_UNSPECIFIED') ||
      blockedReasons.includes(response.candidates?.[0]?.finishReason ?? '')) {
    throw new AnswerError('blocked');
  }

  const parsed = JSON.parse(response.text ?? '') as StudyResponse | null;
  if (!parsed || !answerFields.every((field) => isNonBlankString(parsed[field])) ||
      !Array.isArray(parsed.steps) || !parsed.steps.length || !parsed.steps.every(isNonBlankString)) {
    throw new AnswerError('invalid');
  }
  return {
    subject: parsed.subject,
    simpleAnswer: parsed.simpleAnswer,
    explanation: parsed.explanation,
    steps: parsed.steps.slice(0, 5),
    exampleOrTip: parsed.exampleOrTip,
    followUpQuestion: parsed.followUpQuestion,
  };
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim();
}

function getRetryDelay(header: string | null, error: unknown) {
  if (header) {
    const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000);
    if (Number.isSafeInteger(seconds) && seconds > 0) return seconds;
  }
  if (!(error instanceof ApiError)) return undefined;
  try {
    const details = JSON.parse(error.message)?.error?.details;
    if (!Array.isArray(details)) return undefined;
    const retryInfo = details.find((detail) => detail?.['@type'] === 'type.googleapis.com/google.rpc.RetryInfo');
    const retryDelay = retryInfo?.retryDelay;
    if (typeof retryDelay !== 'string' || !/^\d+(?:\.\d+)?s$/.test(retryDelay)) return undefined;
    const seconds = Math.ceil(Number(retryDelay.slice(0, -1)));
    return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined;
  } catch {
    return undefined;
  }
}

function classifyError(error: unknown, upstreamStatus: number | undefined) {
  if (upstreamStatus === 401 || upstreamStatus === 403 ||
      (upstreamStatus === 400 && error instanceof ApiError && /API_KEY_(INVALID|EXPIRED)|API key expired/i.test(error.message))) {
    return { code: 'invalid_api_key', status: 503, error: 'Gemini rejected the study helper’s API key or permissions. Ask the site owner to check the Gemini configuration.' };
  }
  if (upstreamStatus === 429) {
    return { code: 'rate_limited', status: 429, error: 'The study helper has reached its Gemini usage limit. Please wait and try again later.' };
  }
  if (upstreamStatus === 408 || upstreamStatus === 504 ||
      (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name))) {
    return { code: 'upstream_timeout', status: 504, error: 'Gemini took too long to answer. Please try again.', retryable: true };
  }
  if ((upstreamStatus && transientStatuses.has(upstreamStatus)) || error instanceof TypeError) {
    return { code: 'upstream_unavailable', status: 503, error: 'Gemini is temporarily busy or unavailable. Please try again in a moment.', retryable: true };
  }
  if (error instanceof AnswerError && error.message === 'blocked') {
    return { code: 'answer_blocked', status: 422, error: 'Gemini couldn’t answer that as written. Please rephrase your school question.' };
  }
  if (error instanceof SyntaxError || error instanceof AnswerError) {
    return { code: 'invalid_answer', status: 502, error: 'Gemini didn’t return a complete answer. Please try again.', retryable: true };
  }
  return { code: 'upstream_error', status: 502, error: 'The study helper couldn’t get an answer from Gemini. Please try again later.' };
}

export async function handleAsk(request: Request, getApiKey: () => string | undefined) {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Use POST to ask a question.' }, {
      status: 405,
      headers: { Allow: 'POST' },
    });
  }

  let body: { question?: unknown; subject?: unknown; level?: unknown } | null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  const subject = (typeof body?.subject === 'string' && body.subject.trim()) || 'Auto';
  const level = (typeof body?.level === 'string' && body.level.trim()) || 'Middle School';

  if (!question) {
    return Response.json({ error: 'Please type a school question first.' }, { status: 400 });
  }
  if (question.length > 1500) {
    return Response.json({ error: 'Please keep your question under 1,500 characters.' }, { status: 400 });
  }

  const apiKey = getApiKey()?.trim();
  if (!apiKey) {
    console.error('Study answer configuration error', { code: 'missing_api_key' });
    return Response.json({
      code: 'missing_api_key',
      error: 'The study helper isn’t configured: GEMINI_API_KEY is missing. Ask the site owner to set it for Netlify Functions.',
    }, { status: 503 });
  }

  let upstreamRetryAfter: string | null = null;
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 12_000,
      fetch: async (input, init) => {
        const response = await fetch(input, init);
        upstreamRetryAfter = response.status === 429 ? response.headers.get('Retry-After') : null;
        return response;
      },
    },
  });
  for (let attempt = 0; ; attempt += 1) {
    const model = models[attempt];
    try {
      const answer = await generateStudyAnswer(ai, model, question, subject, level);
      if (model !== primaryModel) console.info('Gemini fallback answered in /api/ask', { model });
      return Response.json(answer);
    } catch (error) {
      const upstreamStatus = error instanceof ApiError ? error.status : undefined;
      const failure = classifyError(error, upstreamStatus);
      const retrying = !!failure.retryable && attempt + 1 < models.length;
      console[retrying ? 'warn' : 'error']('Gemini request failed in /api/ask', {
        code: failure.code, upstreamStatus, model, attempt: attempt + 1, retrying,
      });
      if (!retrying) {
        const retryAfter = failure.status === 429 ? getRetryDelay(upstreamRetryAfter, error) : undefined;
        return Response.json({ code: failure.code, error: failure.error }, {
          status: failure.status,
          headers: retryAfter ? { 'Retry-After': String(retryAfter) } : undefined,
        });
      }
      await delay(500 * (attempt + 1) + Math.random() * 200);
    }
  }
}

export default function ask(request: Request) {
  return handleAsk(request, () => Netlify.env.get('GEMINI_API_KEY'));
}

export const config: Config = { path: '/api/ask' };

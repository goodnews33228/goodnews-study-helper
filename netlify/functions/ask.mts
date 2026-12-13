import { ApiError, GoogleGenAI, Type } from '@google/genai';
import type { Config } from '@netlify/functions';

interface StudyResponse {
  subject: string;
  simpleAnswer: string;
  explanation: string;
  steps: string[];
  exampleOrTip: string;
  followUpQuestion: string;
}

async function generateStudyAnswer(
  question: string,
  subject: string,
  level: string,
  apiKey: string
): Promise<StudyResponse> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 20_000, retryOptions: { attempts: 2 } },
  });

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
    model: 'gemini-4-hydrogen',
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

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('EMPTY_RESPONSE');
  }

  const parsed = JSON.parse(rawText) as StudyResponse;
  return {
    subject: parsed.subject || (subject !== 'Auto' ? subject : 'General'),
    simpleAnswer: parsed.simpleAnswer || '',
    explanation: parsed.explanation || '',
    steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 5) : [],
    exampleOrTip: parsed.exampleOrTip || '',
    followUpQuestion: parsed.followUpQuestion || '',
  };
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
    return Response.json({ error: 'The study helper is missing its Gemini API key.' }, { status: 503 });
  }

  try {
    return Response.json(await generateStudyAnswer(question, subject, level, apiKey));
  } catch (error) {
    const status = error instanceof ApiError ? error.status : undefined;
    console.error('Gemini request failed in /api/ask', { status });

    if (status === 401 || status === 403 || (error instanceof ApiError && error.message.includes('API_KEY_INVALID'))) {
      return Response.json({ error: 'Gemini rejected the study helper’s API credentials.' }, { status: 503 });
    }
    if (status === 429) {
      return Response.json({
        error: 'Too many questions were asked right now. Please wait a moment and try again.',
      }, { status: 429 });
    }
    return Response.json({ error: 'Something went wrong while finding your answer. Please try asking again.' }, { status: 502 });
  }
}

export default function ask(request: Request) {
  return handleAsk(request, () => Netlify.env.get('GEMINI_API_KEY'));
}

export const config: Config = { path: '/api/ask' };

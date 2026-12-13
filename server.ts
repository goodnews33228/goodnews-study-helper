import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface StudyResponse {
  subject: string;
  simpleAnswer: string;
  explanation: string;
  steps: string[];
  exampleOrTip: string;
  followUpQuestion: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateStudyAnswer(
  question: string,
  subject: string,
  level: string
): Promise<StudyResponse> {
  const ai = getAiClient();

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/ask', async (req: Request, res: Response) => {
    const body = req.body as { question?: unknown; subject?: unknown; level?: unknown } | undefined;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : 'Auto';
    const level = typeof body?.level === 'string' ? body.level.trim() : 'Middle School';

    if (!question) {
      res.status(400).json({ error: 'Please type a school question first.' });
      return;
    }

    if (question.length > 1500) {
      res.status(400).json({ error: 'Please keep your question under 1,500 characters.' });
      return;
    }

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const result = await generateStudyAnswer(question, subject, level);
        res.json(result);
        return;
      } catch (err) {
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);
        if (
          message.includes('MISSING_API_KEY') ||
          message.includes('API_KEY_INVALID') ||
          message.includes('PERMISSION_DENIED') ||
          message.includes('RESOURCE_EXHAUSTED') ||
          message.includes('400') ||
          message.includes('403')
        ) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }

    const errorMessage = lastError instanceof Error ? lastError.message : String(lastError);
    console.error('Error in /api/ask:', errorMessage);

    if (errorMessage.includes('MISSING_API_KEY') || errorMessage.includes('API_KEY_INVALID') || errorMessage.includes('PERMISSION_DENIED')) {
      res.status(503).json({
        error: 'The study helper is waiting for a valid Gemini API key in Settings > Secrets.',
      });
      return;
    }

    if (errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('429')) {
      res.status(429).json({
        error: 'Too many questions were asked right now. Please wait a moment and try again.',
      });
      return;
    }

    res.status(500).json({
      error: 'Something went wrong while finding your answer. Please try asking again.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Goodnews Study Helper server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

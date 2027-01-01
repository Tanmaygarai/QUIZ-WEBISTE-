import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

type AtlasLang = 'en' | 'bn' | 'hi';

const GEMINI_MODEL = 'gemini-helium';
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQ = 20;
const rateBuckets = new Map<string, number[]>();

// Periodic cleanup so the in-memory rate-limit map stays bounded.
setInterval(() => {
  const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
  for (const [key, timestamps] of rateBuckets.entries()) {
    const fresh = timestamps.filter((ts) => ts > cutoff);
    if (fresh.length === 0) {
      rateBuckets.delete(key);
    } else {
      rateBuckets.set(key, fresh);
    }
  }
}, 120_000).unref();

function aiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 80);
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateBuckets.get(ip) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX_REQ) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
    });
    return;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  next();
}

function normalizeLang(val: unknown): AtlasLang {
  if (val === 'bn' || val === 'hi' || val === 'en') return val;
  return 'en';
}

function detectQueryLang(query: string, fallback: AtlasLang): AtlasLang {
  const bnMatches = (query.match(/[\u0980-\u09FF]/g) || []).length;
  const hiMatches = (query.match(/[\u0900-\u097F]/g) || []).length;
  if (bnMatches >= 2 && bnMatches >= hiMatches) return 'bn';
  if (hiMatches >= 2 && hiMatches > bnMatches) return 'hi';
  const latinWords = (query.match(/[A-Za-z]{2,}/g) || []).length;
  if (latinWords >= 2 && bnMatches === 0 && hiMatches === 0) return 'en';
  return fallback;
}

function langName(lang: AtlasLang): string {
  if (lang === 'bn') return 'Bengali (বাংলা script)';
  if (lang === 'hi') return 'Hindi (हिन्दी Devanagari script)';
  return 'English';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function extractInteractionText(interaction: unknown): string {
  const obj = interaction as {
    output_text?: string;
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };
  if (typeof obj?.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  const parts: string[] = [];
  for (const step of obj?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
          parts.push(block.text.trim());
        }
      }
    }
  }
  return parts.join('\n\n').trim();
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Gemini request failed.');
  let status = 500;
  let message = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: { code?: number; message?: string } };
    if (parsed?.error?.code && Number.isFinite(parsed.error.code)) {
      status = parsed.error.code;
    }
    if (parsed?.error?.message) {
      message = parsed.error.message;
    }
  } catch {
    if (/403|PERMISSION_DENIED|billing/i.test(raw)) status = 403;
    else if (/404|NOT_FOUND/i.test(raw)) status = 404;
    else if (/400|API_KEY_INVALID/i.test(raw)) status = 400;
    else if (/429|RESOURCE_EXHAUSTED/i.test(raw)) status = 429;
  }
  if (status === 403 || /billing|free tier/i.test(message)) {
    return {
      status: 403,
      message: 'Gemini API requires a billing-enabled key in Settings > Secrets.',
    };
  }
  if (status === 400 && /API_KEY/i.test(message)) {
    return {
      status: 400,
      message: 'Invalid Gemini API key. Please check Settings > Secrets.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'Quota reached temporarily. Please wait a moment and retry.',
    };
  }
  if (status >= 500) {
    return {
      status: 502,
      message: 'AI Tutor is temporarily unavailable. Please try again in a moment.',
    };
  }
  return { status, message };
}

async function runAtlasInteraction(
  ai: GoogleGenAI,
  params: { input: string; systemInstruction: string }
) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.interactions.create({
        model: GEMINI_MODEL,
        input: params.input,
        system_instruction: params.systemInstruction,
        store: false,
      });
    } catch (err) {
      lastErr = err;
      const { status } = formatGeminiError(err);
      if (status < 500 || attempt === 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 450));
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/atlas/ai-summary', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini AI summary requires GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      const rawStates = Array.isArray(req.body?.states) ? req.body.states : [];
      const states = rawStates
        .map((s: unknown) => String(s || '').trim())
        .filter((s: string) => s.length > 0 && s.length <= 80)
        .slice(0, 2);
      const lang = normalizeLang(req.body?.lang);
      const mode = req.body?.mode === 'compare' && states.length === 2 ? 'compare' : 'single';

      if (states.length === 0) {
        res.status(400).json({ error: 'At least one Indian state or UT name is required.' });
        return;
      }

      const prompt =
        mode === 'compare'
          ? `Compare ${states[0]} and ${states[1]} (India) concisely for competitive exam students (UPSC/SSC/State PSC). Write a clear 3-4 line summary highlighting key differences in economy/GSDP, education/literacy, and geography. Respond strictly in ${langName(lang)}.`
          : `Give a concise 3-4 line overview of ${states[0]} (India) for competitive exam students (UPSC/SSC/State PSC), covering key geography, economy, and education facts. Respond strictly in ${langName(lang)}.`;

      const interaction = await runAtlasInteraction(ai, {
        input: prompt,
        systemInstruction: `You are an accurate educational encyclopedia tutor for Indian competitive exam students. Keep your answer strictly 3-4 concise sentences, factual, exam-oriented, and written in ${langName(lang)}. Use plain text without markdown headings.`,
      });

      const summary = extractInteractionText(interaction);
      if (!summary) {
        res.status(502).json({ error: 'No summary returned from AI model.' });
        return;
      }

      res.json({ summary, sources: [] });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/atlas/ai-chat', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini AI chat requires GEMINI_API_KEY configured on the server.',
        });
        return;
      }

      const question = String(req.body?.question || '').trim().slice(0, 800);
      const stateName = String(req.body?.stateName || '').trim().slice(0, 80);
      const compareStates = Array.isArray(req.body?.compareStates)
        ? req.body.compareStates
            .map((s: unknown) => String(s || '').trim())
            .filter(Boolean)
            .slice(0, 2)
        : [];
      const fallbackLang = normalizeLang(req.body?.lang);
      const lang = detectQueryLang(question, fallbackLang);

      if (!question) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }

      const contextHint =
        compareStates.length === 2
          ? `Context: Comparing ${compareStates[0]} and ${compareStates[1]}, India.`
          : stateName
          ? `Context: ${stateName}, India.`
          : 'Context: States and Union Territories of India.';

      const interaction = await runAtlasInteraction(ai, {
        input: `${contextHint}\nStudent Question: ${question}`,
        systemInstruction: `You are an expert Indian Geography, Polity & Static GK tutor on Learn with TG. Answer concisely (under 140 words), accurately, and strictly in ${langName(lang)}. Include exam-relevant facts where helpful.`,
      });

      const answer = extractInteractionText(interaction);
      if (!answer) {
        res.status(502).json({ error: 'No response returned from AI tutor.' });
        return;
      }

      res.json({ answer, sources: [] });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/atlas/') ||
        req.path === '/india-map.html' ||
        /\.[a-z0-9]{2,6}$/i.test(req.path)
      ) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Learn With TG server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});

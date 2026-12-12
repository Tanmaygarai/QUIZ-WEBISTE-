import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

type AtlasLang = 'en' | 'bn' | 'hi';

function normalizeLang(val: unknown): AtlasLang {
  if (val === 'bn' || val === 'hi' || val === 'en') return val;
  return 'en';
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

function extractGroundingSources(
  response: unknown
): Array<{ title: string; url: string }> {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const out: Array<{ title: string; url: string }> = [];
  for (const chunk of chunks) {
    const url = String(chunk?.web?.uri || '').trim();
    const title = String(chunk?.web?.title || url || 'Source').trim();
    if (url && !seen.has(url)) {
      seen.add(url);
      out.push({ title, url });
    }
    if (out.length >= 6) break;
  }
  return out;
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
  return { status, message };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/atlas/ai-summary', async (req: Request, res: Response) => {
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
          ? `Compare ${states[0]} and ${states[1]} (India) concisely for competitive exam students (UPSC/SSC/State PSC). Write a clear 3-4 line summary highlighting key differences in economy/GSDP, education/literacy, and recent development/current affairs. Respond strictly in ${langName(lang)}.`
          : `Give an up-to-date 3-4 line overview of ${states[0]} (India) for competitive exam students (UPSC/SSC/State PSC), covering key recent highlights, economy, and education facts. Respond strictly in ${langName(lang)}.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: `You are an accurate educational encyclopedia tutor for Indian competitive exam students. Keep your answer strictly 3-4 concise sentences, factual, exam-oriented, and written in ${langName(lang)}. Use plain text without markdown headings.`,
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const summary = (response.text || '').trim();
      const sources = extractGroundingSources(response);

      if (!summary) {
        res.status(502).json({ error: 'No summary returned from AI model.' });
        return;
      }

      res.json({ summary, sources });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/atlas/ai-chat', async (req: Request, res: Response) => {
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
      const lang = normalizeLang(req.body?.lang);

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

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${contextHint}\nStudent Question: ${question}`,
        config: {
          systemInstruction: `You are an expert Indian Geography, Polity & Static GK tutor on Learn with TG. Answer concisely (under 140 words), accurately, and strictly in ${langName(lang)}. Include exam-relevant facts where helpful.`,
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = (response.text || '').trim();
      const sources = extractGroundingSources(response);

      if (!answer) {
        res.status(502).json({ error: 'No response returned from AI tutor.' });
        return;
      }

      res.json({ answer, sources });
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

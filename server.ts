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

interface GroundedSource {
  title: string;
  url: string;
  domain: string;
}

interface ChatTurnInput {
  role: 'user' | 'model';
  text: string;
}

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
      error: `Too many searches. Please wait ${retryAfterSec} seconds and try again.`,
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
  // Detect Romanized Bengali/Hindi hints subtly while defaulting to active/English cleanly.
  if (/\b(er\s+rajdhani|koto|kototi|nam\s+ki|bharater|poschim\s*bonger|pashchim\s*bangar)\b/i.test(query)) {
    return 'bn';
  }
  if (/\b(ki\s+rajdhani|kitne|kaun\s+sa|bharat\s+ke)\b/i.test(query)) {
    return 'hi';
  }
  // If the query itself is clearly ASCII English letters, answer in English automatically.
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

function safeHttpUrl(rawUrl: unknown): { url: string; domain: string } | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const domain = parsed.hostname.replace(/^www\./i, '');
    return { url: parsed.toString(), domain };
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ');
}

function extractSuggestionLabelsFromHtml(html: string): string[] {
  const labels: string[] = [];
  const anchorRegex = /<a\b[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null) {
    const stripped = decodeHtmlEntities(match[1].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    if (stripped.length >= 3 && stripped.length <= 90) {
      labels.push(stripped);
    }
    if (labels.length >= 6) break;
  }
  return labels;
}

function extractInteractionGrounding(interaction: unknown): {
  text: string;
  sources: GroundedSource[];
  suggestions: string[];
  grounded: boolean;
} {
  const obj = interaction as {
    output_text?: string;
    steps?: Array<{
      type?: string;
      content?: Array<{
        type?: string;
        text?: string;
        annotations?: Array<{
          type?: string;
          url?: string;
          title?: string;
        }>;
      }>;
      arguments?: {
        queries?: unknown[];
      };
      result?: Array<{
        search_suggestions?: string;
      }>;
    }>;
  };

  let text = typeof obj?.output_text === 'string' ? obj.output_text.trim() : '';
  const textParts: string[] = [];
  const seenUrls = new Set<string>();
  const sources: GroundedSource[] = [];
  const seenSuggestions = new Set<string>();
  const suggestions: string[] = [];
  let searchToolInvoked = false;

  const pushSuggestion = (raw: unknown) => {
    if (typeof raw !== 'string') return;
    const clean = raw.replace(/\s+/g, ' ').trim();
    const key = clean.toLowerCase();
    if (clean.length >= 3 && clean.length <= 90 && !seenSuggestions.has(key) && suggestions.length < 5) {
      seenSuggestions.add(key);
      suggestions.push(clean);
    }
  };

  for (const step of obj?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          if (typeof block.text === 'string' && block.text.trim()) {
            textParts.push(block.text.trim());
          }
          for (const ann of block.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann.url) {
              const safe = safeHttpUrl(ann.url);
              if (safe && !seenUrls.has(safe.url) && sources.length < 8) {
                seenUrls.add(safe.url);
                const rawTitle = typeof ann.title === 'string' ? ann.title.trim() : '';
                sources.push({
                  title: rawTitle || safe.domain,
                  url: safe.url,
                  domain: safe.domain,
                });
              }
            }
          }
        }
      }
    } else if (step?.type === 'google_search_call') {
      searchToolInvoked = true;
      for (const q of step.arguments?.queries ?? []) {
        pushSuggestion(q);
      }
    } else if (step?.type === 'google_search_result') {
      searchToolInvoked = true;
      for (const item of step.result ?? []) {
        if (typeof item?.search_suggestions === 'string' && item.search_suggestions) {
          for (const lbl of extractSuggestionLabelsFromHtml(item.search_suggestions)) {
            pushSuggestion(lbl);
          }
        }
      }
    }
  }

  if (!text && textParts.length > 0) {
    text = textParts.join('\n\n').trim();
  }

  return {
    text,
    sources,
    suggestions,
    grounded: searchToolInvoked || sources.length > 0,
  };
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
      message: 'Search quota reached temporarily. Please wait a moment and retry.',
    };
  }
  if (status >= 500) {
    return {
      status: 502,
      message: 'AI Search is temporarily unavailable. Please try again in a moment.',
    };
  }
  return { status, message };
}

async function runGroundedInteraction(
  ai: GoogleGenAI,
  params: {
    input: string | Array<{ type: 'user_input' | 'model_output'; content: Array<{ type: 'text'; text: string }> }>;
    systemInstruction: string;
  }
) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.interactions.create({
        model: GEMINI_MODEL,
        input: params.input,
        system_instruction: params.systemInstruction,
        tools: [{ type: 'google_search' }],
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

function sanitizeHistory(raw: unknown): ChatTurnInput[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatTurnInput[] = [];
  for (const item of raw.slice(-8)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role === 'model' ? 'model' : (item as { role?: unknown }).role === 'user' ? 'user' : null;
    const text = typeof (item as { text?: unknown }).text === 'string'
      ? (item as { text: string }).text.trim().slice(0, 1200)
      : '';
    if (role && text) {
      out.push({ role, text });
    }
  }
  // Ensure history starts with a user turn and alternates cleanly.
  while (out.length > 0 && out[0].role !== 'user') {
    out.shift();
  }
  return out;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/india-map/search', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI Search requires GEMINI_API_KEY configured in Settings > Secrets.',
        });
        return;
      }

      const rawQuery = typeof req.body?.query === 'string' ? req.body.query : '';
      const query = rawQuery.replace(/\s+/g, ' ').trim();
      if (!query) {
        res.status(400).json({ error: 'Please enter a question to search.' });
        return;
      }
      if (query.length > 500) {
        res.status(400).json({ error: 'Question is too long. Please keep it under 500 characters.' });
        return;
      }

      const fallbackLang = normalizeLang(req.body?.lang);
      const detectedLang = detectQueryLang(query, fallbackLang);
      const selectedState = typeof req.body?.selectedState === 'string'
        ? req.body.selectedState.trim().slice(0, 80)
        : '';
      const compareStates = Array.isArray(req.body?.compareStates)
        ? req.body.compareStates
            .map((s: unknown) => (typeof s === 'string' ? s.trim().slice(0, 80) : ''))
            .filter(Boolean)
            .slice(0, 2)
        : [];
      const history = sanitizeHistory(req.body?.history);

      const mapContext =
        compareStates.length === 2
          ? `Active map view: comparing ${compareStates[0]} and ${compareStates[1]}, India.`
          : selectedState
          ? `Active map view: ${selectedState}, India.`
          : 'Active map view: India Interactive Atlas (28 States & 8 Union Territories).';

      const systemInstruction = [
        'You are the LearnWith TG AI Search Assistant embedded inside the India Interactive Atlas.',
        `Always answer in the same language as the user's latest question (detected: ${langName(detectedLang)}; auto-switch cleanly between Bengali, English, and Hindi if the user writes in another language or mixes scripts like "Odisha-এর রাজধানী কী?").`,
        'Ground factual claims in real-time Google Search results. Never fabricate statistics, dates, or URLs, and never claim a source unless retrieved.',
        'Format every response cleanly for a compact side panel using simple Markdown:',
        '- Start with a short direct answer.',
        '- Use concise ### headings when helpful (e.g., ### Key Facts, ### Geography, ### Exam Tip).',
        '- Use "- " bullet points for lists and **bold** for key figures, capitals, rivers, or facts.',
        '- Keep total length focused and readable (roughly 90-220 words unless listing many items).',
        '- Do NOT include raw URLs or tell the user to visit Google.com; the UI renders source links separately.',
        mapContext,
      ].join('\n');

      const steps: Array<{ type: 'user_input' | 'model_output'; content: Array<{ type: 'text'; text: string }> }> = [];
      for (const turn of history) {
        steps.push({
          type: turn.role === 'user' ? 'user_input' : 'model_output',
          content: [{ type: 'text', text: turn.text }],
        });
      }
      steps.push({
        type: 'user_input',
        content: [{ type: 'text', text: query }],
      });

      const interaction = await runGroundedInteraction(ai, {
        input: steps.length === 1 ? query : steps,
        systemInstruction,
      });

      const extracted = extractInteractionGrounding(interaction);
      if (!extracted.text) {
        res.status(502).json({ error: 'No grounded answer was returned. Please try again.' });
        return;
      }

      res.json({
        answer: extracted.text,
        sources: extracted.sources,
        suggestions: extracted.suggestions,
        detectedLang,
        grounded: extracted.grounded,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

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
          ? `Compare ${states[0]} and ${states[1]} (India) concisely for competitive exam students (UPSC/SSC/State PSC). Write a clear 3-4 line summary highlighting key differences in economy/GSDP, education/literacy, and recent development/current affairs. Respond strictly in ${langName(lang)}.`
          : `Give an up-to-date 3-4 line overview of ${states[0]} (India) for competitive exam students (UPSC/SSC/State PSC), covering key recent highlights, economy, and education facts. Respond strictly in ${langName(lang)}.`;

      const interaction = await runGroundedInteraction(ai, {
        input: prompt,
        systemInstruction: `You are an accurate educational encyclopedia tutor for Indian competitive exam students. Keep your answer strictly 3-4 concise sentences, factual, exam-oriented, and written in ${langName(lang)}. Use plain text without markdown headings.`,
      });

      const extracted = extractInteractionGrounding(interaction);
      if (!extracted.text) {
        res.status(502).json({ error: 'No summary returned from AI model.' });
        return;
      }

      res.json({
        summary: extracted.text,
        sources: extracted.sources,
      });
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

      const interaction = await runGroundedInteraction(ai, {
        input: `${contextHint}\nStudent Question: ${question}`,
        systemInstruction: `You are an expert Indian Geography, Polity & Static GK tutor on Learn with TG. Answer concisely (under 140 words), accurately, and strictly in ${langName(lang)}. Include exam-relevant facts where helpful.`,
      });

      const extracted = extractInteractionGrounding(interaction);
      if (!extracted.text) {
        res.status(502).json({ error: 'No response returned from AI tutor.' });
        return;
      }

      res.json({
        answer: extracted.text,
        sources: extracted.sources,
        suggestions: extracted.suggestions,
      });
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

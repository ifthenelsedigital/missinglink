// src/services/geminiResearch.ts
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { firebaseDb } from '../config/firebase';
import { IndianStock } from '../data/indianStocks';
import {
  getSupplyChainSummary,
  simulateShockPropagation,
} from '../utils/supplyChainEngine';
import {
  buildFallbackTemplate,
  formatStructuredBriefToText,
  getAllowedGraphTickers,
  StructuredResearchOutput,
  validateResearchOutput,
} from './researchValidator';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_API_KEY = (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
const BRIEF_CACHE_TTL_MS = 72 * 60 * 60 * 1000;
const BRIEF_SCHEMA_VERSION = 1;

function toFirestoreDocId(cacheKey: string): string {
  return cacheKey.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
}

export const isGeminiConfigured = GEMINI_API_KEY.length > 0;

export interface GeminiResearchResult {
  ok: boolean;
  text: string;
  model: string;
  cached?: boolean;
  structured?: StructuredResearchOutput;
  source?: 'gemini_validated' | 'template_fallback';
  validationIssues?: string[];
  error?: string;
}

const responseCache = new Map<string, GeminiResearchResult>();

const SYSTEM_INSTRUCTION = `You are a neutral Indian equity and supply-chain research assistant for Missing Link.
Strict compliance rules:
1. Return valid JSON matching the requested schema.
2. Provide factual, structural, and supply-chain insights only.
3. NEVER give Buy, Sell, Hold, Accumulate, or price-target recommendations.
4. Only reference tickers from the provided Allowed Tickers list so all claims stay strictly grounded in the verified supply graph.`;

const RESEARCH_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: {
      type: 'STRING',
      description: 'Concise 1-2 sentence factual overview grounded in the supply graph.',
    },
    drivers: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          detail: { type: 'STRING' },
          linkedTickers: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
        },
        required: ['label', 'detail', 'linkedTickers'],
      },
    },
    risks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          detail: { type: 'STRING' },
          linkedTickers: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
        },
        required: ['label', 'detail', 'linkedTickers'],
      },
    },
    citedTickers: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
  },
  required: ['summary', 'drivers', 'risks', 'citedTickers'],
};

async function callStructuredResearch(
  cacheKey: string,
  userPrompt: string,
  stock: IndianStock,
  scenario?: 'disruption' | 'boom',
  forceRefresh = false,
): Promise<GeminiResearchResult> {
  if (!forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        cached: true,
      };
    }

    if (firebaseDb) {
      try {
        const snap = await getDoc(
          doc(firebaseDb, 'aiBriefs', toFirestoreDocId(cacheKey)),
        );
        if (snap.exists()) {
          const d = snap.data() as {
            schemaVersion?: number;
            model?: string;
            structured?: unknown;
            updatedAt?: { toMillis?: () => number };
          };
          const age =
            d.updatedAt?.toMillis !== undefined
              ? Date.now() - d.updatedAt.toMillis()
              : 0;
          if (
            d.schemaVersion === BRIEF_SCHEMA_VERSION &&
            age < BRIEF_CACHE_TTL_MS &&
            d.structured
          ) {
            const check = validateResearchOutput(d.structured, stock);
            if (check.valid && check.data) {
              const cachedResult: GeminiResearchResult = {
                ok: true,
                text: formatStructuredBriefToText(check.data),
                model:
                  typeof d.model === 'string' && d.model ? d.model : GEMINI_MODEL,
                cached: true,
                structured: check.data,
                source: 'gemini_validated',
              };
              responseCache.set(cacheKey, cachedResult);
              return cachedResult;
            }
          }
        }
      } catch {
        // Ignore Firestore read errors and continue
      }
    }
  }

  if (!isGeminiConfigured) {
    const fallback = buildFallbackTemplate(stock, scenario);
    return {
      ok: true,
      text: formatStructuredBriefToText(fallback),
      model: GEMINI_MODEL,
      structured: fallback,
      source: 'template_fallback',
      validationIssues: ['API key not configured locally; used verified template.'],
    };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
      GEMINI_API_KEY,
    )}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 600,
          responseMimeType: 'application/json',
          responseSchema: RESEARCH_RESPONSE_SCHEMA,
        },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      const fallback = buildFallbackTemplate(stock, scenario);
      const apiMsg =
        typeof data?.error?.message === 'string'
          ? data.error.message
          : `Missing Link AI returned HTTP ${res.status}.`;
      return {
        ok: true,
        text: formatStructuredBriefToText(fallback),
        model: GEMINI_MODEL,
        structured: fallback,
        source: 'template_fallback',
        validationIssues: [apiMsg],
      };
    }

    const parts: { text?: string; thought?: boolean }[] =
      data?.candidates?.[0]?.content?.parts ?? [];
    const rawJsonText = parts
      .filter((p) => !p.thought)
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(rawJsonText);
    } catch {
      const fallback = buildFallbackTemplate(stock, scenario);
      return {
        ok: true,
        text: formatStructuredBriefToText(fallback),
        model: GEMINI_MODEL,
        structured: fallback,
        source: 'template_fallback',
        validationIssues: ['Model output was not valid JSON.'],
      };
    }

    const check = validateResearchOutput(parsed, stock);
    if (!check.valid || !check.data) {
      const fallback = buildFallbackTemplate(stock, scenario);
      return {
        ok: true,
        text: formatStructuredBriefToText(fallback),
        model: GEMINI_MODEL,
        structured: fallback,
        source: 'template_fallback',
        validationIssues: check.issues,
      };
    }

    const result: GeminiResearchResult = {
      ok: true,
      text: formatStructuredBriefToText(check.data),
      model: GEMINI_MODEL,
      cached: false,
      structured: check.data,
      source: 'gemini_validated',
    };
    responseCache.set(cacheKey, result);

    if (firebaseDb) {
      try {
        await setDoc(
          doc(firebaseDb, 'aiBriefs', toFirestoreDocId(cacheKey)),
          {
            cacheKey,
            ticker: stock.ticker.trim().toUpperCase(),
            scenario: scenario ?? 'brief',
            schemaVersion: BRIEF_SCHEMA_VERSION,
            model: GEMINI_MODEL,
            text: result.text,
            structured: check.data,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch {
        // Ignore Firestore write errors if rules disallow unauthenticated writes
      }
    }

    return result;
  } catch (err) {
    const fallback = buildFallbackTemplate(stock, scenario);
    return {
      ok: true,
      text: formatStructuredBriefToText(fallback),
      model: GEMINI_MODEL,
      structured: fallback,
      source: 'template_fallback',
      validationIssues: [
        err instanceof Error
          ? err.message
          : 'Network error while running Missing Link AI.',
      ],
    };
  }
}

export async function generateStockResearchBrief(
  stock: IndianStock,
  forceRefresh = false,
): Promise<GeminiResearchResult> {
  const summary = getSupplyChainSummary(stock);
  const allowedTickers = Array.from(getAllowedGraphTickers(stock)).join(', ');
  const partners = stock.supplyChain
    .map((n) => `${n.ticker} (${n.role}: ${n.exposure})`)
    .join('; ');

  const prompt = `Analyze ${stock.name} (${stock.exchange}: ${stock.ticker}, Sector: ${stock.sector}, Industry: ${stock.industry}).
Research focus: ${stock.researchFocus}
Known factual brief: ${stock.aiBrief}
Key monitorables: ${stock.aiRisks}
Mapped supply-chain graph (${summary.supplierCount} suppliers, ${summary.customerCount} customers, ${summary.peerCount} peers): ${partners}.
Allowed Tickers (strictly cite ONLY from this list): ${allowedTickers}

Return JSON with:
- summary: concise factual business & value-chain positioning
- drivers: 2 key structural/supply-chain dependency points
- risks: 2 operational risk monitorables
- citedTickers: array of tickers mentioned (subset of Allowed Tickers)`;

  return callStructuredResearch(
    `stock:${stock.ticker}`,
    prompt,
    stock,
    undefined,
    forceRefresh,
  );
}

export async function generateSupplyChainImpactAnalysis(
  stock: IndianStock,
  scenario: 'disruption' | 'boom',
  forceRefresh = false,
): Promise<GeminiResearchResult> {
  const ripples = simulateShockPropagation(stock.ticker, scenario).slice(0, 6);
  const allowedTickers = Array.from(getAllowedGraphTickers(stock)).join(', ');
  const rippleLines = ripples
    .map(
      (r) =>
        `Tier ${r.tier} ${r.ticker} (${r.role}, score ${r.impactScore}/100${
          r.viaTicker ? ` via ${r.viaTicker}` : ''
        }): ${r.exposure}`,
    )
    .join('\n');

  const scenarioLabel =
    scenario === 'disruption'
      ? 'Supply Chain Disruption / Production Bottleneck'
      : 'Demand Surge / Capex Expansion';

  const prompt = `Scenario at ${stock.name} (${stock.ticker}, ${stock.sector}): ${scenarioLabel}.
Computed Tier-1 & Tier-2 propagation:
${rippleLines}
Allowed Tickers (strictly cite ONLY from this list): ${allowedTickers}

Return JSON with:
- summary: concise 1-2 sentence scenario transmission overview
- drivers: 2 supply-chain impact transmission channels (upstream/downstream)
- risks: 1 operational constraint or buffer monitorable
- citedTickers: array of tickers mentioned (subset of Allowed Tickers)`;

  return callStructuredResearch(
    `splc:${stock.ticker}:${scenario}`,
    prompt,
    stock,
    scenario,
    forceRefresh,
  );
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const CHAT_PROHIBITED_REGEX =
  /\b(strong\s+buy|buy\s+rating|sell\s+rating|hold\s+rating|accumulate|target\s+price|price\s+target|upside\s+of|downside\s+of|guaranteed\s+returns|recommend\s+(buying|selling))\b/i;

export async function askStockQuestion(
  stock: IndianStock,
  history: ChatMessage[],
  question: string,
): Promise<{ ok: boolean; reply: string; error?: string }> {
  const cleanQ = question.trim();
  if (!cleanQ) {
    return { ok: false, reply: 'Please enter a question about this stock.' };
  }

  if (!isGeminiConfigured) {
    return {
      ok: false,
      reply: `Missing Link AI needs an API key in .env to answer custom questions. Based on verified data: ${stock.aiBrief}`,
      error: 'API key not configured',
    };
  }

  const partners =
    stock.supplyChain.length > 0
      ? stock.supplyChain
          .map((n) => `${n.ticker} (${n.role}: ${n.exposure})`)
          .join('; ')
      : 'Not loaded yet';

  const chatSystem = `You are Missing Link AI, an educational Indian equity and supply-chain research assistant.
Company context: ${stock.name} (${stock.exchange}: ${stock.ticker}, Sector: ${stock.sector}, Industry: ${stock.industry}).
Research focus: ${stock.researchFocus}
Brief: ${stock.aiBrief}
Key risks: ${stock.aiRisks}
Supply-chain nodes: ${partners}

Strict rules:
1. Answer only what helps research the business, financials, industry structure, and supply chain.
2. NEVER provide Buy, Sell, Hold, Accumulate ratings or price targets.
3. Keep answers under 140 words and format clearly with "- **Point:** explanation" bullets.`;

  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    })),
    {
      role: 'user',
      parts: [{ text: cleanQ }],
    },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    GEMINI_API_KEY,
  )}`;

  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: chatSystem }] },
          contents,
          generationConfig: {
            temperature: 0.25,
            maxOutputTokens: 380,
          },
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const parts: { text?: string; thought?: boolean }[] =
          data?.candidates?.[0]?.content?.parts ?? [];
        const reply = parts
          .filter((p) => !p.thought)
          .map((p) => p.text ?? '')
          .join('')
          .trim();

        if (!reply) {
          return {
            ok: false,
            reply:
              'Missing Link AI could not generate a response right now. Please try rephrasing your question.',
          };
        }

        if (CHAT_PROHIBITED_REGEX.test(reply)) {
          return {
            ok: true,
            reply: `- **Business Overview:** ${stock.aiBrief}\n- **Operational Monitorables:** ${stock.aiRisks}\n- **Compliance Note:** Missing Link AI provides factual research only and does not issue ratings or price targets.`,
          };
        }

        return { ok: true, reply };
      }

      if (attempt === 0 && (res.status === 429 || res.status === 503)) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }

      const msg =
        typeof data?.error?.message === 'string'
          ? data.error.message
          : `Missing Link AI returned HTTP ${res.status}.`;
      return {
        ok: false,
        reply: `Unable to reach live AI right now (${msg}). Summary for ${stock.ticker}: ${stock.aiBrief}`,
        error: msg,
      };
    }
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Network error during AI request.';
    return {
      ok: false,
      reply: `Connection error (${msg}). Summary for ${stock.ticker}: ${stock.aiBrief}`,
      error: msg,
    };
  }

  return {
    ok: false,
    reply: `Summary for ${stock.ticker}: ${stock.aiBrief}`,
  };
}

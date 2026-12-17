// src/services/geminiResearch.ts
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
): Promise<GeminiResearchResult> {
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

  const cached = responseCache.get(cacheKey);
  if (cached) {
    return {
      ...cached,
      cached: true,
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

  return callStructuredResearch(`stock:${stock.ticker}`, prompt, stock);
}

export async function generateSupplyChainImpactAnalysis(
  stock: IndianStock,
  scenario: 'disruption' | 'boom',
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
  );
}

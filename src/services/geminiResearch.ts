// src/services/geminiResearch.ts
import { IndianStock } from '../data/indianStocks';
import {
  getSupplyChainSummary,
  simulateShockPropagation,
} from '../utils/supplyChainEngine';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_API_KEY = (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();

export const isGeminiConfigured = GEMINI_API_KEY.length > 0;

export interface GeminiResearchResult {
  ok: boolean;
  text: string;
  model: string;
  cached?: boolean;
  error?: string;
}

const responseCache = new Map<string, string>();

const SYSTEM_INSTRUCTION = `You are a neutral Indian equity & supply-chain research assistant for Missing Link.
Strict compliance rules:
1. Provide factual, structural, and supply-chain insights only.
2. NEVER give Buy, Sell, Hold, Accumulate, or target-price recommendations.
3. Keep formatting clean and mobile-friendly: output 3 concise bullet lines formatted strictly as "- **Label:** Concise factual point." under 150 words total, with no extra headers or nested asterisks.
4. Mention sector structure, supply/demand dependencies, and operational risk monitorables objectively.`;

async function callGemini(
  cacheKey: string,
  userPrompt: string,
): Promise<GeminiResearchResult> {
  if (!isGeminiConfigured) {
    return {
      ok: false,
      text: '',
      model: GEMINI_MODEL,
      error:
        'Missing Link AI is not configured yet. Add your AI API key in .env and restart Expo.',
    };
  }

  const cached = responseCache.get(cacheKey);
  if (cached) {
    return {
      ok: true,
      text: cached,
      model: GEMINI_MODEL,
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
          temperature: 0.3,
          maxOutputTokens: 420,
        },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      const apiMsg =
        typeof data?.error?.message === 'string'
          ? data.error.message
          : `Missing Link AI returned HTTP ${res.status}.`;
      return {
        ok: false,
        text: '',
        model: GEMINI_MODEL,
        error: apiMsg,
      };
    }

    const parts: { text?: string; thought?: boolean }[] =
      data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p) => !p.thought)
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!text) {
      return {
        ok: false,
        text: '',
        model: GEMINI_MODEL,
        error: 'Missing Link AI returned an empty response. Please try again.',
      };
    }

    responseCache.set(cacheKey, text);
    return {
      ok: true,
      text,
      model: GEMINI_MODEL,
      cached: false,
    };
  } catch (err) {
    return {
      ok: false,
      text: '',
      model: GEMINI_MODEL,
      error:
        err instanceof Error
          ? err.message
          : 'Network error while running Missing Link AI.',
    };
  }
}

export async function generateStockResearchBrief(
  stock: IndianStock,
): Promise<GeminiResearchResult> {
  const summary = getSupplyChainSummary(stock);
  const partners = stock.supplyChain
    .map((n) => `${n.ticker} (${n.role}: ${n.exposure})`)
    .join('; ');

  const prompt = `Analyze ${stock.name} (${stock.exchange}: ${stock.ticker}, Sector: ${stock.sector}, Industry: ${stock.industry}).
Research focus: ${stock.researchFocus}
Known factual brief: ${stock.aiBrief}
Key monitorables: ${stock.aiRisks}
Mapped supply-chain graph (${summary.supplierCount} suppliers, ${summary.customerCount} customers, ${summary.peerCount} peers): ${partners}.

Produce 3 short bullets:
- Core Business & Value Chain Position
- Key Supply-Chain Dependencies
- Operational Risk Monitorables
Do NOT mention stock prices, price targets, or Buy/Sell/Hold views.`;

  return callGemini(`stock:${stock.ticker}`, prompt);
}

export async function generateSupplyChainImpactAnalysis(
  stock: IndianStock,
  scenario: 'disruption' | 'boom',
): Promise<GeminiResearchResult> {
  const ripples = simulateShockPropagation(stock.ticker, scenario).slice(0, 6);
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

Provide 3 concise analytical bullets on how this operational scenario transmits upstream to suppliers, downstream to enterprise/retail customers, and across Indian sector peers. Keep it purely educational & factual (no trading calls or price targets).`;

  return callGemini(`splc:${stock.ticker}:${scenario}`, prompt);
}

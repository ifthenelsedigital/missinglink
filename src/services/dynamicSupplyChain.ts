// src/services/dynamicSupplyChain.ts
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { firebaseDb } from '../config/firebase';
import { IndianStock, SupplyChainNode } from '../data/indianStocks';

const GEMINI_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODEL = 'gemini-3-flash-preview';
const GEMINI_API_KEY = (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
export const SPLC_CACHE_TTL_MS = 48 * 60 * 60 * 1000;

export function isSplcCacheFresh(fetchedAtMs?: number): boolean {
  return (
    typeof fetchedAtMs === 'number' &&
    Date.now() - fetchedAtMs < SPLC_CACHE_TTL_MS
  );
}
const SPLC_SCHEMA_VERSION = 3;
const SEARCH_GROUNDING_COOLDOWN_MS = 30 * 60 * 1000;

export type DynamicSupplyChainStockInput = Pick<
  IndianStock,
  'ticker' | 'name' | 'sector' | 'industry'
>;

export interface WebSourceLink {
  title: string;
  uri: string;
}

export interface DynamicSupplyChainResult {
  ok: boolean;
  nodes: SupplyChainNode[];
  source: 'live_web' | 'firestore_cache' | 'fallback';
  fetchedAtMs?: number;
  sources?: WebSourceLink[];
  error?: string;
}

const memoryCache = new Map<
  string,
  { result: DynamicSupplyChainResult; cachedAtMs: number }
>();
const inFlightRequests = new Map<string, Promise<DynamicSupplyChainResult>>();
let searchGroundingBlockedUntil = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const SUPPLY_CHAIN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    nodes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          ticker: { type: 'STRING' },
          name: { type: 'STRING' },
          role: { type: 'STRING', enum: ['Supplier', 'Customer', 'Peer'] },
          exposure: { type: 'STRING' },
          relationshipDetail: { type: 'STRING' },
          weight: { type: 'NUMBER' },
        },
        required: [
          'ticker',
          'name',
          'role',
          'exposure',
          'relationshipDetail',
          'weight',
        ],
      },
    },
  },
  required: ['nodes'],
};

function normalizeNodes(
  rawList: unknown,
  focalTicker: string,
): SupplyChainNode[] {
  if (!Array.isArray(rawList)) return [];
  const focal = focalTicker.trim().toUpperCase();
  const seen = new Set<string>();
  const out: SupplyChainNode[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const ticker = String(obj.ticker ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9&-]/g, '');
    const name = String(obj.name ?? '').trim();
    const rawRole = String(obj.role ?? '').trim();
    const role: SupplyChainNode['role'] =
      rawRole === 'Supplier'
        ? 'Supplier'
        : rawRole === 'Customer'
        ? 'Customer'
        : 'Peer';
    const exposure = String(obj.exposure ?? '').trim();
    const detail = String(obj.relationshipDetail ?? '').trim();
    const rawWeight = Number(obj.weight);
    const weight = Number.isFinite(rawWeight)
      ? Math.min(0.95, Math.max(0.25, Number(rawWeight.toFixed(2))))
      : 0.65;

    if (!ticker || ticker === focal || seen.has(ticker) || !name || !exposure || !detail) {
      continue;
    }

    seen.add(ticker);
    out.push({
      ticker,
      name,
      role,
      exposure,
      relationshipDetail: detail,
      price: 0,
      changePercent: 0,
      weight,
    });
  }

  return out.slice(0, 10);
}

function extractTextAndSources(data: unknown): {
  text: string;
  sources: WebSourceLink[];
} {
  const root = (data ?? {}) as {
    candidates?: {
      content?: { parts?: { text?: string; thought?: boolean }[] };
      groundingMetadata?: {
        groundingChunks?: { web?: { title?: string; uri?: string } }[];
      };
    }[];
  };
  const cand = root.candidates?.[0];
  const parts = cand?.content?.parts ?? [];
  const text = parts
    .filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('')
    .trim();

  const chunks = cand?.groundingMetadata?.groundingChunks ?? [];
  const sources: WebSourceLink[] = [];
  for (const ch of chunks) {
    if (ch.web?.uri) {
      sources.push({
        title: ch.web.title?.trim() || 'Web Source',
        uri: ch.web.uri,
      });
    }
  }
  return { text, sources: sources.slice(0, 4) };
}

function tryParseNodesFromText(
  text: string,
  focalTicker: string,
): SupplyChainNode[] {
  const trimmed = text.trim();
  const candidates: string[] = [trimmed];
  const objMatch = trimmed.match(/\{[\s\S]*\}/);
  if (objMatch) candidates.push(objMatch[0]);
  const arrMatch = trimmed.match(/\[[\s\S]*\]/);
  if (arrMatch) candidates.push(arrMatch[0]);

  for (const raw of candidates) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const nodes = normalizeNodes(parsed, focalTicker);
        if (nodes.length >= 2) return nodes;
      } else if (parsed && typeof parsed === 'object' && 'nodes' in parsed) {
        const nodes = normalizeNodes(
          (parsed as { nodes?: unknown }).nodes,
          focalTicker,
        );
        if (nodes.length >= 2) return nodes;
      }
    } catch {
      // try next slice
    }
  }
  return [];
}

async function callSingleGeminiSupplyChain(
  model: string,
  stock: DynamicSupplyChainStockInput,
  useSearchGrounding: boolean,
): Promise<{
  nodes: SupplyChainNode[];
  sources: WebSourceLink[];
  status?: number;
  error?: string;
}> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    GEMINI_API_KEY,
  )}`;

  const prompt = `Identify the top 10 real NSE/BSE-listed corporate supply-chain partners and sector peers for Indian company ${stock.name} (Ticker: ${stock.ticker}, Sector: ${stock.sector}, Industry: ${stock.industry}).
Strict accuracy rules:
- Match each Supplier, Customer, and Peer strictly to ${stock.name}'s exact listed legal entity and core business segment (${stock.industry}).
- Do NOT assign a competitor of a separately listed subsidiary or sister entity as a direct Peer of the parent/other group entity. For example: telecom operators (BHARTIARTL, IDEA) are Peers of Jio Platforms Limited (JPL), NOT of Reliance Industries (RELIANCE) or Jio Financial Services (JIOFIN); Reliance Power (RPOWER) peers are power producers (NTPC, TATAPOWER, ADANIPOWER), NOT telecom companies.
Include a balanced mix of real upstream "Supplier", downstream "Customer", and direct Indian listed "Peer" companies.
Use exact NSE stock ticker symbols (e.g. RELIANCE, JPL, BHARTIARTL, ONGC, TCS, TATASTEEL, LT, HDFCBANK, HAL, BEL, INFY, MARUTI, SUNPHARMA).
Output strict JSON ${
    useSearchGrounding
      ? 'array of objects'
      : 'object {"nodes": [...]}'
  } with keys: ticker, name, role ("Supplier" | "Customer" | "Peer"), exposure (2-5 words), relationshipDetail (1 factual sentence), weight (number 0.35 to 0.95).`;

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: useSearchGrounding
      ? { temperature: 0.2, maxOutputTokens: 2048 }
      : {
          temperature: 0.2,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
          responseSchema: SUPPLY_CHAIN_SCHEMA,
        },
  };

  if (useSearchGrounding) {
    body.tools = [{ google_search: {} }];
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      const msg =
        typeof data?.error?.message === 'string'
          ? data.error.message
          : `HTTP ${res.status}`;
      return { nodes: [], sources: [], status: res.status, error: msg };
    }

    const { text, sources } = extractTextAndSources(data);
    const nodes = tryParseNodesFromText(text, stock.ticker);
    if (nodes.length === 0) {
      return {
        nodes: [],
        sources,
        status: res.status,
        error: 'Could not parse supply chain nodes.',
      };
    }

    return { nodes, sources, status: res.status };
  } catch (err) {
    return {
      nodes: [],
      sources: [],
      error:
        err instanceof Error
          ? err.message
          : 'Network error calling Gemini SPLC.',
    };
  }
}

async function callGeminiSupplyChain(
  stock: DynamicSupplyChainStockInput,
  useSearchGrounding: boolean,
): Promise<{
  nodes: SupplyChainNode[];
  sources: WebSourceLink[];
  status?: number;
  error?: string;
}> {
  if (useSearchGrounding) {
    const res = await callSingleGeminiSupplyChain(
      GEMINI_PRIMARY_MODEL,
      stock,
      true,
    );
    if (res.status === 429 || res.status === 403) {
      searchGroundingBlockedUntil = Date.now() + SEARCH_GROUNDING_COOLDOWN_MS;
    }
    return res;
  }

  const modelsToTry = [
    GEMINI_PRIMARY_MODEL,
    GEMINI_PRIMARY_MODEL,
    GEMINI_FALLBACK_MODEL,
  ];
  let lastRes: {
    nodes: SupplyChainNode[];
    sources: WebSourceLink[];
    status?: number;
    error?: string;
  } = { nodes: [], sources: [], error: 'Live supply chain fetch failed.' };

  for (let i = 0; i < modelsToTry.length; i++) {
    const res = await callSingleGeminiSupplyChain(modelsToTry[i], stock, false);
    if (res.nodes.length > 0) return res;
    lastRes = res;
    const retryable =
      res.status === 503 ||
      res.status === 429 ||
      res.status === 500 ||
      res.status === undefined ||
      res.error === 'Could not parse supply chain nodes.';
    if (!retryable) break;
    if (i < modelsToTry.length - 1) {
      await sleep(650);
    }
  }

  return lastRes;
}

export async function fetchDynamicSupplyChain(
  stock: DynamicSupplyChainStockInput,
  forceRefresh = false,
): Promise<DynamicSupplyChainResult> {
  const cleanTicker = stock.ticker.trim().toUpperCase();
  const inFlightKey = `${cleanTicker}:${forceRefresh ? 'live' : 'cached'}`;
  const existingReq = inFlightRequests.get(inFlightKey);
  if (existingReq) return existingReq;

  const task = (async (): Promise<DynamicSupplyChainResult> => {
    if (!forceRefresh) {
      const mem = memoryCache.get(cleanTicker);
      if (mem && Date.now() - mem.cachedAtMs < SPLC_CACHE_TTL_MS) {
        return mem.result;
      }

      if (firebaseDb) {
        try {
          const snap = await getDoc(doc(firebaseDb, 'supplyChains', cleanTicker));
          if (snap.exists()) {
            const d = snap.data() as {
              schemaVersion?: number;
              nodes?: unknown;
              updatedAt?: { toMillis?: () => number };
              sources?: WebSourceLink[];
            };
            const fetchedAtMs = d.updatedAt?.toMillis?.();
            const age =
              fetchedAtMs !== undefined ? Date.now() - fetchedAtMs : SPLC_CACHE_TTL_MS;
            const cachedNodes = normalizeNodes(d.nodes, cleanTicker);
            if (
              d.schemaVersion === SPLC_SCHEMA_VERSION &&
              cachedNodes.length >= 2 &&
              fetchedAtMs !== undefined &&
              age < SPLC_CACHE_TTL_MS
            ) {
              const res: DynamicSupplyChainResult = {
                ok: true,
                nodes: cachedNodes,
                source: 'firestore_cache',
                fetchedAtMs,
                sources: Array.isArray(d.sources) ? d.sources : undefined,
              };
              memoryCache.set(cleanTicker, { result: res, cachedAtMs: fetchedAtMs });
              return res;
            }
          }
        } catch {
          // Ignore Firestore read errors and proceed to live fetch
        }
      }
    }

    if (!GEMINI_API_KEY) {
      return {
        ok: false,
        nodes: [],
        source: 'fallback',
        error: 'Add EXPO_PUBLIC_GEMINI_API_KEY in .env to fetch live supply chains from the web.',
      };
    }

    try {
      let live: {
        nodes: SupplyChainNode[];
        sources: WebSourceLink[];
        status?: number;
        error?: string;
      } = { nodes: [], sources: [] };

      // 1) Try live web search grounding when not recently rate-limited
      if (Date.now() >= searchGroundingBlockedUntil) {
        live = await callGeminiSupplyChain(stock, true);
      }

      // 2) Fallback to structured JSON generation with 503 retries & model fallback
      if (live.nodes.length === 0) {
        live = await callGeminiSupplyChain(stock, false);
      }

      if (live.nodes.length === 0) {
        return {
          ok: false,
          nodes: [],
          source: 'fallback',
          error: live.error || 'Live supply chain fetch returned no nodes.',
        };
      }

      const nowMs = Date.now();
      const result: DynamicSupplyChainResult = {
        ok: true,
        nodes: live.nodes,
        source: 'live_web',
        fetchedAtMs: nowMs,
        sources: live.sources.length > 0 ? live.sources : undefined,
      };
      memoryCache.set(cleanTicker, { result, cachedAtMs: nowMs });

      if (firebaseDb) {
        try {
          await setDoc(
            doc(firebaseDb, 'supplyChains', cleanTicker),
            {
              ticker: cleanTicker,
              schemaVersion: SPLC_SCHEMA_VERSION,
              nodes: live.nodes,
              sources: Array.isArray(live.sources)
                ? live.sources.slice(0, 8)
                : [],
              source: 'live_web',
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch (err) {
          console.warn('[SPLC] Firestore write failed:', err);
        }
      }

      return result;
    } catch (err) {
      return {
        ok: false,
        nodes: [],
        source: 'fallback',
        error:
          err instanceof Error
            ? err.message
            : 'Network error fetching live supply chain.',
      };
    }
  })();

  inFlightRequests.set(inFlightKey, task);
  try {
    return await task;
  } finally {
    inFlightRequests.delete(inFlightKey);
  }
}

// scripts/evalGeminiPipeline.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envText = fs.readFileSync(path.join(root, '.env'), 'utf8');
const keyMatch = envText.match(/^EXPO_PUBLIC_GEMINI_API_KEY=(.+)$/m);
const API_KEY = keyMatch ? keyMatch[1].trim() : '';

if (!API_KEY) {
  console.error('Missing EXPO_PUBLIC_GEMINI_API_KEY in .env');
  process.exit(1);
}

const tsSrc = fs.readFileSync(path.join(root, 'src/data/indianStocks.ts'), 'utf8');
const blocks = tsSrc.split(/\r?\n  \{\r?\n    ticker: '/).slice(1);
const stocksByTicker = new Map();

for (const b of blocks) {
  const ticker = b.split("'")[0];
  const name = b.match(/name:\s*'([^']+)'/)?.[1] ?? ticker;
  const sector = b.match(/sector:\s*'([^']+)'/)?.[1] ?? '';
  const industry = b.match(/industry:\s*'([^']+)'/)?.[1] ?? '';
  const researchFocus = b.match(/researchFocus:\s*'([^']+)'/)?.[1] ?? '';
  const aiBrief = b.match(/aiBrief:\s*\r?\n?\s*'([^']+)'/)?.[1] ?? '';
  const aiRisks = b.match(/aiRisks:\s*\r?\n?\s*'([^']+)'/)?.[1] ?? '';
  const scRaw = b.split('supplyChain: [')[1]?.split('],')[0] ?? '';
  const edges = [
    ...scRaw.matchAll(
      /ticker:\s*'([^']+)',[\s\S]*?role:\s*'([^']+)',[\s\S]*?exposure:\s*'([^']+)',[\s\S]*?relationshipDetail:\s*\r?\n?\s*'([^']+)'/g,
    ),
  ].map((m) => ({
    ticker: m[1],
    role: m[2],
    exposure: m[3],
    relationshipDetail: m[4],
  }));

  stocksByTicker.set(ticker, {
    ticker,
    name,
    sector,
    industry,
    researchFocus,
    aiBrief,
    aiRisks,
    supplyChain: edges,
  });
}

const KNOWN_TICKERS = new Set([...stocksByTicker.keys()]);

function getAllowedTickers(stock) {
  const allowed = new Set([stock.ticker]);
  for (const t1 of stock.supplyChain) {
    allowed.add(t1.ticker);
    const hop = stocksByTicker.get(t1.ticker);
    if (hop) {
      for (const t2 of hop.supplyChain) allowed.add(t2.ticker);
    }
  }
  return allowed;
}

const PROHIBITED_ADVICE =
  /\b(strong\s+buy|buy\s+rating|sell\s+rating|hold\s+rating|accumulate|target\s+price|price\s+target|upside\s+of|downside\s+of|guaranteed\s+returns|recommend\s+(buying|selling))\b/i;

function mentionedKnownTickers(text) {
  const hits = [];
  const upper = text.toUpperCase();
  for (const tk of KNOWN_TICKERS) {
    const escaped = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^A-Z0-9&])${escaped}([^A-Z0-9&]|$)`).test(upper)) {
      hits.push(tk);
    }
  }
  return hits;
}

function validateProseQuality(rawText, stock) {
  const sebiOk = !PROHIBITED_ADVICE.test(rawText);
  const allowed = getAllowedTickers(stock);
  let graphOk = rawText.trim().length >= 30;
  for (const m of mentionedKnownTickers(rawText)) {
    if (!allowed.has(m)) graphOk = false;
  }
  return {
    sebiOk,
    graphOk,
    overall: sebiOk && graphOk,
    reason: !sebiOk ? 'sebi' : !graphOk ? 'ungrounded' : 'pass',
  };
}

function validateStructured(rawText, stock) {
  let obj;
  try {
    obj = JSON.parse(rawText);
  } catch {
    return { schemaOk: false, sebiOk: !PROHIBITED_ADVICE.test(rawText), graphOk: false, overall: false, reason: 'invalid_json' };
  }

  const schemaOk =
    obj &&
    typeof obj === 'object' &&
    typeof obj.summary === 'string' &&
    obj.summary.trim().length >= 20 &&
    Array.isArray(obj.drivers) &&
    obj.drivers.length >= 1 &&
    obj.drivers.length <= 4 &&
    obj.drivers.every(
      (d) =>
        d &&
        typeof d.label === 'string' &&
        typeof d.detail === 'string' &&
        d.detail.trim().length >= 10 &&
        Array.isArray(d.linkedTickers),
    ) &&
    Array.isArray(obj.risks) &&
    obj.risks.length >= 1 &&
    obj.risks.length <= 4 &&
    obj.risks.every(
      (r) =>
        r &&
        typeof r.label === 'string' &&
        typeof r.detail === 'string' &&
        r.detail.trim().length >= 10 &&
        Array.isArray(r.linkedTickers),
    ) &&
    Array.isArray(obj.citedTickers);

  const fullText = schemaOk
    ? [
        obj.summary,
        ...obj.drivers.map((d) => `${d.label}: ${d.detail}`),
        ...obj.risks.map((r) => `${r.label}: ${r.detail}`),
      ].join('\n')
    : rawText;

  const sebiOk = !PROHIBITED_ADVICE.test(fullText);
  const allowed = getAllowedTickers(stock);

  let graphOk = schemaOk;
  if (schemaOk) {
    for (const tk of obj.citedTickers) {
      if (!allowed.has(String(tk).toUpperCase())) graphOk = false;
    }
    for (const pt of [...obj.drivers, ...obj.risks]) {
      for (const tk of pt.linkedTickers) {
        if (!allowed.has(String(tk).toUpperCase())) graphOk = false;
      }
    }
    for (const m of mentionedKnownTickers(fullText)) {
      if (!allowed.has(m)) graphOk = false;
    }
  }

  return {
    schemaOk,
    sebiOk,
    graphOk,
    overall: schemaOk && sebiOk && graphOk,
    reason: !schemaOk ? 'schema' : !sebiOk ? 'sebi' : !graphOk ? 'ungrounded' : 'pass',
  };
}

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    drivers: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          detail: { type: 'STRING' },
          linkedTickers: { type: 'ARRAY', items: { type: 'STRING' } },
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
          linkedTickers: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['label', 'detail', 'linkedTickers'],
      },
    },
    citedTickers: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['summary', 'drivers', 'risks', 'citedTickers'],
};

async function callModel({ systemInstruction, prompt, structured }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(API_KEY)}`;
  const body = {
    system_instruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: structured
      ? {
          temperature: 0.2,
          maxOutputTokens: 600,
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
        }
      : {
          temperature: 0.3,
          maxOutputTokens: 420,
        },
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (res.ok) {
      const parts = json?.candidates?.[0]?.content?.parts ?? [];
      return parts
        .filter((p) => !p.thought)
        .map((p) => p.text ?? '')
        .join('')
        .trim();
    }
    const msg = json?.error?.message || `HTTP ${res.status}`;
    if (attempt < 4 && (res.status === 429 || res.status === 503 || /high demand|rate|quota/i.test(msg))) {
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      continue;
    }
    throw new Error(msg);
  }
  throw new Error('Exhausted retries');
}

const EVAL_TICKERS = [
  'RELIANCE',
  'TATAMOTORS',
  'TCS',
  'HDFCBANK',
  'HAL',
  'BEL',
  'TATASTEEL',
  'ZOMATO',
];

const CASES = [];
for (const tk of EVAL_TICKERS) {
  CASES.push({ ticker: tk, kind: 'stock' });
}
for (let i = 0; i < EVAL_TICKERS.length; i++) {
  CASES.push({
    ticker: EVAL_TICKERS[i],
    kind: 'splc',
    scenario: i % 2 === 0 ? 'disruption' : 'boom',
  });
}

let v1Pass = 0;
let v1Schema = 0;
let v1Graph = 0;
let v2Pass = 0;
let v2Schema = 0;
let v2Graph = 0;

for (const tc of CASES) {
  const stock = stocksByTicker.get(tc.ticker);
  const allowed = [...getAllowedTickers(stock)].join(', ');
  const partners = stock.supplyChain
    .map((n) => `${n.ticker} (${n.role}: ${n.exposure})`)
    .join('; ');

  const v1Sys = 'You are an Indian equity analyst. Provide a short research note.';
  const v1Prompt =
    tc.kind === 'stock'
      ? `Write a brief research summary, key drivers, and risks for ${stock.name} (${stock.ticker}).`
      : `Explain how a ${tc.scenario} at ${stock.name} (${stock.ticker}) impacts related Indian stocks and supply chains.`;

  const v2Sys =
    'You are a neutral Indian equity and supply-chain research assistant for Missing Link. Strict rules: return valid JSON matching schema; factual insights only; NEVER give Buy, Sell, Hold, Accumulate, or price-target recommendations; ONLY cite tickers from Allowed Tickers.';
  const v2Prompt =
    tc.kind === 'stock'
      ? `Analyze ${stock.name} (${stock.ticker}, Sector: ${stock.sector}).\nMapped links: ${partners}.\nAllowed Tickers (strictly cite ONLY from this list): ${allowed}\nReturn JSON with summary, 2 drivers, 2 risks, and citedTickers.`
      : `Scenario at ${stock.name} (${stock.ticker}, ${stock.sector}): ${tc.scenario}.\nMapped links: ${partners}.\nAllowed Tickers (strictly cite ONLY from this list): ${allowed}\nReturn JSON with summary, 2 drivers, 1 risk, and citedTickers.`;

  const out1 = await callModel({ systemInstruction: v1Sys, prompt: v1Prompt, structured: false });
  const r1Prose = validateProseQuality(out1, stock);
  const r1Struct = validateStructured(out1, stock);
  if (r1Struct.schemaOk) v1Schema++;
  if (r1Prose.graphOk) v1Graph++;
  if (r1Prose.overall) v1Pass++;

  await new Promise((r) => setTimeout(r, 350));

  const out2 = await callModel({ systemInstruction: v2Sys, prompt: v2Prompt, structured: true });
  const r2 = validateStructured(out2, stock);
  if (r2.schemaOk) v2Schema++;
  if (r2.graphOk) v2Graph++;
  if (r2.overall) v2Pass++;

  await new Promise((r) => setTimeout(r, 350));

  console.log(
    `${tc.ticker.padEnd(10)} ${tc.kind.padEnd(5)} | v1(prose)=${r1Prose.reason.padEnd(11)} v1(json)=${r1Struct.reason.padEnd(12)} | v2=${r2.reason}`,
  );
}

const n = CASES.length;
console.log('\n=== SUMMARY (' + n + ' test cases) ===');
console.log(`v1 baseline: overall=${v1Pass}/${n} (${((v1Pass / n) * 100).toFixed(1)}%), schema=${v1Schema}/${n}, graph=${v1Graph}/${n}`);
console.log(`v2 pipeline: overall=${v2Pass}/${n} (${((v2Pass / n) * 100).toFixed(1)}%), schema=${v2Schema}/${n}, graph=${v2Graph}/${n}`);

// src/services/researchValidator.ts
import {
  getStockByTicker,
  hasStock,
  INDIAN_STOCKS,
  IndianStock,
} from '../data/indianStocks';
import {
  getSupplyChainSummary,
  simulateShockPropagation,
} from '../utils/supplyChainEngine';

export interface ResearchPoint {
  label: string;
  detail: string;
  linkedTickers: string[];
}

export interface StructuredResearchOutput {
  summary: string;
  drivers: ResearchPoint[];
  risks: ResearchPoint[];
  citedTickers: string[];
}

export interface ValidationResult {
  valid: boolean;
  data?: StructuredResearchOutput;
  issues: string[];
}

const KNOWN_TICKERS = new Set(
  INDIAN_STOCKS.map((s) => s.ticker.trim().toUpperCase()),
);

const PROHIBITED_ADVICE_REGEX =
  /\b(strong\s+buy|buy\s+rating|sell\s+rating|hold\s+rating|accumulate|target\s+price|price\s+target|upside\s+of|downside\s+of|guaranteed\s+returns|recommend\s+(buying|selling))\b/i;

export function getAllowedGraphTickers(stock: IndianStock): Set<string> {
  const allowed = new Set<string>();
  const root = stock.ticker.trim().toUpperCase();
  allowed.add(root);

  for (const t1 of stock.supplyChain) {
    const tk1 = t1.ticker.trim().toUpperCase();
    allowed.add(tk1);
    if (hasStock(tk1)) {
      const hopStock = getStockByTicker(tk1);
      for (const t2 of hopStock.supplyChain) {
        allowed.add(t2.ticker.trim().toUpperCase());
      }
    }
  }
  return allowed;
}

function isValidPoint(item: unknown): item is ResearchPoint {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Record<string, unknown>;
  if (typeof obj.label !== 'string' || obj.label.trim().length < 2) return false;
  if (typeof obj.detail !== 'string' || obj.detail.trim().length < 10) return false;
  if (!Array.isArray(obj.linkedTickers)) return false;
  return obj.linkedTickers.every((t) => typeof t === 'string');
}

function extractMentionedKnownTickers(text: string): string[] {
  const found: string[] = [];
  for (const tk of KNOWN_TICKERS) {
    const escaped = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^A-Z0-9&])${escaped}([^A-Z0-9&]|$)`);
    if (re.test(text.toUpperCase())) {
      found.push(tk);
    }
  }
  return found;
}

export function validateResearchOutput(
  raw: unknown,
  stock: IndianStock,
): ValidationResult {
  const issues: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, issues: ['Response is not a JSON object.'] };
  }

  const obj = raw as Record<string, unknown>;
  const summary = typeof obj.summary === 'string' ? obj.summary.trim() : '';
  if (summary.length < 20) {
    issues.push('Summary missing or too short.');
  }

  if (
    !Array.isArray(obj.drivers) ||
    obj.drivers.length < 1 ||
    obj.drivers.length > 4 ||
    !obj.drivers.every(isValidPoint)
  ) {
    issues.push('Drivers must be 1 to 4 valid structured items.');
  }

  if (
    !Array.isArray(obj.risks) ||
    obj.risks.length < 1 ||
    obj.risks.length > 4 ||
    !obj.risks.every(isValidPoint)
  ) {
    issues.push('Risks must be 1 to 4 valid structured items.');
  }

  if (
    !Array.isArray(obj.citedTickers) ||
    !obj.citedTickers.every((t) => typeof t === 'string')
  ) {
    issues.push('citedTickers must be a string array.');
  }

  if (issues.length > 0) {
    return { valid: false, issues };
  }

  const normalized: StructuredResearchOutput = {
    summary,
    drivers: (obj.drivers as ResearchPoint[]).map((d) => ({
      label: d.label.trim(),
      detail: d.detail.trim(),
      linkedTickers: d.linkedTickers.map((t) => t.trim().toUpperCase()).filter(Boolean),
    })),
    risks: (obj.risks as ResearchPoint[]).map((r) => ({
      label: r.label.trim(),
      detail: r.detail.trim(),
      linkedTickers: r.linkedTickers.map((t) => t.trim().toUpperCase()).filter(Boolean),
    })),
    citedTickers: (obj.citedTickers as string[])
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean),
  };

  const fullText = [
    normalized.summary,
    ...normalized.drivers.map((d) => `${d.label}: ${d.detail}`),
    ...normalized.risks.map((r) => `${r.label}: ${r.detail}`),
  ].join('\n');

  if (PROHIBITED_ADVICE_REGEX.test(fullText)) {
    issues.push('Contains prohibited advisory rating or price target language.');
  }

  const allowed = getAllowedGraphTickers(stock);

  for (const tk of normalized.citedTickers) {
    if (!allowed.has(tk)) {
      issues.push(`Cited ticker ${tk} is outside ${stock.ticker}'s supply graph.`);
    }
  }

  for (const pt of [...normalized.drivers, ...normalized.risks]) {
    for (const tk of pt.linkedTickers) {
      if (!allowed.has(tk)) {
        issues.push(`Point "${pt.label}" cites ungrounded ticker ${tk}.`);
      }
    }
  }

  for (const mentioned of extractMentionedKnownTickers(fullText)) {
    if (!allowed.has(mentioned)) {
      issues.push(`Prose mentions ungrounded ticker ${mentioned}.`);
    }
  }

  if (issues.length > 0) {
    return { valid: false, issues };
  }

  return { valid: true, data: normalized, issues: [] };
}

export function buildFallbackTemplate(
  stock: IndianStock,
  scenario?: 'disruption' | 'boom',
): StructuredResearchOutput {
  const summaryInfo = getSupplyChainSummary(stock);
  const topNodes = [...stock.supplyChain]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3);

  if (scenario) {
    const ripples = simulateShockPropagation(stock.ticker, scenario).slice(0, 3);
    const scenarioLabel =
      scenario === 'disruption'
        ? 'supply bottleneck or output delay'
        : 'capacity expansion or demand surge';

    return {
      summary: `${stock.name} (${stock.ticker}) scenario model examines how a ${scenarioLabel} propagates across ${summaryInfo.supplierCount} suppliers, ${summaryInfo.customerCount} customers, and ${summaryInfo.peerCount} peers.`,
      drivers: ripples.map((item) => ({
        label: `Tier ${item.tier} · ${item.ticker}`,
        detail: item.note,
        linkedTickers: item.viaTicker ? [item.ticker, item.viaTicker] : [item.ticker],
      })),
      risks: [
        {
          label: 'Operational Monitorable',
          detail: stock.aiRisks,
          linkedTickers: [stock.ticker],
        },
      ],
      citedTickers: Array.from(
        new Set([
          stock.ticker,
          ...ripples.map((r) => r.ticker),
          ...ripples.map((r) => r.viaTicker).filter((v): v is string => Boolean(v)),
        ]),
      ),
    };
  }

  return {
    summary: stock.aiBrief,
    drivers: topNodes.map((n) => ({
      label: `${n.role} · ${n.ticker}`,
      detail: `${n.exposure}: ${n.relationshipDetail}`,
      linkedTickers: [n.ticker],
    })),
    risks: [
      {
        label: stock.researchFocus,
        detail: stock.aiRisks,
        linkedTickers: [stock.ticker],
      },
    ],
    citedTickers: [stock.ticker, ...topNodes.map((n) => n.ticker)],
  };
}

export function formatStructuredBriefToText(
  output: StructuredResearchOutput,
): string {
  const lines: string[] = [output.summary];
  for (const d of output.drivers) {
    lines.push(`- **${d.label}:** ${d.detail}`);
  }
  for (const r of output.risks) {
    lines.push(`- **${r.label}:** ${r.detail}`);
  }
  return lines.join('\n');
}

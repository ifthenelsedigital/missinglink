// src/services/supplyChainNewsService.ts
import { Platform } from 'react-native';
import { toTradingViewSymbol } from '../components/TradingViewWidget';
import { AlertPreferences, PortfolioHolding } from '../context/PortfolioContext';
import {
  getStockByTicker,
  hasStock,
  INDIAN_STOCKS,
  IndianStock,
  SupplyChainNode,
} from '../data/indianStocks';
import { StockFundamentals } from './fundamentalsService';

export interface SupplyChainAlert {
  id: string;
  kind: 'news' | 'price_move';
  severity: 'High' | 'Medium' | 'Info';
  sentiment: 'Risk' | 'Catalyst' | 'Update';
  triggerTicker: string;
  triggerName: string;
  headline: string;
  detail: string;
  provider: string;
  publishedMs: number;
  url?: string;
  affectedHoldings: {
    ticker: string;
    role: SupplyChainNode['role'] | 'Direct';
    exposure: string;
    weight: number;
  }[];
}

interface RawNewsItem {
  id: string;
  symbol: string;
  ticker: string;
  title: string;
  provider: string;
  publishedMs: number;
  url?: string;
}

const RISK_KEYWORDS =
  /\b(halt|shutdown|fire|strike|shortage|delay|penalty|probe|raid|downgrade|loss|slump|crash|drop|plunge|cut|ban|recall|default|tariff|investigation|disruption|warning)\b/i;
const CATALYST_KEYWORDS =
  /\b(order|contract|win|approval|expansion|surge|rally|jump|record|profit|dividend|partnership|upgrade|launch|acquisition|capex|breakout|beat)\b/i;

function classifyHeadline(
  title: string,
  maxWeight: number,
  hasSupplyRole: boolean,
): { severity: 'High' | 'Medium' | 'Info'; sentiment: 'Risk' | 'Catalyst' | 'Update' } {
  const isRisk = RISK_KEYWORDS.test(title);
  const isCatalyst = CATALYST_KEYWORDS.test(title);
  const sentiment: 'Risk' | 'Catalyst' | 'Update' = isRisk
    ? 'Risk'
    : isCatalyst
    ? 'Catalyst'
    : 'Update';

  const severity: 'High' | 'Medium' | 'Info' =
    (isRisk || isCatalyst) && (hasSupplyRole || maxWeight >= 0.72)
      ? 'High'
      : hasSupplyRole || maxWeight >= 0.6
      ? 'Medium'
      : 'Info';

  return { severity, sentiment };
}

async function fetchPartnerNewsWeb(symbols: string[]): Promise<RawNewsItem[]> {
  if (symbols.length === 0) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `/api/news?symbols=${encodeURIComponent(symbols.slice(0, 10).join(','))}`,
      { signal: controller.signal },
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return [];
    const data = (await res.json()) as { items?: RawNewsItem[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    clearTimeout(timer);
    return [];
  }
}

async function fetchPartnerNewsNative(symbols: string[]): Promise<RawNewsItem[]> {
  const results = await Promise.all(
    symbols.slice(0, 6).map(async (sym) => {
      try {
        const res = await fetch(
          `https://news-mediator.tradingview.com/news-flow/v2/news?filter=lang%3Aen&filter=symbol%3A${encodeURIComponent(
            sym,
          )}&client=screener`,
        );
        if (!res.ok) return [];
        const data = (await res.json()) as {
          items?: {
            id?: string;
            title?: string;
            published?: number;
            storyPath?: string;
            provider?: { name?: string };
          }[];
        };
        const tk = sym.replace(/^(BSE|NSE):/, '');
        return (data.items ?? []).slice(0, 2).map((it) => ({
          id: String(it.id || `${sym}_${it.published || 0}`),
          symbol: sym,
          ticker: tk,
          title: String(it.title || '').trim(),
          provider: String(it.provider?.name || 'TradingView News').trim(),
          publishedMs:
            typeof it.published === 'number' ? it.published * 1000 : Date.now(),
          url: it.storyPath
            ? `https://www.tradingview.com${it.storyPath}`
            : undefined,
        }));
      } catch {
        return [];
      }
    }),
  );
  return results.flat();
}

export async function fetchSupplyChainAlerts(params: {
  holdings: PortfolioHolding[];
  directory?: IndianStock[];
  quotesByTicker: Record<string, StockFundamentals>;
  preferences: AlertPreferences;
}): Promise<SupplyChainAlert[]> {
  const { holdings, directory = INDIAN_STOCKS, quotesByTicker, preferences } = params;
  if (holdings.length === 0) return [];

  const byDir = new Map<string, IndianStock>(
    directory.map((s) => [s.ticker.trim().toUpperCase(), s]),
  );
  const resolveStock = (tk: string): IndianStock | null =>
    byDir.get(tk) ?? (hasStock(tk) ? getStockByTicker(tk) : null);

  // Build map from partner ticker -> list of exposed holdings
  const triggerMap = new Map<
    string,
    {
      name: string;
      tvSymbol: string;
      affected: SupplyChainAlert['affectedHoldings'];
      maxWeight: number;
    }
  >();

  for (const h of holdings) {
    const hTk = h.ticker.trim().toUpperCase();
    const hStock = resolveStock(hTk);
    if (!hStock) continue;

    // Direct holding entry for major intraday moves / direct headlines
    const directEntry = triggerMap.get(hTk) ?? {
      name: hStock.name,
      tvSymbol: toTradingViewSymbol(hTk, hStock.tvSymbol),
      affected: [],
      maxWeight: 1,
    };
    directEntry.affected.push({
      ticker: hTk,
      role: 'Direct',
      exposure: 'Core Holding',
      weight: 1,
    });
    triggerMap.set(hTk, directEntry);

    for (const node of hStock.supplyChain) {
      if (node.role === 'Supplier' && !preferences.suppliers) continue;
      if (node.role === 'Customer' && !preferences.customers) continue;
      if (node.role === 'Peer' && !preferences.peers) continue;

      const partnerTk = node.ticker.trim().toUpperCase();
      if (!partnerTk) continue;
      const partnerStock = resolveStock(partnerTk);
      const entry = triggerMap.get(partnerTk) ?? {
        name: node.name || partnerStock?.name || partnerTk,
        tvSymbol: toTradingViewSymbol(partnerTk, partnerStock?.tvSymbol),
        affected: [],
        maxWeight: 0,
      };
      entry.affected.push({
        ticker: hTk,
        role: node.role,
        exposure: node.exposure,
        weight: node.weight,
      });
      if (node.weight > entry.maxWeight) {
        entry.maxWeight = node.weight;
      }
      triggerMap.set(partnerTk, entry);
    }
  }

  const alerts: SupplyChainAlert[] = [];
  const now = Date.now();

  // 1) Live Partner Price Move Alerts (>= 2.0% move)
  for (const [triggerTk, info] of triggerMap.entries()) {
    const quote = quotesByTicker[triggerTk];
    if (!quote || quote.changePercent === null) continue;
    const absChg = Math.abs(quote.changePercent);
    if (absChg < 2.0) continue;

    const isPositive = quote.changePercent >= 0;
    const supplyLinks = info.affected.filter((a) => a.role !== 'Direct');
    const linksToShow = supplyLinks.length > 0 ? supplyLinks : info.affected;
    const hasSupplyRole = linksToShow.some(
      (a) => a.role === 'Supplier' || a.role === 'Customer',
    );
    const severity: 'High' | 'Medium' =
      absChg >= 4.0 || (hasSupplyRole && info.maxWeight >= 0.7)
        ? 'High'
        : 'Medium';

    const dirLabel = isPositive ? 'up' : 'down';
    const pctStr = `${isPositive ? '+' : ''}${quote.changePercent.toFixed(2)}%`;
    const linkedList = linksToShow
      .slice(0, 3)
      .map((a) => `${a.ticker} (${a.role})`)
      .join(', ');

    alerts.push({
      id: `move_${triggerTk}_${new Date(now).toISOString().slice(0, 10)}`,
      kind: 'price_move',
      severity,
      sentiment: isPositive ? 'Catalyst' : 'Risk',
      triggerTicker: triggerTk,
      triggerName: info.name,
      headline: `${triggerTk} moved ${dirLabel} ${pctStr} today`,
      detail: `Impacts your portfolio via ${linkedList}.`,
      provider: 'NSE/BSE Live Quote',
      publishedMs: quote.fetchedAtMs || now,
      affectedHoldings: linksToShow,
    });
  }

  // 2) Live Partner News Alerts (prioritize shared suppliers & customers first)
  const prioritizedPartners = Array.from(triggerMap.entries())
    .sort((a, b) => {
      const aSupply = a[1].affected.filter((x) => x.role !== 'Direct').length;
      const bSupply = b[1].affected.filter((x) => x.role !== 'Direct').length;
      return bSupply - aSupply || b[1].maxWeight - a[1].maxWeight;
    })
    .slice(0, 10);

  const symbolsToFetch = prioritizedPartners.map(([, info]) => info.tvSymbol);
  const symbolToTicker = new Map<string, string>(
    prioritizedPartners.map(([tk, info]) => [info.tvSymbol.toUpperCase(), tk]),
  );
  const rawNews =
    Platform.OS === 'web'
      ? await fetchPartnerNewsWeb(symbolsToFetch)
      : await fetchPartnerNewsNative(symbolsToFetch);

  const seenHeadline = new Set<string>();
  for (const item of rawNews) {
    const rawSym = (item.symbol || '').trim().toUpperCase();
    const tk =
      symbolToTicker.get(rawSym) ?? item.ticker.trim().toUpperCase();
    const info = triggerMap.get(tk);
    if (!info || !item.title) continue;
    const normHeadline = item.title.toLowerCase();
    if (seenHeadline.has(normHeadline)) continue;
    seenHeadline.add(normHeadline);

    const supplyLinks = info.affected.filter((a) => a.role !== 'Direct');
    const linksToShow = supplyLinks.length > 0 ? supplyLinks : info.affected;
    const hasSupplyRole = linksToShow.some(
      (a) => a.role === 'Supplier' || a.role === 'Customer',
    );
    const { severity, sentiment } = classifyHeadline(
      item.title,
      info.maxWeight,
      hasSupplyRole,
    );

    const linkedText = linksToShow
      .slice(0, 3)
      .map((a) => `${a.role} to ${a.ticker}`)
      .join(' · ');

    alerts.push({
      id: `news_${item.id}`,
      kind: 'news',
      severity,
      sentiment,
      triggerTicker: tk,
      triggerName: info.name,
      headline: item.title,
      detail: `${linkedText}`,
      provider: item.provider,
      publishedMs: item.publishedMs,
      url: item.url,
      affectedHoldings: linksToShow,
    });
  }

  const filtered =
    preferences.minImpact === 'High'
      ? alerts.filter((a) => a.severity === 'High')
      : alerts;

  const rank = (s: SupplyChainAlert['severity']) =>
    s === 'High' ? 3 : s === 'Medium' ? 2 : 1;

  return filtered
    .sort((a, b) => rank(b.severity) - rank(a.severity) || b.publishedMs - a.publishedMs)
    .slice(0, 24);
}

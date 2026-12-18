// src/services/fundamentalsService.ts
import { toTradingViewSymbol } from '../components/TradingViewWidget';

export interface StockFundamentals {
  ticker: string;
  tvSymbol: string;
  close: number | null;
  changePercent: number | null;
  changeAbs: number | null;
  marketCap: number | null;
  peRatio: number | null;
  roe: number | null;
  debtToEquity: number | null;
  revenueYoyGrowth: number | null;
  revenueTtm: number | null;
  netMargin: number | null;
  pbRatio: number | null;
  operatingMargin: number | null;
  epsTtm: number | null;
  dividendYield: number | null;
  netIncomeYoyGrowth: number | null;
  perf1M: number | null;
  perf1Y: number | null;
  fetchedAtMs: number;
}

const SCANNER_URL = 'https://scanner.tradingview.com/india/scan';
const CACHE_TTL_MS = 5 * 60 * 1000;

const COLUMNS = [
  'name',
  'close',
  'change',
  'change_abs',
  'market_cap_basic',
  'price_earnings_ttm',
  'return_on_equity',
  'debt_to_equity',
  'total_revenue_yoy_growth_ttm',
  'total_revenue_ttm',
  'net_margin_ttm',
  'price_book_fq',
  'operating_margin_ttm',
  'earnings_per_share_diluted_ttm',
  'dividends_yield_current',
  'net_income_yoy_growth_ttm',
  'Perf.1M',
  'Perf.Y',
] as const;

const memoryCache = new Map<string, StockFundamentals>();

export function formatPriceInr(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `₹${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMarketCapCr(val: number | null): string {
  if (val === null || !Number.isFinite(val) || val <= 0) return 'N/A';
  const cr = val / 1e7;
  if (cr >= 100000) return `₹${(cr / 100000).toFixed(2)}L Cr`;
  return `₹${cr.toLocaleString('en-IN', { maximumFractionDigits: 0 })} Cr`;
}

export function formatSignedPct(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${val >= 0 ? '+' : ''}${val.toFixed(2)}%`;
}

export function formatRatio(val: number | null, suffix = ''): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${val.toFixed(2)}${suffix}`;
}

function toNum(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export async function fetchFundamentalsBatch(
  items: { ticker: string; tvSymbol?: string }[],
  forceRefresh = false,
): Promise<Record<string, StockFundamentals>> {
  const now = Date.now();
  const out: Record<string, StockFundamentals> = {};
  const missing: { cleanTicker: string; tvSym: string }[] = [];
  const seenSym = new Set<string>();

  for (const item of items) {
    const cleanTicker = item.ticker.trim().toUpperCase();
    if (!cleanTicker) continue;

    if (!forceRefresh) {
      const cached = memoryCache.get(cleanTicker);
      if (cached && now - cached.fetchedAtMs < CACHE_TTL_MS) {
        out[cleanTicker] = cached;
        continue;
      }
    }

    const tvSym = toTradingViewSymbol(cleanTicker, item.tvSymbol);
    if (!seenSym.has(tvSym)) {
      seenSym.add(tvSym);
      missing.push({ cleanTicker, tvSym });
    }
  }

  if (missing.length === 0) {
    return out;
  }

  const symbolToTickers = new Map<string, string[]>();
  for (const m of missing) {
    const list = symbolToTickers.get(m.tvSym) ?? [];
    list.push(m.cleanTicker);
    symbolToTickers.set(m.tvSym, list);
  }

  // Batch in chunks of 40 symbols
  const allSymbols = Array.from(symbolToTickers.keys());
  for (let i = 0; i < allSymbols.length; i += 40) {
    const chunk = allSymbols.slice(i, i + 40);
    try {
      const res = await fetch(SCANNER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          symbols: { tickers: chunk, query: { types: [] } },
          columns: COLUMNS,
        }),
      });
      if (!res.ok) continue;

      const payload = (await res.json()) as {
        data?: { s?: string; d?: (string | number | null)[] }[];
      };

      const fetchTime = Date.now();
      for (const row of payload.data ?? []) {
        if (!row.s || !Array.isArray(row.d)) continue;
        const d = row.d;
        const mappedTickers = symbolToTickers.get(row.s) ?? [];
        const fallbackTicker =
          typeof d[0] === 'string' && d[0]
            ? d[0].trim().toUpperCase()
            : row.s.replace(/^(BSE|NSE):/, '');
        const targets = mappedTickers.length > 0 ? mappedTickers : [fallbackTicker];

        for (const tk of targets) {
          const itemData: StockFundamentals = {
            ticker: tk,
            tvSymbol: row.s,
            close: toNum(d[1]),
            changePercent: toNum(d[2]),
            changeAbs: toNum(d[3]),
            marketCap: toNum(d[4]),
            peRatio: toNum(d[5]),
            roe: toNum(d[6]),
            debtToEquity: toNum(d[7]),
            revenueYoyGrowth: toNum(d[8]),
            revenueTtm: toNum(d[9]),
            netMargin: toNum(d[10]),
            pbRatio: toNum(d[11]),
            operatingMargin: toNum(d[12]),
            epsTtm: toNum(d[13]),
            dividendYield: toNum(d[14]),
            netIncomeYoyGrowth: toNum(d[15]),
            perf1M: toNum(d[16]),
            perf1Y: toNum(d[17]),
            fetchedAtMs: fetchTime,
          };
          memoryCache.set(tk, itemData);
          out[tk] = itemData;
        }
      }
    } catch {
      // Ignore individual batch failure and preserve remaining data
    }
  }

  return out;
}

export async function fetchStockFundamentals(
  ticker: string,
  tvSymbol?: string,
  forceRefresh = false,
): Promise<StockFundamentals | null> {
  const clean = ticker.trim().toUpperCase();
  const batch = await fetchFundamentalsBatch(
    [{ ticker: clean, tvSymbol }],
    forceRefresh,
  );
  return batch[clean] ?? null;
}

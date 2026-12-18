// src/services/stockDirectoryService.ts
import { Platform } from 'react-native';
import { INDIAN_STOCKS, IndianStock } from '../data/indianStocks';

const NSE_LIVE_CSV_URL =
  'https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv';
const WEB_LOCAL_CSV_URL = '/data/nse_equities.csv';
const GITHUB_FALLBACK_CSV_URL =
  'https://raw.githubusercontent.com/ifthenelsedigital/missinglink/main/public/data/nse_equities.csv';

const TICKER_RENAMES: Record<string, string> = {
  ZOMATO: 'ETERNAL',
  LTI: 'LTIM',
  MINDTREE: 'LTIM',
};

const knownNseTickers = new Set<string>(
  INDIAN_STOCKS.map((s) => s.ticker.trim().toUpperCase()),
);

export function canonicalizeIndianTicker(raw: string): string {
  const stripped = raw
    .trim()
    .toUpperCase()
    .replace(/^(NSE|BSE)[:.\s-]+/i, '')
    .replace(/[^A-Z0-9&-]/g, '');
  if (!stripped) return '';
  return TICKER_RENAMES[stripped] ?? stripped;
}

export function isKnownNseTicker(ticker: string): boolean {
  const clean = canonicalizeIndianTicker(ticker);
  return clean.length > 0 && knownNseTickers.has(clean);
}

export function getKnownNseTickerCount(): number {
  return knownNseTickers.size;
}

function parseCsvLine(line: string): string[] {
  const cols: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

export function mapNseIndustryToSector(industry: string): string {
  const clean = industry.trim();
  const lower = clean.toLowerCase();

  if (!clean) return 'Equities';
  if (lower.includes('financial') || lower.includes('finance') || lower.includes('bank')) {
    return 'Banking & Finance';
  }
  if (
    lower.includes('information technology') ||
    lower.includes('technology') ||
    lower.includes('software')
  ) {
    return 'IT';
  }
  if (lower.includes('auto') || lower.includes('motor')) return 'Auto';
  if (
    lower.includes('oil') ||
    lower.includes('gas') ||
    lower.includes('fuel') ||
    lower.includes('energy')
  ) {
    return 'Energy';
  }
  if (lower.includes('health') || lower.includes('pharma') || lower.includes('biotech')) {
    return 'Pharma';
  }
  if (
    lower.includes('capital goods') ||
    lower.includes('construction') ||
    lower.includes('infrastructure') ||
    lower.includes('industrial') ||
    lower.includes('manufacturing')
  ) {
    return 'Infra & Capital';
  }
  if (lower.includes('telecom') || lower.includes('communications') || lower.includes('wireless')) {
    return 'Telecom';
  }
  if (lower.includes('metal') || lower.includes('mining') || lower.includes('non-energy minerals')) {
    return 'Metals';
  }
  if (lower.includes('power') || lower.includes('utilit')) return 'Power';
  if (
    lower.includes('consumer') ||
    lower.includes('fmcg') ||
    lower.includes('fast moving') ||
    lower.includes('retail') ||
    lower.includes('food') ||
    lower.includes('textile') ||
    lower.includes('media') ||
    lower.includes('realt')
  ) {
    return 'Consumer';
  }
  if (lower.includes('chemical') || lower.includes('fertil') || lower.includes('process industries')) {
    return 'Chemicals';
  }
  if (lower.includes('service') || lower.includes('transport')) return 'Services';
  return clean;
}

export function createDynamicStockRecord(
  ticker: string,
  name?: string,
  sector?: string,
  industry?: string,
  isin?: string,
  logoUrl?: string,
  tvSymbol?: string,
): IndianStock {
  const cleanTicker = ticker.trim().toUpperCase();
  const cleanName = name?.trim() || cleanTicker;
  const cleanIndustry = industry?.trim() || sector?.trim() || 'Indian Listed Equity';
  const cleanSector = sector?.trim() || mapNseIndustryToSector(cleanIndustry);

  return {
    ticker: cleanTicker,
    name: cleanName,
    exchange: 'NSE',
    sector: cleanSector,
    industry: cleanIndustry,
    price: 0,
    change: 0,
    changePercent: 0,
    marketCap: 'Live on TradingView',
    peRatio: 'Live on TradingView',
    eps: 'Live on TradingView',
    dividendYield: 'Live on TradingView',
    high52W: 0,
    low52W: 0,
    avgVolume: 'Live on TradingView',
    beta: 'N/A',
    ceo: 'NSE Listed Corporate',
    founded: 'India',
    employees: 'NSE Constituent',
    headquarters: 'India',
    isin: isin?.trim() || `NSE:${cleanTicker}`,
    about: `${cleanName} (${cleanTicker}) is an Indian equity listed on the NSE under ${cleanIndustry}. View live price history, financials, AI Q&A, and dynamic supply-chain links below.`,
    aiBrief: `${cleanName} operates in India's ${cleanIndustry} segment. Open Missing Link AI or fetch its live supply-chain map to inspect corporate dependencies.`,
    aiRisks: `Monitor quarterly margin progression, sector demand cycles, and key supplier/customer concentration across ${cleanIndustry}.`,
    researchFocus: cleanIndustry,
    logoUrl,
    tvSymbol,
    sparkline1D: [],
    sparkline1W: [],
    sparkline1M: [],
    sparkline1Y: [],
    supplyChain: [],
  };
}

export function parseNifty500Csv(csvText: string): IndianStock[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headerCols = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const nameIdx = headerCols.findIndex(
    (h) => h.includes('name of company') || h.includes('company'),
  );
  const indIdx = headerCols.findIndex((h) => h.includes('industry'));
  const symIdx = headerCols.findIndex((h) => h === 'symbol' || h.includes('symbol'));
  const isinIdx = headerCols.findIndex((h) => h.includes('isin'));
  const logoidIdx = headerCols.findIndex((h) => h.includes('logoid'));
  const tvSymIdx = headerCols.findIndex((h) => h.includes('tvsymbol'));

  if (symIdx === -1 || nameIdx === -1) return [];

  const enrichedMap = new Map<string, IndianStock>(
    INDIAN_STOCKS.map((s) => [s.ticker.trim().toUpperCase(), s]),
  );

  const parsedMap = new Map<string, IndianStock>();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const symbol = (cols[symIdx] ?? '').trim().toUpperCase();
    const companyName = (cols[nameIdx] ?? '').trim();
    const industry = indIdx >= 0 ? (cols[indIdx] ?? '').trim() : '';
    const isin = isinIdx >= 0 ? (cols[isinIdx] ?? '').trim() : '';
    const logoId = logoidIdx >= 0 ? (cols[logoidIdx] ?? '').trim() : '';
    const tvSymbol = tvSymIdx >= 0 ? (cols[tvSymIdx] ?? '').trim() : '';
    const resolvedLogoUrl = logoId
      ? `https://s3-symbol-logo.tradingview.com/${logoId}--big.svg`
      : isin.startsWith('INE')
        ? `https://company-logo.shareperks.in/logo/${isin}/icon.svg`
        : undefined;

    if (!symbol || !companyName || symbol.startsWith('DUMMY')) continue;
    knownNseTickers.add(symbol);

    const existing = enrichedMap.get(symbol);
    if (existing) {
      parsedMap.set(symbol, {
        ...existing,
        isin: isin || existing.isin,
        logoUrl: resolvedLogoUrl || existing.logoUrl,
        tvSymbol: tvSymbol || existing.tvSymbol,
      });
    } else {
      parsedMap.set(
        symbol,
        createDynamicStockRecord(
          symbol,
          companyName,
          mapNseIndustryToSector(industry),
          industry,
          isin,
          resolvedLogoUrl,
          tvSymbol || undefined,
        ),
      );
    }
  }

  // Flagship curated stocks (with pre-mapped supply chains) first, then remaining live Nifty 500 stocks sorted alphabetically
  const featured: IndianStock[] = [];
  const remaining: IndianStock[] = [];

  for (const s of INDIAN_STOCKS) {
    const merged = parsedMap.get(s.ticker.toUpperCase()) ?? s;
    featured.push(merged);
    parsedMap.delete(s.ticker.toUpperCase());
  }

  for (const s of parsedMap.values()) {
    remaining.push(s);
  }
  remaining.sort((a, b) => a.ticker.localeCompare(b.ticker));

  return [...featured, ...remaining];
}

async function fetchCsvWithTimeout(url: string, timeoutMs = 8000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers:
        Platform.OS !== 'web'
          ? { 'User-Agent': 'Mozilla/5.0', Accept: 'text/csv,*/*' }
          : { Accept: 'text/csv,*/*' },
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (!text.toLowerCase().includes('symbol')) return null;
    return text;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadDynamicNseDirectory(): Promise<{
  stocks: IndianStock[];
  sourceLabel: string;
}> {
  const candidates =
    Platform.OS === 'web'
      ? [WEB_LOCAL_CSV_URL, GITHUB_FALLBACK_CSV_URL]
      : [NSE_LIVE_CSV_URL, GITHUB_FALLBACK_CSV_URL];

  for (const url of candidates) {
    const csv = await fetchCsvWithTimeout(url);
    if (csv) {
      const stocks = parseNifty500Csv(csv);
      if (stocks.length > 50) {
        return {
          stocks,
          sourceLabel:
            url === NSE_LIVE_CSV_URL
              ? 'NSE Live Equities'
              : 'NSE All Equities',
        };
      }
    }
  }

  return {
    stocks: INDIAN_STOCKS,
    sourceLabel: 'Core NSE Leaders',
  };
}

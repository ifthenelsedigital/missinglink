// scripts/syncNseDirectory.mjs
import fs from 'node:fs';
import path from 'node:path';

const NSE_EQUITY_L_URL =
  'https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv';
const NSE_NIFTY500_URL =
  'https://nsearchives.nseindia.com/content/indices/ind_nifty500list.csv';
const TV_SCANNER_URL = 'https://scanner.tradingview.com/india/scan';
const OUT_FILE = path.join(process.cwd(), 'public', 'data', 'nse_equities.csv');

const SYMBOL_ALIASES = {
  ZOMATO: 'ETERNAL',
  TATAMOTORS: 'TMPV',
};

function parseCsvLine(line) {
  const result = [];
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
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function escapeCsvField(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function fetchTradingViewMetaMap() {
  const res = await fetch(TV_SCANNER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    },
    body: JSON.stringify({
      filter: [
        {
          left: 'exchange',
          operation: 'in_range',
          right: ['NSE', 'BSE'],
        },
      ],
      columns: ['name', 'sector', 'industry', 'logoid'],
      range: [0, 9000],
    }),
  });

  if (!res.ok) {
    throw new Error(`TradingView scanner returned HTTP ${res.status}`);
  }

  const payload = await res.json();
  const metaMap = new Map();
  const bseSymbols = new Set();
  const nseSymbols = new Set();

  for (const row of payload?.data ?? []) {
    const sym = typeof row?.d?.[0] === 'string' ? row.d[0].trim().toUpperCase() : '';
    const sector = typeof row?.d?.[1] === 'string' ? row.d[1].trim() : '';
    const industry = typeof row?.d?.[2] === 'string' ? row.d[2].trim() : '';
    const logoid = typeof row?.d?.[3] === 'string' ? row.d[3].trim() : '';
    if (!sym) continue;

    const fullSym = typeof row?.s === 'string' ? row.s.trim().toUpperCase() : '';
    const isNse = fullSym.startsWith('NSE:');
    const isBse = fullSym.startsWith('BSE:');
    if (isBse) bseSymbols.add(sym);
    if (isNse) nseSymbols.add(sym);

    const existing = metaMap.get(sym);
    if (!existing || isNse) {
      metaMap.set(sym, {
        sector: sector || existing?.sector || '',
        industry: industry || existing?.industry || '',
        logoid: logoid || existing?.logoid || '',
      });
    }
  }

  return { metaMap, bseSymbols, nseSymbols };
}

async function fetchNifty500IndustryMap() {
  try {
    const res = await fetch(NSE_NIFTY500_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        Accept: 'text/csv,text/plain,*/*',
      },
    });
    if (!res.ok) return new Map();
    const csv = await res.text();
    const lines = csv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return new Map();

    const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const symIdx = header.findIndex((h) => h.includes('symbol'));
    const indIdx = header.findIndex((h) => h.includes('industry'));
    if (symIdx === -1 || indIdx === -1) return new Map();

    const map = new Map();
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const sym = (cols[symIdx] ?? '').trim().toUpperCase();
      const ind = (cols[indIdx] ?? '').trim();
      if (sym && ind) map.set(sym, ind);
    }
    return map;
  } catch {
    return new Map();
  }
}

function getTvMeta(symbol, tvMetaMap) {
  const clean = symbol.trim().toUpperCase();
  const candidates = [
    SYMBOL_ALIASES[clean],
    clean,
    clean.replace(/[&-]/g, '_'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    const hit = tvMetaMap.get(candidate);
    if (hit) return hit;
  }
  return null;
}

function resolveLogoId(symbol, tvMetaMap) {
  const clean = symbol.trim().toUpperCase();
  const candidates = [
    SYMBOL_ALIASES[clean],
    clean,
    clean.replace(/[&-]/g, '_'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    const hit = tvMetaMap.get(candidate);
    if (hit?.logoid) return hit.logoid;
  }
  return '';
}

function resolveTvSymbol(symbol, bseSymbols, nseSymbols) {
  const clean = symbol.trim().toUpperCase();
  const candidates = [
    SYMBOL_ALIASES[clean],
    clean,
    clean.replace(/[&-]/g, '_'),
  ].filter(Boolean);

  for (const c of candidates) {
    if (bseSymbols.has(c)) return `BSE:${c}`;
  }
  for (const c of candidates) {
    if (nseSymbols.has(c)) return `NSE:${c}`;
  }
  return `NSE:${clean.replace(/[&-]/g, '_')}`;
}

async function main() {
  const [equityRes, niftyIndustryMap, tvData] = await Promise.all([
    fetch(NSE_EQUITY_L_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        Accept: 'text/csv,text/plain,*/*',
      },
    }),
    fetchNifty500IndustryMap(),
    fetchTradingViewMetaMap(),
  ]);

  if (!equityRes.ok) {
    throw new Error(`NSE EQUITY_L archive returned HTTP ${equityRes.status}`);
  }

  const { metaMap: tvMetaMap, bseSymbols, nseSymbols } = tvData;

  const csv = await equityRes.text();
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 100 || !lines[0].toLowerCase().includes('symbol')) {
    throw new Error('Unexpected CSV payload from NSE EQUITY_L endpoint.');
  }

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const symIdx = header.findIndex((h) => h === 'symbol' || h.includes('symbol'));
  const nameIdx = header.findIndex(
    (h) => h.includes('name of company') || h.includes('company'),
  );
  const seriesIdx = header.findIndex((h) => h.includes('series'));
  const isinIdx = header.findIndex((h) => h.includes('isin'));

  if (symIdx === -1 || nameIdx === -1) {
    throw new Error('Missing expected columns in NSE EQUITY_L header.');
  }

  const outLines = ['Company Name,Industry,Symbol,Series,ISIN Code,LogoId,TvSymbol'];
  let matchedLogoCount = 0;
  let bseCount = 0;
  let nseOnlyCount = 0;
  let equityCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const symbol = (cols[symIdx] ?? '').trim().toUpperCase();
    const companyName = (cols[nameIdx] ?? '').trim();
    const series = seriesIdx >= 0 ? (cols[seriesIdx] ?? '').trim() : 'EQ';
    const isin = isinIdx >= 0 ? (cols[isinIdx] ?? '').trim() : '';

    if (!symbol || !companyName || symbol.startsWith('DUMMY')) continue;

    const tvMeta = getTvMeta(symbol, tvMetaMap);
    const industry =
      niftyIndustryMap.get(symbol) ||
      tvMeta?.industry ||
      tvMeta?.sector ||
      'NSE Listed Equity';
    const logoId = resolveLogoId(symbol, tvMetaMap);
    const tvSymbol = resolveTvSymbol(symbol, bseSymbols, nseSymbols);

    if (logoId) matchedLogoCount++;
    if (tvSymbol.startsWith('BSE:')) bseCount++;
    else nseOnlyCount++;
    equityCount++;

    outLines.push(
      [companyName, industry, symbol, series, isin, logoId, tvSymbol]
        .map(escapeCsvField)
        .join(','),
    );
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${outLines.join('\n')}\n`, 'utf8');
  console.log(
    `Synced ${equityCount} NSE equities (${matchedLogoCount} logos, ${bseCount} BSE:, ${nseOnlyCount} NSE:) to ${OUT_FILE}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

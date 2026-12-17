// scripts/syncNseDirectory.mjs
import fs from 'node:fs';
import path from 'node:path';

const NSE_NIFTY500_URL =
  'https://nsearchives.nseindia.com/content/indices/ind_nifty500list.csv';
const TV_SCANNER_URL = 'https://scanner.tradingview.com/india/scan';
const OUT_FILE = path.join(process.cwd(), 'public', 'data', 'nifty500.csv');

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

async function fetchTradingViewLogoMap() {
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
      columns: ['name', 'logoid'],
      range: [0, 9000],
    }),
  });

  if (!res.ok) {
    throw new Error(`TradingView scanner returned HTTP ${res.status}`);
  }

  const payload = await res.json();
  const logoMap = new Map();

  for (const row of payload?.data ?? []) {
    const sym = typeof row?.d?.[0] === 'string' ? row.d[0].trim().toUpperCase() : '';
    const logoid = typeof row?.d?.[1] === 'string' ? row.d[1].trim() : '';
    if (!sym || !logoid) continue;
    // Prefer NSE over BSE when duplicate symbol entries exist.
    const isNse = typeof row?.s === 'string' && row.s.startsWith('NSE:');
    if (isNse || !logoMap.has(sym)) {
      logoMap.set(sym, logoid);
    }
  }

  return logoMap;
}

function resolveLogoId(symbol, logoMap) {
  const clean = symbol.trim().toUpperCase();
  const candidates = [
    clean,
    clean.replace(/-/g, '_'),
    clean.replace(/&/g, '_'),
    SYMBOL_ALIASES[clean],
  ].filter(Boolean);

  for (const candidate of candidates) {
    const hit = logoMap.get(candidate);
    if (hit) return hit;
  }
  return '';
}

async function main() {
  const [nseRes, logoMap] = await Promise.all([
    fetch(NSE_NIFTY500_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        Accept: 'text/csv,text/plain,*/*',
      },
    }),
    fetchTradingViewLogoMap(),
  ]);

  if (!nseRes.ok) {
    throw new Error(`NSE archive returned HTTP ${nseRes.status}`);
  }

  const csv = await nseRes.text();
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (
    lines.length < 100 ||
    !lines[0].toLowerCase().includes('company name') ||
    !lines[0].toLowerCase().includes('symbol')
  ) {
    throw new Error('Unexpected CSV payload from NSE Nifty 500 endpoint.');
  }

  const header = parseCsvLine(lines[0]);
  const symIdx = header.findIndex((h) => h.toLowerCase().includes('symbol'));
  const hasLogoCol = header.some((h) => h.toLowerCase() === 'logoid');
  const outHeader = hasLogoCol ? header : [...header, 'LogoId'];

  const outLines = [outHeader.map(escapeCsvField).join(',')];
  let matchedCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const symbol = (cols[symIdx] ?? '').trim().toUpperCase();
    const logoId = symbol ? resolveLogoId(symbol, logoMap) : '';
    if (logoId) matchedCount++;

    const row = hasLogoCol
      ? cols.slice(0, outHeader.length)
      : [...cols, logoId];
    outLines.push(row.map(escapeCsvField).join(','));
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${outLines.join('\n')}\n`, 'utf8');
  console.log(
    `Synced ${lines.length - 1} NSE Nifty 500 equities (${matchedCount} with TradingView LogoId) to ${OUT_FILE}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

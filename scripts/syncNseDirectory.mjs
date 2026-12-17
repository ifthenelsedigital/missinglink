// scripts/syncNseDirectory.mjs
import fs from 'node:fs';
import path from 'node:path';

const NSE_NIFTY500_URL =
  'https://nsearchives.nseindia.com/content/indices/ind_nifty500list.csv';
const OUT_FILE = path.join(process.cwd(), 'public', 'data', 'nifty500.csv');

async function main() {
  const res = await fetch(NSE_NIFTY500_URL, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      Accept: 'text/csv,text/plain,*/*',
    },
  });

  if (!res.ok) {
    throw new Error(`NSE archive returned HTTP ${res.status}`);
  }

  const csv = await res.text();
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

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${lines.join('\n')}\n`, 'utf8');
  console.log(`Synced ${lines.length - 1} NSE Nifty 500 equities to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

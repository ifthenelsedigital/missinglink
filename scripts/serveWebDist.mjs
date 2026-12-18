// scripts/serveWebDist.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const NEWS_CACHE_TTL_MS = 5 * 60 * 1000;
const newsCache = new Map();

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

async function fetchSymbolNews(symbol) {
  const cleanSym = String(symbol || '').trim().toUpperCase();
  if (!cleanSym) return [];

  const cached = newsCache.get(cleanSym);
  if (cached && Date.now() - cached.fetchedAtMs < NEWS_CACHE_TTL_MS) {
    return cached.items;
  }

  const ticker = cleanSym.replace(/^(BSE|NSE):/, '');
  let items = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const tvUrl = `https://news-mediator.tradingview.com/news-flow/v2/news?filter=lang%3Aen&filter=symbol%3A${encodeURIComponent(
      cleanSym,
    )}&client=screener`;
    const tvRes = await fetch(tvUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);
    if (tvRes.ok) {
      const data = await tvRes.json();
      const rawItems = Array.isArray(data?.items) ? data.items : [];
      items = rawItems.slice(0, 3).map((it) => ({
        id: String(it.id || `${cleanSym}_${it.published || Date.now()}`),
        symbol: cleanSym,
        ticker,
        title: String(it.title || '').trim(),
        provider: String(it.provider?.name || 'Market Wire').trim(),
        publishedMs:
          typeof it.published === 'number' ? it.published * 1000 : Date.now(),
        url: it.storyPath
          ? `https://www.tradingview.com${it.storyPath}`
          : it.link || `https://www.tradingview.com/symbols/${cleanSym.replace(':', '-')}/news/`,
      }));
    }
  } catch {
    // Fallback to Google News RSS below
  }

  if (items.length === 0) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
        `${ticker} NSE India stock`,
      )}&hl=en-IN&gl=IN&ceid=IN:en`;
      const rssRes = await fetch(rssUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      clearTimeout(timer);
      if (rssRes.ok) {
        const xml = await rssRes.text();
        const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];
        items = itemMatches.slice(0, 3).map((block, idx) => {
          const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
          const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
          const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
          const srcMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);
          const pubMs = pubMatch ? Date.parse(pubMatch[1]) : Date.now();
          return {
            id: `gn_${cleanSym}_${idx}_${Number.isFinite(pubMs) ? pubMs : 0}`,
            symbol: cleanSym,
            ticker,
            title: decodeXmlEntities(titleMatch?.[1] || `${ticker} Market Update`),
            provider: decodeXmlEntities(srcMatch?.[1] || 'Google News'),
            publishedMs: Number.isFinite(pubMs) ? pubMs : Date.now(),
            url: decodeXmlEntities(linkMatch?.[1] || ''),
          };
        });
      }
    } catch {
      // Return empty array on network error
    }
  }

  const valid = items.filter((it) => it.title.length > 0);
  newsCache.set(cleanSym, { items: valid, fetchedAtMs: Date.now() });
  return valid;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function getCacheControl(relPath) {
  if (relPath.startsWith('_expo/static/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (relPath.startsWith('data/')) {
    return 'public, max-age=3600';
  }
  if (relPath.endsWith('.html')) {
    return 'no-cache';
  }
  return 'public, max-age=3600';
}

function sendFile(res, filePath, relPath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = getCacheControl(relPath);

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const rawUrl = req.url || '/';
  const [rawPath, rawQuery = ''] = rawUrl.split('?');
  const pathname = decodeURIComponent(rawPath);

  if (req.method === 'GET' && pathname === '/api/news') {
    try {
      const searchParams = new URLSearchParams(rawQuery);
      const rawSymbols = searchParams.get('symbols') || '';
      const symbols = rawSymbols
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s) => /^(BSE|NSE):[A-Z0-9&-]{1,20}$/.test(s))
        .slice(0, 12);

      const batches = await Promise.all(symbols.map(fetchSymbolNews));
      const items = batches
        .flat()
        .sort((a, b) => b.publishedMs - a.publishedMs)
        .slice(0, 30);

      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      });
      res.end(JSON.stringify({ items }));
    } catch {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ items: [] }));
    }
    return;
  }

  const safeRel = path
    .normalize(pathname)
    .replace(/^(\.\.(\/|\\|$))+/, '')
    .replace(/^[/\\]+/, '');

  let candidate = path.resolve(DIST_DIR, safeRel);
  if (!candidate.startsWith(DIST_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(candidate, (err, stats) => {
    if (!err && stats.isFile()) {
      sendFile(res, candidate, safeRel.replace(/\\/g, '/'));
      return;
    }

    if (!err && stats.isDirectory()) {
      const dirIndex = path.join(candidate, 'index.html');
      if (fs.existsSync(dirIndex)) {
        sendFile(res, dirIndex, `${safeRel.replace(/\\/g, '/')}/index.html`);
        return;
      }
    }

    const htmlCandidate = `${candidate}.html`;
    if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
      sendFile(res, htmlCandidate, `${safeRel.replace(/\\/g, '/')}.html`);
      return;
    }

    // SPA fallback for Expo Router dynamic web routes (/stock/*, /chart/*, etc.)
    const fallbackIndex = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(fallbackIndex)) {
      sendFile(res, fallbackIndex, 'index.html');
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Missing Link web app listening on http://${HOST}:${PORT}`);
});

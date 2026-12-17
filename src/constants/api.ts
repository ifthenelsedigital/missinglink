// src/constants/api.ts

export const ApiConstants = {
  // NSE & BSE Public Market Endpoints (Indian equities, indices, filings)
  nseBaseUrl: 'https://www.nseindia.com/api',
  bseBaseUrl: 'https://api.bseindia.com/BseIndiaAPI/api',

  // Yahoo Finance India (.NS for NSE / .BO for BSE)
  yahooIndiaBaseUrl: 'https://query1.finance.yahoo.com/v8/finance/chart',

  // Upstox Open API (free developer market quotes & candles)
  upstoxBaseUrl: 'https://api.upstox.com/v2',
  upstoxApiKey: 'YOUR_UPSTOX_API_KEY',

  // DhanHQ Data API (free tier Indian equities & order routing)
  dhanBaseUrl: 'https://api.dhan.co/v2',
  dhanAccessToken: 'YOUR_DHAN_ACCESS_TOKEN',

  // NewsData.io India Business News (200 req/day free)
  newsDataBaseUrl: 'https://newsdata.io/api/1',
  newsDataApiKey: 'YOUR_NEWSDATA_API_KEY',

  // RBI DBIE (Reserve Bank of India macro & policy data)
  rbiDbieBaseUrl: 'https://data.rbi.org.in',

  // Gemini AI (Google AI Studio free tier)
  geminiApiKey: 'YOUR_GEMINI_API_KEY',
  geminiFlashModel: 'gemini-2.0-flash',
  geminiProModel: 'gemini-2.5-pro',

  // Cache TTLs (ms)
  priceTtlMs: 15 * 60 * 1000,
  profileTtlMs: 24 * 60 * 60 * 1000,
  newsTtlMs: 30 * 60 * 1000,
  historicalTtlMs: 60 * 60 * 1000,
} as const;

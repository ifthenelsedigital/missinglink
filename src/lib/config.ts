// src/lib/config.ts
const rawAppUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://missinglinkapp--missinglink-976f0.asia-southeast1.hosted.app';
const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://missinglinkwebsite--missinglink-976f0.asia-southeast1.hosted.app';

export const APP_URL = rawAppUrl.replace(/\/+$/, '');
export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');

export function appUrl(path = ''): string {
  if (!path) return APP_URL;
  return `${APP_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export const LOGIN_URL = appUrl('/auth');
export const GET_STARTED_URL = appUrl('/auth');
export const STOCK_URL = (ticker: string) =>
  appUrl(`/stock/${encodeURIComponent(ticker.trim().toUpperCase())}`);
export const SPLC_URL = (ticker: string) =>
  appUrl(`/links?ticker=${encodeURIComponent(ticker.trim().toUpperCase())}`);

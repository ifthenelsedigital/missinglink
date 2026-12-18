// src/lib/config.ts
const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.missinglink.in';
const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://missinglink.in';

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

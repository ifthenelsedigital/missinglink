# Missing Link

Indian stock research & supply-chain intelligence platform built with **React Native (Expo + TypeScript + Expo Router)**.

## Features (Phase 1)
- **Indian Markets Dashboard (`Stocks`)**: NSE & BSE indices (`NIFTY 50`, `SENSEX`, `BANK NIFTY`, `NIFTY IT`, `INDIA VIX`), live IST market session status, sector & top mover filters, and 16 flagship NSE equities priced in `₹` (INR).
- **Supply Chain Explorer (`Links`)**: Interactive node graph mapping upstream **Suppliers → Target Company → Customers & Peers** with animated directional flows, zoom controls, dependency details, and one-tap graph re-centering.
- **Watchlist & Search**: Save NSE stocks, sort by gainers or price, and search instantly by ticker, company name, sector, or ISIN.
- **Stock Detail & Candlestick Chart**: 52-week range slider, AI Insights brief, fundamentals, corporate profile, interactive `Candlestick` / `Line` / `Area` SVG charts with volume bars, crosshair scrubbing, and `SMA 20` / `SMA 50` / `EMA 20` overlays.
- **Switchable Luxury Teal Theme**: Instant Dark & Light theme toggle across every screen.

## Quick Start

```bash
npm install
npx expo start --web        # Launch in Chrome
npx expo start              # Launch DevTools / Expo Go on iOS & Android
```

## Typecheck & Web Build

```bash
npx tsc --noEmit
npx expo export --platform web
```

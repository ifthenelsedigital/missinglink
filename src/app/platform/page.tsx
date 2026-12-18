// src/app/platform/page.tsx
import type { Metadata } from 'next';
import React from 'react';
import {
  ArrowUpRight,
  BookmarkCheck,
  CandlestickChart,
  Compass,
  GitFork,
  Layers,
} from 'lucide-react';
import { InteractivePathFinder } from '@/components/InteractivePathFinder';
import { appUrl, GET_STARTED_URL, LOGIN_URL, SPLC_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Platform',
  description:
    'Explore Missing Link modules: interactive SPLC networks, multi-hop Path Finder, candlestick charts, and synced watchlists.',
};

const MODULES = [
  {
    icon: GitFork,
    title: 'SPLC Network Explorer',
    tag: 'Core Differentiator',
    description:
      'Visualize top 10 upstream suppliers, downstream customers, and direct peers. Tap any partner node to inspect its full stock profile and chart side-by-side.',
    href: SPLC_URL('RELIANCE'),
  },
  {
    icon: Layers,
    title: 'Shock Ripple Simulator',
    tag: 'Scenario Engine',
    description:
      'Propagate Tier-1 and Tier-2 disruption or demand-boom shocks through connection weights to identify second-order corporate exposure.',
    href: appUrl('/links?ticker=TATAMOTORS&mode=ripple'),
  },
  {
    icon: CandlestickChart,
    title: 'TradingView Charts & Financials',
    tag: 'Market Data',
    description:
      'Interactive area overviews, full candlestick technicals, financial ratios, and India benchmark tracking for SENSEX, NIFTY 50, and NIFTY BANK.',
    href: appUrl('/chart/HDFCBANK'),
  },
  {
    icon: BookmarkCheck,
    title: 'Cloud-Synced Watchlists',
    tag: 'Cross-Device',
    description:
      'Save Indian equities to your Firebase-backed watchlist for instant one-tap jumps to candlestick charts or supply-chain graphs.',
    href: appUrl('/watchlist'),
  },
];

export default function PlatformPage() {
  return (
    <div className="bg-[#F7FBFA] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0DD] bg-white px-3 py-1 text-xs font-bold text-[#0B7A75]">
            <Compass className="h-3.5 w-3.5" />
            Platform Modules
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[#081C1B]">
            Built like a modern Indian equity terminal
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#526765]">
            Every module connects back to corporate supply-chain structure, giving retail and institutional researchers clarity beyond isolated price tickers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={GET_STARTED_URL}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B7A75] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#096460]"
            >
              Get Started
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href={LOGIN_URL}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0DD] bg-white px-5 py-2.5 text-sm font-bold text-[#081C1B] hover:border-[#0B7A75]"
            >
              Log In
            </a>
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="flex flex-col justify-between rounded-3xl border border-[#DCE9E7] bg-white p-7 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#CBE0DD] bg-[#F4FAF9] text-[#0B7A75]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-[#E6F4F3] px-3 py-1 text-xs font-bold text-[#0B7A75]">
                      {mod.tag}
                    </span>
                  </div>
                  <h2 className="mt-5 font-display text-xl font-bold text-[#081C1B]">
                    {mod.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#526765]">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-6">
                  <a
                    href={mod.href}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B7A75] hover:underline"
                  >
                    Open in Web Terminal
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-14">
          <InteractivePathFinder />
        </div>
      </div>
    </div>
  );
}

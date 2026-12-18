// src/app/coverage/page.tsx
import type { Metadata } from 'next';
import React from 'react';
import { ArrowUpRight, Globe2 } from 'lucide-react';
import { SectorCoverageBrowser } from '@/components/SectorCoverageBrowser';
import { appUrl, GET_STARTED_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Coverage',
  description:
    'Browse 2,650+ Indian listed equities, major indices (SENSEX, NIFTY 50, NIFTY BANK), and sector supply networks.',
};

export default function CoveragePage() {
  return (
    <div className="bg-[#F7FBFA] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0DD] bg-white px-3 py-1 text-xs font-bold text-[#0B7A75]">
              <Globe2 className="h-3.5 w-3.5" />
              Market Coverage
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[#081C1B]">
              2,650+ Indian Equities Across Every Sector
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#526765]">
              Synced from official Indian equity archives across large-caps, mid-caps, small-caps, and newly listed IPOs, alongside SENSEX, NIFTY 50, and NIFTY BANK benchmark tracking.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={appUrl('/search')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B7A75] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#096460]"
            >
              Search All Stocks
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href={GET_STARTED_URL}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0DD] bg-white px-5 py-2.5 text-sm font-bold text-[#081C1B] hover:border-[#0B7A75]"
            >
              Get Started
            </a>
          </div>
        </div>

        <div className="mt-10">
          <SectorCoverageBrowser />
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Link2 } from 'lucide-react';
import { COMPANY_NETWORKS, findShortestSupplyPath } from '@/data/networkData';
import { SPLC_URL, STOCK_URL } from '@/lib/config';

const ALL_TICKERS = Array.from(
  new Set([
    ...COMPANY_NETWORKS.map((c) => c.ticker),
    ...COMPANY_NETWORKS.flatMap((c) => c.links.map((l) => l.ticker)),
  ]),
).sort();

const PRESETS = [
  { label: 'TATAMOTORS → ETERNAL', from: 'TATAMOTORS', to: 'ETERNAL' },
  { label: 'RELIANCE → BHARTIARTL', from: 'RELIANCE', to: 'BHARTIARTL' },
  { label: 'HAL → INFY', from: 'HAL', to: 'INFY' },
];

export function InteractivePathFinder() {
  const [fromTicker, setFromTicker] = useState('RELIANCE');
  const [toTicker, setToTicker] = useState('BHARTIARTL');

  const path = useMemo(
    () => findShortestSupplyPath(fromTicker, toTicker),
    [fromTicker, toTicker],
  );

  const chainTickers = useMemo(() => {
    if (path.length === 0) return [];
    return [path[0].fromTicker, ...path.map((h) => h.toTicker)];
  }, [path]);

  return (
    <div className="rounded-3xl border border-[#DCE9E7] bg-white p-6 shadow-lg shadow-[#0B7A75]/5 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F3] px-3 py-1 text-xs font-bold text-[#0B7A75]">
            <Link2 className="h-3.5 w-3.5" />
            Multi-Hop Missing Link Finder
          </span>
          <h3 className="mt-2 font-display text-2xl font-bold text-[#081C1B]">
            Trace Hidden Corporate Connections
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setFromTicker(p.from);
                setToTicker(p.to);
              }}
              className="rounded-full border border-[#D4E3E1] bg-[#F7FBFA] px-3 py-1.5 text-xs font-semibold text-[#0B7A75] transition hover:border-[#0B7A75] cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-bold text-[#526765] uppercase">
            Source Stock Node
          </span>
          <select
            value={fromTicker}
            onChange={(e) => setFromTicker(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#D4E3E1] bg-[#F9FCFB] px-3.5 py-2.5 text-sm font-semibold text-[#081C1B] outline-none focus:border-[#0B7A75]"
          >
            {ALL_TICKERS.map((tk) => (
              <option key={`from-${tk}`} value={tk}>
                {tk}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-[#526765] uppercase">
            Target Stock Node
          </span>
          <select
            value={toTicker}
            onChange={(e) => setToTicker(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#D4E3E1] bg-[#F9FCFB] px-3.5 py-2.5 text-sm font-semibold text-[#081C1B] outline-none focus:border-[#0B7A75]"
          >
            {ALL_TICKERS.map((tk) => (
              <option key={`to-${tk}`} value={tk}>
                {tk}
              </option>
            ))}
          </select>
        </label>
      </div>

      {path.length > 0 ? (
        <div className="mt-6 space-y-5">
          {/* Visual Node Chain */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5EFED] bg-[#FAFDFC] bg-node-dots p-4">
            {chainTickers.map((tk, idx) => (
              <React.Fragment key={`${tk}-${idx}`}>
                <a
                  href={STOCK_URL(tk)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#0B7A75]/35 bg-white px-3.5 py-2 text-sm font-bold text-[#081C1B] shadow-xs transition hover:border-[#0B7A75]"
                >
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0B7A75] bg-white" />
                  {tk}
                </a>
                {idx < chainTickers.length - 1 && (
                  <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B7A75]">
                    <ArrowRight className="h-4 w-4" />
                    <span className="rounded-md bg-[#E6F4F3] px-2 py-0.5 text-[11px]">
                      {path[idx].role}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Hop Explanations */}
          <div className="grid gap-3 sm:grid-cols-2">
            {path.map((hop, idx) => (
              <div
                key={`${hop.fromTicker}-${hop.toTicker}-${idx}`}
                className="rounded-2xl border border-[#DCE9E7] bg-[#F7FBFA] p-4"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#0B7A75]">
                  <span>
                    Hop {idx + 1}: {hop.fromTicker} → {hop.toTicker}
                  </span>
                  <span>{hop.exposure}</span>
                </div>
                <p className="mt-1.5 text-sm text-[#39504E]">{hop.detail}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <a
              href={SPLC_URL(fromTicker)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B7A75] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#096460]"
            >
              Open Path Finder in App
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-[#DCE9E7] bg-[#F7FBFA] p-5 text-sm text-[#526765]">
          {fromTicker === toTicker
            ? 'Choose two different Indian stocks to compute the corporate path between them.'
            : 'No direct or multi-hop link within 4 hops in this preview sample. Open the full app terminal to run live web SPLC discovery across 2,650+ equities.'}
        </div>
      )}
    </div>
  );
}

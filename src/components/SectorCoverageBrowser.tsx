'use client';

import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SECTOR_COVERAGE } from '@/data/networkData';
import { STOCK_URL } from '@/lib/config';

export function SectorCoverageBrowser() {
  const [selectedSector, setSelectedSector] = useState<string>('All');

  const visible =
    selectedSector === 'All'
      ? SECTOR_COVERAGE
      : SECTOR_COVERAGE.filter((s) => s.sector === selectedSector);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...SECTOR_COVERAGE.map((s) => s.sector)].map((sector) => {
          const active = selectedSector === sector;
          return (
            <button
              key={sector}
              type="button"
              onClick={() => setSelectedSector(sector)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'border-[#0B7A75] bg-[#0B7A75] text-white'
                  : 'border-[#DCE9E7] bg-white text-[#39504E] hover:border-[#0B7A75]/50'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full border ${
                  active ? 'border-white bg-[#129A91]' : 'border-[#0B7A75] bg-white'
                }`}
              />
              {sector}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((item) => (
          <div
            key={item.sector}
            className="flex flex-col justify-between rounded-2xl border border-[#DCE9E7] bg-white p-5 shadow-xs transition hover:border-[#0B7A75]/45"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#081C1B]">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0B7A75] bg-white" />
                  {item.sector}
                </span>
                <span className="rounded-full bg-[#E6F4F3] px-2.5 py-0.5 text-[11px] font-bold text-[#0B7A75]">
                  {item.count}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#526765]">
                {item.description}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#EBF3F2] pt-3">
              {item.leaders.map((tk) => (
                <a
                  key={tk}
                  href={STOCK_URL(tk)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE9E7] bg-[#F7FBFA] px-2 py-1 text-[11px] font-bold text-[#0B7A75] transition hover:border-[#0B7A75]"
                >
                  {tk}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

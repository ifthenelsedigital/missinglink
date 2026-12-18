'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'How is Missing Link different from traditional stock screeners?',
    a: 'Traditional platforms display isolated company ratios. Missing Link maps upstream suppliers, downstream customers, and direct competitors as an interactive corporate dependency network, letting you trace second-order impact across sectors.',
  },
  {
    q: 'How are Supply Chain (SPLC) maps built and kept fresh?',
    a: 'Curated flagship networks cover major Indian leaders, and any listed equity dynamically fetches web-grounded supplier, customer, and peer ties cached in Cloud Firestore so insights stay current without redundant calls.',
  },
  {
    q: 'Why does the terminal run on a dedicated subdomain?',
    a: 'Keeping missinglink.in on its own Next.js backend gives fast SEO-indexed discovery for visitors, while the app subdomain runs the full interactive Expo Web terminal and Firebase Authentication session cleanly isolated.',
  },
  {
    q: 'Does Missing Link give stock buy or sell recommendations?',
    a: 'No. Missing Link is strictly an educational and informational research platform. Prompts and output validators explicitly block Buy/Sell/Hold ratings and price targets.',
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-2xl border border-[#DCE9E7] bg-white"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-bold text-[#081C1B]">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full border-2 ${
                    open
                      ? 'border-[#0B7A75] bg-[#129A91]'
                      : 'border-[#0B7A75] bg-white'
                  }`}
                />
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#526765] transition-transform ${
                  open ? 'rotate-180' : ''
                }`}
              />
            </button>
            {open && (
              <div className="border-t border-[#EBF3F2] bg-[#F7FBFA] px-5 py-4 text-sm leading-relaxed text-[#39504E]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { AI_RESEARCH_SAMPLES } from '@/data/networkData';
import { STOCK_URL } from '@/lib/config';

export function InteractiveAiDemo() {
  const [selectedId, setSelectedId] = useState(AI_RESEARCH_SAMPLES[0].id);

  const sample =
    AI_RESEARCH_SAMPLES.find((item) => item.id === selectedId) ??
    AI_RESEARCH_SAMPLES[0];

  return (
    <div className="rounded-3xl border border-[#DCE9E7] bg-white p-6 shadow-lg shadow-[#0B7A75]/5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5EFED] pb-5">
        <div className="flex flex-wrap gap-2">
          {AI_RESEARCH_SAMPLES.map((item) => {
            const active = item.id === sample.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-[#0B7A75] bg-[#0B7A75] text-white'
                    : 'border-[#DCE9E7] bg-[#F7FBFA] text-[#28403E] hover:border-[#0B7A75]/50'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full border ${
                    active ? 'border-white bg-[#129A91]' : 'border-[#0B7A75] bg-white'
                  }`}
                />
                {item.ticker} · {item.name}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/45 bg-[#FEF8E8] px-3 py-1 text-xs font-bold text-[#9A7410]">
          <ShieldCheck className="h-3.5 w-3.5" />
          SEBI-Safe Guardrails Active
        </span>
      </div>

      <div className="mt-6 rounded-2xl border border-[#DCE9E7] bg-[#F7FBFA] p-4">
        <p className="text-xs font-bold tracking-wider text-[#0B7A75] uppercase">
          User Prompt
        </p>
        <p className="mt-1 text-base font-semibold text-[#081C1B]">
          {sample.question}
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="rounded-2xl border border-[#DCE9E7] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B7A75] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Structured Executive Summary
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#28403E]">
              {sample.summary}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#DCE9E7] bg-white p-5">
              <h4 className="text-xs font-bold tracking-wider text-[#0B7A75] uppercase">
                Key Supply-Chain Drivers
              </h4>
              <div className="mt-3 space-y-3">
                {sample.drivers.map((d) => (
                  <div key={d.label}>
                    <p className="text-sm font-bold text-[#081C1B]">{d.label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#526765]">
                      {d.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#DCE9E7] bg-white p-5">
              <h4 className="text-xs font-bold tracking-wider text-[#B48216] uppercase">
                Operational Monitorables
              </h4>
              <div className="mt-3 space-y-3">
                {sample.risks.map((r) => (
                  <div key={r.label}>
                    <p className="text-sm font-bold text-[#081C1B]">{r.label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#526765]">
                      {r.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Validator Sidebar */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE9E7] bg-[#F7FBFA] p-5 lg:col-span-4">
          <div>
            <h4 className="text-xs font-bold tracking-wider text-[#081C1B] uppercase">
              Validation Checks Passed
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs text-[#334A48]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B7A75]" />
                Zero prohibited Buy / Sell / Hold ratings or target prices
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B7A75]" />
                Strict JSON schema verified prior to render
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B7A75]" />
                All cited symbols constrained to verified SPLC graph nodes
              </li>
            </ul>

            <h4 className="mt-5 text-xs font-bold tracking-wider text-[#081C1B] uppercase">
              Cited Graph Nodes
            </h4>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {sample.citedTickers.map((tk) => (
                <a
                  key={tk}
                  href={STOCK_URL(tk)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D4E3E1] bg-white px-2.5 py-1 text-xs font-bold text-[#0B7A75] hover:border-[#0B7A75]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#129A91]" />
                  {tk}
                </a>
              ))}
            </div>
          </div>

          <a
            href={STOCK_URL(sample.ticker)}
            className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B7A75] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#096460]"
          >
            Ask Missing Link AI Live
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

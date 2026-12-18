// src/app/ai-research/page.tsx
import type { Metadata } from 'next';
import React from 'react';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { InteractiveAiDemo } from '@/components/InteractiveAiDemo';
import { GET_STARTED_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'AI Research',
  description:
    'Missing Link AI combines live web search grounding, Cloud Firestore caching, and strict SEBI-safe output validation.',
};

const PIPELINE_NODES = [
  {
    title: '1. Context Assembly',
    detail: 'Attaches focal company metadata and verified SPLC supplier/customer/peer tickers.',
  },
  {
    title: '2. 72h Firestore Cache',
    detail: 'Checks shared Cloud Firestore cache before calling Gemini, cutting latency and API cost.',
  },
  {
    title: '3. Gemini Structured JSON',
    detail: 'Generates concise summaries, supply drivers, and operational risk monitorables.',
  },
  {
    title: '4. SEBI-Safe Validator',
    detail: 'Strips/blocks unverified ticker claims and Buy/Sell/Hold target-price language.',
  },
];

export default function AiResearchPage() {
  return (
    <div className="bg-[#F7FBFA] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0DD] bg-white px-3 py-1 text-xs font-bold text-[#0B7A75]">
            <Sparkles className="h-3.5 w-3.5" />
            Missing Link AI Pipeline
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[#081C1B]">
            Grounded equity research with built-in guardrails
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#526765]">
            Every AI briefing and interactive stock Q&amp;A is constrained to factual business drivers, supply-chain dependencies, and verified tickers.
          </p>
        </div>

        {/* Connected Pipeline Nodes */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_NODES.map((node, idx) => (
            <div
              key={node.title}
              className="relative rounded-2xl border border-[#DCE9E7] bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="h-3 w-3 rounded-full border-2 border-[#0B7A75] bg-white" />
                {idx < PIPELINE_NODES.length - 1 && (
                  <ArrowRight className="hidden h-4 w-4 text-[#9DB5B2] lg:block" />
                )}
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-[#081C1B]">
                {node.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526765]">
                {node.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <InteractiveAiDemo />
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#DCE9E7] bg-white p-7 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#0B7A75]" />
            <div>
              <h3 className="font-display text-lg font-bold text-[#081C1B]">
                Test live stock Q&amp;A inside the web app
              </h3>
              <p className="mt-1 text-sm text-[#526765]">
                Open any of 2,650+ Indian stocks and ask custom questions in Missing Link AI chat.
              </p>
            </div>
          </div>
          <a
            href={GET_STARTED_URL}
            className="shrink-0 rounded-xl bg-[#0B7A75] px-5 py-3 text-sm font-bold text-white hover:bg-[#096460]"
          >
            Open App Terminal
          </a>
        </div>
      </div>
    </div>
  );
}

// src/app/page.tsx
import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CandlestickChart,
  GitFork,
  Layers,
  Sparkles,
} from 'lucide-react';
import { InteractiveSplcPlayground } from '@/components/InteractiveSplcPlayground';
import { NodeCanvasBackground } from '@/components/NodeCanvasBackground';
import { GET_STARTED_URL, LOGIN_URL, SPLC_URL } from '@/lib/config';

const STATS = [
  { label: 'Listed Equities', value: '2,650+' },
  { label: 'Supply Graph', value: 'Top 10 Links' },
  { label: 'AI Research', value: 'SEBI-Safe Guardrails' },
  { label: 'Benchmarks', value: 'SENSEX · NIFTY 50 · BANK' },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Pick Any Stock',
    detail: 'Search 2,650+ Indian equities across large-caps, mid-caps, small-caps, and newly listed IPOs.',
  },
  {
    step: '02',
    title: 'Map Supply Links',
    detail: 'Inspect upstream suppliers, downstream customers, and direct competitors.',
  },
  {
    step: '03',
    title: 'Simulate Ripples',
    detail: 'Stress-test supply bottlenecks or demand surges across Tier-1 and Tier-2 nodes.',
  },
  {
    step: '04',
    title: 'Ask Missing Link AI',
    detail: 'Query business drivers, operational risks, and cited graph dependencies.',
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Interactive Node-Constellation Hero */}
      <section className="relative overflow-hidden border-b border-[#DCE9E7] bg-white">
        <NodeCanvasBackground />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE0DD] bg-[#F4FAF9] px-3.5 py-1.5 text-xs font-bold text-[#0B7A75]">
              <span className="h-2 w-2 rounded-full bg-[#129A91] animate-node-pulse" />
              Interactive Supply-Chain Equity Research
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-[#081C1B] sm:text-6xl">
              Every Indian stock lives inside a{' '}
              <span className="text-[#0B7A75]">connected network</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#4B615F] sm:text-lg">
              Missing Link combines live market charts, interactive supplier-customer dependency nodes (SPLC), and schema-validated AI research in a clean terminal built for Indian equities.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <a
                href={GET_STARTED_URL}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B7A75] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#0B7A75]/20 transition hover:bg-[#096460]"
              >
                Get Started
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a
                href={LOGIN_URL}
                className="inline-flex items-center gap-2 rounded-xl border border-[#CBE0DD] bg-white px-6 py-3.5 text-sm font-bold text-[#081C1B] transition hover:border-[#0B7A75] hover:bg-[#F7FBFA]"
              >
                Log In to Terminal
              </a>
              <a
                href="#interactive-splc"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3.5 text-sm font-semibold text-[#0B7A75] hover:underline"
              >
                Try Interactive Graph
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Metrics Node Strip */}
          <div className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#DCE9E7] bg-white/95 p-4 text-center shadow-xs backdrop-blur-sm"
              >
                <p className="text-[11px] font-bold tracking-wider text-[#526765] uppercase">
                  {stat.label}
                </p>
                <p className="mt-1 font-display text-sm font-bold text-[#0B7A75] sm:text-base">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Flagship Interactive SPLC Graph Playground */}
      <section id="interactive-splc" className="bg-[#F7FBFA] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E3E1] bg-white px-3 py-1 text-xs font-bold text-[#0B7A75]">
              <GitFork className="h-3.5 w-3.5" />
              Interactive Node Preview
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#081C1B] sm:text-4xl">
              Explore live supply chains right here
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#526765] sm:text-base">
              Switch focal companies, filter upstream or downstream roles, and simulate shock propagation across real Indian value chains.
            </p>
          </div>

          <div className="mt-10">
            <InteractiveSplcPlayground />
          </div>
        </div>
      </section>

      {/* 3 Connected Core Modules */}
      <section className="border-y border-[#DCE9E7] bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#0B7A75] uppercase">
                Platform Architecture
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#081C1B]">
                Three connected research engines
              </h2>
            </div>
            <Link
              href="/platform"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B7A75] hover:underline"
            >
              Inspect all platform modules
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-[#DCE9E7] bg-[#FAFDFC] p-7">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#CBE0DD] bg-white text-[#0B7A75]">
                <GitFork className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-[#081C1B]">
                Dynamic SPLC Network
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#526765]">
                Tap any vertex node to inspect that partner stock side-by-side with its live chart, relationship weight, and multi-hop path links.
              </p>
            </div>

            <div className="rounded-3xl border border-[#DCE9E7] bg-[#FAFDFC] p-7">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#CBE0DD] bg-white text-[#0B7A75]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-[#081C1B]">
                Missing Link AI &amp; Q&amp;A
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#526765]">
                Structured stock briefings and contextual chat backed by strict JSON validation, SEBI-safe guardrails, and Cloud Firestore caching.
              </p>
            </div>

            <div className="rounded-3xl border border-[#DCE9E7] bg-[#FAFDFC] p-7">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#CBE0DD] bg-white text-[#0B7A75]">
                <CandlestickChart className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-[#081C1B]">
                Charts, Financials &amp; Watchlists
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#526765]">
                TradingView-powered interactive candlesticks, financial overviews, India market indices, and real-time synced user watchlists.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Connected 4-Node Workflow */}
      <section className="bg-[#F7FBFA] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E3E1] bg-white px-3 py-1 text-xs font-bold text-[#0B7A75]">
              <Layers className="h-3.5 w-3.5" />
              Node-Driven Workflow
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#081C1B]">
              From single ticker to full ecosystem in four steps
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-[#DCE9E7] bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0B7A75] bg-[#E6F4F3] text-xs font-bold text-[#0B7A75]">
                    {item.step}
                  </span>
                  <Activity className="h-4 w-4 text-[#C9A227]" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#081C1B]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#526765]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Node Banner */}
      <section className="border-t border-[#DCE9E7] bg-white py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#0B7A75]/25 bg-gradient-to-br from-[#0B7A75] to-[#064E4B] p-8 text-white shadow-xl sm:p-12">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-wider text-[#99F6E4] uppercase">
                Ready for the Subdomain Terminal
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                Launch Missing Link on Web
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#D7F5F2] sm:text-base">
                Create your account or log in directly to explore 2,650+ Indian listed stocks, live web supply chains, and AI Q&amp;A.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={GET_STARTED_URL}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B7A75] transition hover:bg-[#EFF8F7]"
                >
                  Get Started Free
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href={LOGIN_URL}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  Log In
                </a>
                <a
                  href={SPLC_URL('RELIANCE')}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-[#99F6E4] hover:text-white"
                >
                  Explore Live SPLC Graph
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

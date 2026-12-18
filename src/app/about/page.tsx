// src/app/about/page.tsx
import type { Metadata } from 'next';
import React from 'react';
import { ArrowUpRight, Network } from 'lucide-react';
import { FaqAccordion } from '@/components/FaqAccordion';
import { GET_STARTED_URL, LOGIN_URL } from '@/lib/config';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about Missing Link architecture, subdomain Firebase App Hosting deployment, and frequent questions.',
};

export default function AboutPage() {
  return (
    <div className="bg-[#F7FBFA] py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0DD] bg-white px-3 py-1 text-xs font-bold text-[#0B7A75]">
          <Network className="h-3.5 w-3.5" />
          About Missing Link
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[#081C1B]">
          Mapping the missing links in Indian corporate value chains
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#526765]">
          Missing Link pairs institutional-style supply-chain graphs with clean, mobile-first Indian market workflows. Instead of viewing companies in isolation, researchers can click from an OEM or telecom leader directly to its tower owners, EPC builders, chip vendors, or retail distribution partners.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-3xl border border-[#DCE9E7] bg-white p-6">
            <p className="text-xs font-bold tracking-wider text-[#0B7A75] uppercase">
              Root Domain Website
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-[#081C1B]">
              Next.js Marketing &amp; Demos
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#526765]">
              Fast SEO-indexed landing pages, interactive SPLC graph previews, and clear onboarding hosted on Firebase App Hosting at your primary domain.
            </p>
          </div>
          <div className="rounded-3xl border border-[#DCE9E7] bg-white p-6">
            <p className="text-xs font-bold tracking-wider text-[#0B7A75] uppercase">
              App Subdomain Terminal
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-[#081C1B]">
              Expo Web &amp; Mobile Platform
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#526765]">
              Full research terminal with TradingView charts, Cloud Firestore watchlists, live web SPLC discovery, and AI Q&amp;A deployed on your app subdomain.
            </p>
          </div>
        </div>

        <div className="mt-14">
          <h2 className="font-display text-2xl font-bold text-[#081C1B]">
            Frequently Asked Questions
          </h2>
          <div className="mt-6">
            <FaqAccordion />
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <a
            href={GET_STARTED_URL}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B7A75] px-5 py-3 text-sm font-bold text-white hover:bg-[#096460]"
          >
            Get Started
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <a
            href={LOGIN_URL}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0DD] bg-white px-5 py-3 text-sm font-bold text-[#081C1B] hover:border-[#0B7A75]"
          >
            Log In to Terminal
          </a>
        </div>
      </div>
    </div>
  );
}

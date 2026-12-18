// src/components/Footer.tsx
import React from 'react';
import Link from 'next/link';
import { APP_URL, appUrl, GET_STARTED_URL, LOGIN_URL, SPLC_URL } from '@/lib/config';
import { BrandMark } from './BrandMark';

export function Footer() {
  return (
    <footer className="border-t border-[#DCE9E7] bg-[#F7FBFA]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark size={32} />
              <span className="font-display text-lg font-bold text-[#081C1B]">
                Missing Link
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-[#526765]">
              Interactive supply-chain intelligence and AI research built for Indian equity markets.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D7E6E4] bg-white px-2.5 py-1 text-xs font-medium text-[#0B7A75]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#129A91]" />
              Terminal host: {APP_URL.replace(/^https?:\/\//, '')}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-[#081C1B] uppercase">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4B615F]">
              <li>
                <Link href="/platform" className="hover:text-[#0B7A75]">
                  Platform Modules
                </Link>
              </li>
              <li>
                <Link href="/ai-research" className="hover:text-[#0B7A75]">
                  Missing Link AI
                </Link>
              </li>
              <li>
                <Link href="/coverage" className="hover:text-[#0B7A75]">
                  Indian Equity Coverage
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#0B7A75]">
                  About &amp; FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-[#081C1B] uppercase">
              Web Terminal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4B615F]">
              <li>
                <a href={GET_STARTED_URL} className="hover:text-[#0B7A75]">
                  Get Started
                </a>
              </li>
              <li>
                <a href={LOGIN_URL} className="hover:text-[#0B7A75]">
                  Log In
                </a>
              </li>
              <li>
                <a href={SPLC_URL('RELIANCE')} className="hover:text-[#0B7A75]">
                  SPLC Explorer
                </a>
              </li>
              <li>
                <a href={appUrl('/search')} className="hover:text-[#0B7A75]">
                  Stock Directory
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-[#081C1B] uppercase">
              Compliance
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4B615F]">
              <li>
                <Link href="/legal" className="hover:text-[#0B7A75]">
                  Research Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/legal#privacy" className="hover:text-[#0B7A75]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/legal#terms" className="hover:text-[#0B7A75]">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#DCE9E7] pt-6 text-xs text-[#647B78] sm:flex-row sm:items-center">
          <p>
            Educational &amp; informational research platform only. Missing Link is not a SEBI-registered investment advisor or broker.
          </p>
          <p>&copy; {new Date().getFullYear()} Missing Link. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

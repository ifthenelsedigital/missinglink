'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { GET_STARTED_URL, LOGIN_URL } from '@/lib/config';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { href: '/platform', label: 'Platform' },
  { href: '/ai-research', label: 'AI Research' },
  { href: '/coverage', label: 'Coverage' },
  { href: '/about', label: 'About' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#DCE9E7] bg-white/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark size={34} />
          <span className="font-display text-lg font-bold tracking-tight text-[#081C1B]">
            Missing Link
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#E6F4F3] text-[#0B7A75] font-semibold'
                    : 'text-[#4B615F] hover:bg-[#F3F9F8] hover:text-[#081C1B]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full border ${
                    active
                      ? 'border-[#0B7A75] bg-[#129A91]'
                      : 'border-[#9DB5B2] bg-white'
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <a
            href={LOGIN_URL}
            className="rounded-xl border border-[#D4E3E1] bg-white px-4 py-2 text-sm font-semibold text-[#081C1B] transition hover:border-[#0B7A75]/40 hover:bg-[#F5FAFA]"
          >
            Log In
          </a>
          <a
            href={GET_STARTED_URL}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B7A75] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#0B7A75]/20 transition hover:bg-[#096460]"
          >
            Get Started
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE9E7] bg-white text-[#081C1B] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#DCE9E7] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    active
                      ? 'bg-[#E6F4F3] text-[#0B7A75]'
                      : 'text-[#39504E] hover:bg-[#F4FAF9]'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full border border-[#0B7A75] bg-white" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <a
              href={LOGIN_URL}
              className="flex items-center justify-center rounded-xl border border-[#D4E3E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#081C1B]"
            >
              Log In
            </a>
            <a
              href={GET_STARTED_URL}
              className="flex items-center justify-center gap-1 rounded-xl bg-[#0B7A75] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Get Started
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

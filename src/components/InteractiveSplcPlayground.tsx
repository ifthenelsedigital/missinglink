'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpRight, GitFork, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { COMPANY_NETWORKS, NodeRole, SupplyLink } from '@/data/networkData';
import { SPLC_URL, STOCK_URL } from '@/lib/config';

type Mode = 'network' | 'disruption' | 'boom';
type RoleFilter = 'All' | NodeRole;

const ROLE_STYLES: Record<NodeRole, { color: string; bg: string; label: string }> = {
  Supplier: { color: '#0B7A75', bg: '#E6F4F3', label: 'Supplier' },
  Customer: { color: '#0284C7', bg: '#E0F2FE', label: 'Customer' },
  Peer: { color: '#B48216', bg: '#FEF6E2', label: 'Peer' },
};

export function InteractiveSplcPlayground() {
  const [selectedTicker, setSelectedTicker] = useState<string>('RELIANCE');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [mode, setMode] = useState<Mode>('network');
  const [activePartnerTicker, setActivePartnerTicker] = useState<string | null>(null);

  const focal = useMemo(
    () =>
      COMPANY_NETWORKS.find((c) => c.ticker === selectedTicker) ??
      COMPANY_NETWORKS[0],
    [selectedTicker],
  );

  const visibleLinks = useMemo(() => {
    const base =
      roleFilter === 'All'
        ? focal.links
        : focal.links.filter((l) => l.role === roleFilter);
    return base;
  }, [focal, roleFilter]);

  const activePartner: SupplyLink | null = useMemo(() => {
    if (visibleLinks.length === 0) return null;
    return (
      visibleLinks.find((l) => l.ticker === activePartnerTicker) ??
      visibleLinks[0]
    );
  }, [visibleLinks, activePartnerTicker]);

  const suppliers = visibleLinks.filter((l) => l.role === 'Supplier');
  const rightSide = visibleLinks.filter((l) => l.role !== 'Supplier');

  const W = 720;
  const H = Math.max(360, Math.max(suppliers.length, rightSide.length, 1) * 78 + 56);
  const centerX = W / 2;
  const centerY = H / 2;

  const distributeY = (count: number) => {
    if (count === 0) return [];
    const padTop = 52;
    const usable = H - padTop - 32;
    if (count === 1) return [padTop + usable / 2];
    const step = usable / count;
    return Array.from({ length: count }, (_, i) => padTop + step * (i + 0.5));
  };

  const leftYs = distributeY(suppliers.length);
  const rightYs = distributeY(rightSide.length);

  const switchFocal = (ticker: string) => {
    setSelectedTicker(ticker);
    setRoleFilter('All');
    setActivePartnerTicker(null);
  };

  return (
    <div className="rounded-3xl border border-[#DCE9E7] bg-white p-5 shadow-xl shadow-[#0B7A75]/5 sm:p-7">
      {/* Top company pills & scenario bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7F0EE] pb-5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-bold tracking-wider text-[#526765] uppercase">
            Focal Company
          </span>
          {COMPANY_NETWORKS.map((company) => {
            const active = company.ticker === focal.ticker;
            return (
              <button
                key={company.ticker}
                type="button"
                onClick={() => switchFocal(company.ticker)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-[#0B7A75] bg-[#0B7A75] text-white shadow-sm'
                    : 'border-[#DCE9E7] bg-[#F7FBFA] text-[#28403E] hover:border-[#0B7A75]/50'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full border ${
                    active ? 'border-white bg-[#129A91]' : 'border-[#0B7A75] bg-white'
                  }`}
                />
                {company.ticker}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'network', label: 'Live SPLC Map', icon: GitFork },
              { id: 'disruption', label: 'Supply Shock', icon: TrendingDown },
              { id: 'boom', label: 'Demand Boom', icon: TrendingUp },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#0B7A75] bg-[#E6F4F3] text-[#0B7A75]'
                    : 'border-[#DCE9E7] bg-white text-[#526765] hover:bg-[#F7FBFA]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Role filters */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'Supplier', 'Customer', 'Peer'] as const).map((role) => {
            const active = roleFilter === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#0B7A75] bg-[#0B7A75]/10 text-[#0B7A75]'
                    : 'border-[#E5EFED] bg-[#F9FCFB] text-[#526765] hover:border-[#0B7A75]/35'
                }`}
              >
                {role === 'All' ? `All (${focal.links.length})` : role}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#647B78]">
          Click any connected node to inspect tie strength and scenarios
        </p>
      </div>

      {/* Graph + Side Inspector */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="relative overflow-x-auto rounded-2xl border border-[#E5EFED] bg-[#FAFDFC] bg-node-dots p-3 lg:col-span-8">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full min-w-[540px]"
            role="img"
            aria-label={`Interactive supply chain graph for ${focal.name}`}
          >
            <text x="18" y="24" fill="#0B7A75" fontSize="11" fontWeight="700">
              UPSTREAM SUPPLIERS
            </text>
            <text
              x={W - 18}
              y="24"
              textAnchor="end"
              fill="#0284C7"
              fontSize="11"
              fontWeight="700"
            >
              CUSTOMERS &amp; PEERS
            </text>

            {/* Left Supplier Edges */}
            {suppliers.map((node, i) => {
              const x1 = 176;
              const y1 = leftYs[i];
              const x2 = centerX - 78;
              const y2 = centerY;
              const midX = (x1 + x2) / 2;
              const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
              const selected = activePartner?.ticker === node.ticker;
              const strokeColor = ROLE_STYLES[node.role].color;
              return (
                <g key={`edge-l-${node.ticker}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={selected ? 2.8 : 1.7}
                    strokeOpacity={selected ? 0.95 : 0.38}
                  />
                  <circle r={selected ? 4 : 3} fill={strokeColor}>
                    <animateMotion dur="2.8s" repeatCount="indefinite" path={d} begin={`${i * 0.35}s`} />
                  </circle>
                </g>
              );
            })}

            {/* Right Customer / Peer Edges */}
            {rightSide.map((node, i) => {
              const x1 = centerX + 78;
              const y1 = centerY;
              const x2 = W - 176;
              const y2 = rightYs[i];
              const midX = (x1 + x2) / 2;
              const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
              const selected = activePartner?.ticker === node.ticker;
              const strokeColor = ROLE_STYLES[node.role].color;
              return (
                <g key={`edge-r-${node.ticker}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={selected ? 2.8 : 1.7}
                    strokeOpacity={selected ? 0.95 : 0.38}
                  />
                  <circle r={selected ? 4 : 3} fill={strokeColor}>
                    <animateMotion dur="2.8s" repeatCount="indefinite" path={d} begin={`${i * 0.3}s`} />
                  </circle>
                </g>
              );
            })}

            {/* Focal Center Node */}
            <g transform={`translate(${centerX - 78}, ${centerY - 40})`}>
              <rect
                width="156"
                height="80"
                rx="18"
                fill="#0B7A75"
                stroke="#C9A227"
                strokeWidth="1.5"
              />
              <circle cx="20" cy="24" r="6" fill="#FFFFFF" stroke="#129A91" strokeWidth="2.5" />
              <text x="34" y="29" fill="#FFFFFF" fontSize="14" fontWeight="800">
                {focal.ticker}
              </text>
              <text x="16" y="49" fill="#CCFBF1" fontSize="11" fontWeight="600">
                {focal.sector}
              </text>
              <text x="16" y="65" fill="#99F6E4" fontSize="10" fontWeight="500">
                {focal.isin}
              </text>
            </g>

            {/* Left Supplier Cards */}
            {suppliers.map((node, i) => {
              const selected = activePartner?.ticker === node.ticker;
              const roleColor = ROLE_STYLES[node.role].color;
              return (
                <g
                  key={`node-l-${node.ticker}`}
                  transform={`translate(14, ${leftYs[i] - 28})`}
                  onClick={() => setActivePartnerTicker(node.ticker)}
                  className="cursor-pointer"
                >
                  <rect
                    width="162"
                    height="56"
                    rx="13"
                    fill="#FFFFFF"
                    stroke={selected ? roleColor : '#D4E4E2'}
                    strokeWidth={selected ? 2.2 : 1.2}
                  />
                  <circle cx="16" cy="20" r="5" fill="#FFFFFF" stroke={roleColor} strokeWidth="2.4" />
                  <text x="27" y="24" fill="#081C1B" fontSize="12" fontWeight="800">
                    {node.ticker}
                  </text>
                  <text x="148" y="24" textAnchor="end" fill={roleColor} fontSize="10" fontWeight="700">
                    {Math.round(node.weight * 100)}%
                  </text>
                  <text x="14" y="42" fill="#526765" fontSize="10.5" fontWeight="500">
                    {node.exposure.slice(0, 24)}
                  </text>
                </g>
              );
            })}

            {/* Right Customer & Peer Cards */}
            {rightSide.map((node, i) => {
              const selected = activePartner?.ticker === node.ticker;
              const roleColor = ROLE_STYLES[node.role].color;
              return (
                <g
                  key={`node-r-${node.ticker}`}
                  transform={`translate(${W - 176}, ${rightYs[i] - 28})`}
                  onClick={() => setActivePartnerTicker(node.ticker)}
                  className="cursor-pointer"
                >
                  <rect
                    width="162"
                    height="56"
                    rx="13"
                    fill="#FFFFFF"
                    stroke={selected ? roleColor : '#D4E4E2'}
                    strokeWidth={selected ? 2.2 : 1.2}
                  />
                  <circle cx="16" cy="20" r="5" fill="#FFFFFF" stroke={roleColor} strokeWidth="2.4" />
                  <text x="27" y="24" fill="#081C1B" fontSize="12" fontWeight="800">
                    {node.ticker}
                  </text>
                  <text x="148" y="24" textAnchor="end" fill={roleColor} fontSize="10" fontWeight="700">
                    {node.role}
                  </text>
                  <text x="14" y="42" fill="#526765" fontSize="10.5" fontWeight="500">
                    {node.exposure.slice(0, 24)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Node Details Inspector */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE9E7] bg-[#F7FBFA] p-5 lg:col-span-4">
          {activePartner ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: ROLE_STYLES[activePartner.role].bg,
                    color: ROLE_STYLES[activePartner.role].color,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full border bg-white"
                    style={{ borderColor: ROLE_STYLES[activePartner.role].color }}
                  />
                  {activePartner.role} to {focal.ticker}
                </span>
                <span className="text-xs font-bold text-[#0B7A75]">
                  {Math.round(activePartner.weight * 100)}% link weight
                </span>
              </div>

              <h3 className="mt-4 font-display text-xl font-bold text-[#081C1B]">
                {activePartner.name}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-[#526765]">
                NSE: {activePartner.ticker} · {activePartner.exposure}
              </p>

              {/* Weight bar */}
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#DCE9E7]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(activePartner.weight * 100)}%`,
                    backgroundColor: ROLE_STYLES[activePartner.role].color,
                  }}
                />
              </div>

              <div className="mt-5 rounded-xl border border-[#DCE9E7] bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B7A75]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {mode === 'network'
                    ? 'Corporate Relationship'
                    : mode === 'disruption'
                    ? 'Simulated Supply Shock'
                    : 'Simulated Demand Boom'}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#334A48]">
                  {mode === 'network'
                    ? activePartner.detail
                    : mode === 'disruption'
                    ? activePartner.disruptionImpact
                    : activePartner.boomImpact}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#526765]">Select a role filter with matching nodes.</p>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            {activePartner && (
              <a
                href={STOCK_URL(activePartner.ticker)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B7A75] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#096460]"
              >
                Open {activePartner.ticker} in Terminal
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
            <a
              href={SPLC_URL(focal.ticker)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBE0DD] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B7A75] transition hover:bg-[#E6F4F3]"
            >
              Launch Full {focal.ticker} Graph
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

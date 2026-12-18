// src/utils/portfolioExposureEngine.ts
import { PortfolioHolding } from '../context/PortfolioContext';
import {
  getStockByTicker,
  hasStock,
  INDIAN_STOCKS,
  IndianStock,
  SupplyChainNode,
} from '../data/indianStocks';
import { StockFundamentals } from '../services/fundamentalsService';
import { simulateShockPropagation } from './supplyChainEngine';

export interface EnrichedHolding {
  holding: PortfolioHolding;
  stock: IndianStock;
  livePrice: number | null;
  changePercent: number | null;
  marketValueInr: number | null;
  weightPct: number;
}

export interface ExposedHoldingRef {
  holdingTicker: string;
  holdingName: string;
  role: SupplyChainNode['role'];
  weight: number;
  holdingWeightPct: number;
  exposure: string;
  relationshipDetail: string;
}

export interface SharedDependencyItem {
  ticker: string;
  name: string;
  roles: SupplyChainNode['role'][];
  exposedHoldings: ExposedHoldingRef[];
  combinedPortfolioPct: number;
  avgTieStrength: number;
  riskLevel: 'High' | 'Medium' | 'Low';
}

export interface PortfolioExposureReport {
  enrichedHoldings: EnrichedHolding[];
  totalValueInr: number;
  dayChangeInr: number;
  dayChangePct: number;
  pricedCount: number;
  sharedDependencies: SharedDependencyItem[];
  sectorBreakdown: { sector: string; weightPct: number; count: number }[];
  concentrationLevel: 'High' | 'Moderate' | 'Low';
  headlineSummary: string;
}

export interface PortfolioShockImpactItem {
  holdingTicker: string;
  holdingName: string;
  holdingWeightPct: number;
  marketValueInr: number | null;
  tier: 0 | 1 | 2;
  relationship: 'Direct Holding' | SupplyChainNode['role'];
  viaTicker?: string;
  impactScore: number;
  severity: 'High' | 'Medium' | 'Low';
  pathLabel: string;
  impactNote: string;
}

export interface PortfolioShockSimulation {
  shockTicker: string;
  shockName: string;
  scenario: 'disruption' | 'boom';
  affectedHoldings: PortfolioShockImpactItem[];
  unaffectedHoldings: EnrichedHolding[];
  totalPortfolioWeightExposedPct: number;
  totalValueExposedInr: number;
}

function buildDirectoryMap(directory: IndianStock[]): Map<string, IndianStock> {
  return new Map<string, IndianStock>(
    directory.map((s) => [s.ticker.trim().toUpperCase(), s]),
  );
}

function resolveStock(
  ticker: string,
  byDir: Map<string, IndianStock>,
): IndianStock | null {
  const clean = ticker.trim().toUpperCase();
  return byDir.get(clean) ?? (hasStock(clean) ? getStockByTicker(clean) : null);
}

export function computeEnrichedHoldings(
  holdings: PortfolioHolding[],
  quotesByTicker: Record<string, StockFundamentals>,
  directory: IndianStock[] = INDIAN_STOCKS,
): {
  enriched: EnrichedHolding[];
  totalValueInr: number;
  dayChangeInr: number;
  dayChangePct: number;
  pricedCount: number;
} {
  if (holdings.length === 0) {
    return {
      enriched: [],
      totalValueInr: 0,
      dayChangeInr: 0,
      dayChangePct: 0,
      pricedCount: 0,
    };
  }

  const byDir = buildDirectoryMap(directory);
  let totalValueInr = 0;
  let dayChangeInr = 0;
  let pricedCount = 0;

  const prelim = holdings.map((holding) => {
    const clean = holding.ticker.trim().toUpperCase();
    const stock = resolveStock(clean, byDir) ?? getStockByTicker(clean);
    const quote = quotesByTicker[clean];
    const livePrice =
      quote?.close ?? (holding.avgPrice && holding.avgPrice > 0 ? holding.avgPrice : null);
    const changePercent = quote?.changePercent ?? null;
    const marketValueInr =
      livePrice !== null ? holding.quantity * livePrice : null;

    if (marketValueInr !== null) {
      totalValueInr += marketValueInr;
      pricedCount++;
      if (changePercent !== null) {
        dayChangeInr += marketValueInr * (changePercent / 100);
      }
    }

    return {
      holding,
      stock,
      livePrice,
      changePercent,
      marketValueInr,
    };
  });

  const equalFallbackPct = 100 / holdings.length;
  const enriched: EnrichedHolding[] = prelim.map((p) => {
    const weightPct =
      totalValueInr > 0 && p.marketValueInr !== null
        ? (p.marketValueInr / totalValueInr) * 100
        : equalFallbackPct;
    return {
      ...p,
      weightPct: Math.round(weightPct * 10) / 10,
    };
  });

  const dayChangePct =
    totalValueInr > 0 ? (dayChangeInr / totalValueInr) * 100 : 0;

  return {
    enriched,
    totalValueInr,
    dayChangeInr,
    dayChangePct,
    pricedCount,
  };
}

export function computePortfolioExposure(
  holdings: PortfolioHolding[],
  quotesByTicker: Record<string, StockFundamentals>,
  directory: IndianStock[] = INDIAN_STOCKS,
): PortfolioExposureReport {
  const { enriched, totalValueInr, dayChangeInr, dayChangePct, pricedCount } =
    computeEnrichedHoldings(holdings, quotesByTicker, directory);

  const sectorAgg = new Map<string, { weightPct: number; count: number }>();
  const partnerMap = new Map<
    string,
    {
      name: string;
      roles: Set<SupplyChainNode['role']>;
      refs: ExposedHoldingRef[];
    }
  >();

  for (const item of enriched) {
    const sec = item.stock.sector || 'Equities';
    const prevSec = sectorAgg.get(sec) ?? { weightPct: 0, count: 0 };
    sectorAgg.set(sec, {
      weightPct: prevSec.weightPct + item.weightPct,
      count: prevSec.count + 1,
    });

    for (const node of item.stock.supplyChain) {
      const partnerTk = node.ticker.trim().toUpperCase();
      if (!partnerTk) continue;
      const entry = partnerMap.get(partnerTk) ?? {
        name: node.name,
        roles: new Set<SupplyChainNode['role']>(),
        refs: [],
      };
      entry.roles.add(node.role);
      entry.refs.push({
        holdingTicker: item.stock.ticker,
        holdingName: item.stock.name,
        role: node.role,
        weight: node.weight,
        holdingWeightPct: item.weightPct,
        exposure: node.exposure,
        relationshipDetail: node.relationshipDetail,
      });
      partnerMap.set(partnerTk, entry);
    }
  }

  const sharedDependencies: SharedDependencyItem[] = [];
  for (const [ticker, info] of partnerMap.entries()) {
    const seenHoldings = new Set<string>();
    let combinedPct = 0;
    let weightSum = 0;
    for (const r of info.refs) {
      weightSum += r.weight;
      if (!seenHoldings.has(r.holdingTicker)) {
        seenHoldings.add(r.holdingTicker);
        combinedPct += r.holdingWeightPct;
      }
    }
    const avgTieStrength =
      info.refs.length > 0 ? Math.round((weightSum / info.refs.length) * 100) : 0;
    const roundedPct = Math.min(100, Math.round(combinedPct * 10) / 10);
    const hasSupplyRole =
      info.roles.has('Supplier') || info.roles.has('Customer');

    const riskLevel: 'High' | 'Medium' | 'Low' =
      (info.refs.length >= 2 && hasSupplyRole) || roundedPct >= 45
        ? 'High'
        : info.refs.length >= 2 || roundedPct >= 25
        ? 'Medium'
        : 'Low';

    sharedDependencies.push({
      ticker,
      name: info.name,
      roles: Array.from(info.roles),
      exposedHoldings: info.refs,
      combinedPortfolioPct: roundedPct,
      avgTieStrength,
      riskLevel,
    });
  }

  sharedDependencies.sort((a, b) => {
    const aDirect = a.roles.includes('Supplier') || a.roles.includes('Customer') ? 1 : 0;
    const bDirect = b.roles.includes('Supplier') || b.roles.includes('Customer') ? 1 : 0;
    return (
      b.exposedHoldings.length - a.exposedHoldings.length ||
      bDirect - aDirect ||
      b.combinedPortfolioPct - a.combinedPortfolioPct
    );
  });

  const sectorBreakdown = Array.from(sectorAgg.entries())
    .map(([sector, v]) => ({
      sector,
      weightPct: Math.round(v.weightPct * 10) / 10,
      count: v.count,
    }))
    .sort((a, b) => b.weightPct - a.weightPct);

  const topDep = sharedDependencies[0];
  const topMulti = sharedDependencies.find((d) => d.exposedHoldings.length >= 2);
  const concentrationLevel: 'High' | 'Moderate' | 'Low' =
    topMulti && topMulti.combinedPortfolioPct >= 40
      ? 'High'
      : topMulti || (topDep && topDep.combinedPortfolioPct >= 30)
      ? 'Moderate'
      : 'Low';

  const headlineSummary =
    holdings.length === 0
      ? 'Add holdings to detect hidden supplier and customer concentration.'
      : topMulti
      ? `${topMulti.name} (${topMulti.ticker}) connects ${topMulti.exposedHoldings.length} of your holdings (${topMulti.combinedPortfolioPct}% of portfolio).`
      : topDep
      ? `Top external dependency is ${topDep.ticker} via ${topDep.exposedHoldings[0].holdingTicker} (${topDep.combinedPortfolioPct}% portfolio weight).`
      : 'Hydrating live supply-chain links for your holdings...';

  return {
    enrichedHoldings: enriched,
    totalValueInr,
    dayChangeInr,
    dayChangePct,
    pricedCount,
    sharedDependencies: sharedDependencies.slice(0, 14),
    sectorBreakdown,
    concentrationLevel,
    headlineSummary,
  };
}

export function simulatePortfolioShock(
  shockTicker: string,
  scenario: 'disruption' | 'boom',
  holdings: PortfolioHolding[],
  quotesByTicker: Record<string, StockFundamentals>,
  directory: IndianStock[] = INDIAN_STOCKS,
): PortfolioShockSimulation {
  const cleanShock = shockTicker.trim().toUpperCase() || 'TATASTEEL';
  const byDir = buildDirectoryMap(directory);
  const shockStock = resolveStock(cleanShock, byDir) ?? getStockByTicker(cleanShock);
  const { enriched } = computeEnrichedHoldings(
    holdings,
    quotesByTicker,
    directory,
  );

  // Compute reverse ripples from shockTicker across directory for Tier-2 matches
  const shockRipples = simulateShockPropagation(cleanShock, scenario, directory);
  const rippleByTicker = new Map(shockRipples.map((r) => [r.ticker, r]));

  const affectedHoldings: PortfolioShockImpactItem[] = [];
  const unaffectedHoldings: EnrichedHolding[] = [];

  for (const item of enriched) {
    const hTk = item.stock.ticker;

    if (hTk === cleanShock) {
      affectedHoldings.push({
        holdingTicker: hTk,
        holdingName: item.stock.name,
        holdingWeightPct: item.weightPct,
        marketValueInr: item.marketValueInr,
        tier: 0,
        relationship: 'Direct Holding',
        impactScore: 98,
        severity: 'High',
        pathLabel: `Direct position in ${cleanShock}`,
        impactNote:
          scenario === 'disruption'
            ? `Direct operational shock at ${cleanShock} hits ${item.weightPct}% of your portfolio first.`
            : `Direct upside catalyst at ${cleanShock} benefits ${item.weightPct}% of your portfolio directly.`,
      });
      continue;
    }

    // 1) Check holding's own mapped supply chain for cleanShock
    const directOnHolding = item.stock.supplyChain.find(
      (n) => n.ticker.trim().toUpperCase() === cleanShock,
    );
    if (directOnHolding) {
      const score = Math.min(96, Math.round(directOnHolding.weight * 100));
      const severity: 'High' | 'Medium' | 'Low' =
        score >= 70 ? 'High' : score >= 45 ? 'Medium' : 'Low';
      affectedHoldings.push({
        holdingTicker: hTk,
        holdingName: item.stock.name,
        holdingWeightPct: item.weightPct,
        marketValueInr: item.marketValueInr,
        tier: 1,
        relationship: directOnHolding.role,
        impactScore: score,
        severity,
        pathLabel: `${cleanShock} (${directOnHolding.role}) -> ${hTk}`,
        impactNote:
          scenario === 'disruption'
            ? `${cleanShock} disruption stresses ${hTk} via ${directOnHolding.exposure}.`
            : `${cleanShock} momentum spills into ${hTk} via ${directOnHolding.exposure}.`,
      });
      continue;
    }

    // 2) Check shockStock's supply chain or Tier-2 ripple
    const ripple = rippleByTicker.get(hTk);
    if (ripple) {
      affectedHoldings.push({
        holdingTicker: hTk,
        holdingName: item.stock.name,
        holdingWeightPct: item.weightPct,
        marketValueInr: item.marketValueInr,
        tier: ripple.tier,
        relationship: ripple.role,
        viaTicker: ripple.viaTicker,
        impactScore: ripple.impactScore,
        severity: ripple.severity,
        pathLabel: ripple.viaTicker
          ? `${cleanShock} -> ${ripple.viaTicker} -> ${hTk}`
          : `${cleanShock} -> ${hTk} (${ripple.role})`,
        impactNote: ripple.note,
      });
      continue;
    }

    // 3) Check 2nd-hop from holding's Tier-1 suppliers/customers into cleanShock
    let twoHopHit: PortfolioShockImpactItem | null = null;
    for (const hop1 of item.stock.supplyChain) {
      const hop1Tk = hop1.ticker.trim().toUpperCase();
      const hop1Stock = resolveStock(hop1Tk, byDir);
      if (!hop1Stock) continue;
      const hop2 = hop1Stock.supplyChain.find(
        (n) => n.ticker.trim().toUpperCase() === cleanShock,
      );
      if (hop2) {
        const score = Math.min(88, Math.round(hop1.weight * hop2.weight * 85));
        twoHopHit = {
          holdingTicker: hTk,
          holdingName: item.stock.name,
          holdingWeightPct: item.weightPct,
          marketValueInr: item.marketValueInr,
          tier: 2,
          relationship: hop1.role,
          viaTicker: hop1Tk,
          impactScore: score,
          severity: score >= 55 ? 'High' : score >= 35 ? 'Medium' : 'Low',
          pathLabel: `${cleanShock} -> ${hop1Tk} -> ${hTk}`,
          impactNote:
            scenario === 'disruption'
              ? `2nd-order exposure: ${cleanShock} bottleneck affects ${hop1Tk}, which supplies/links to ${hTk}.`
              : `2nd-order tailwind: ${cleanShock} demand lifts ${hop1Tk}, cascading to ${hTk}.`,
        };
        break;
      }
    }

    if (twoHopHit) {
      affectedHoldings.push(twoHopHit);
    } else {
      unaffectedHoldings.push(item);
    }
  }

  affectedHoldings.sort(
    (a, b) => a.tier - b.tier || b.impactScore - a.impactScore,
  );

  const totalPortfolioWeightExposedPct = Math.min(
    100,
    Math.round(
      affectedHoldings.reduce((s, a) => s + a.holdingWeightPct, 0) * 10,
    ) / 10,
  );
  const totalValueExposedInr = affectedHoldings.reduce(
    (s, a) => s + (a.marketValueInr ?? 0),
    0,
  );

  return {
    shockTicker: cleanShock,
    shockName: shockStock.name,
    scenario,
    affectedHoldings,
    unaffectedHoldings,
    totalPortfolioWeightExposedPct,
    totalValueExposedInr,
  };
}

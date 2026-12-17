// src/utils/supplyChainEngine.ts
import {
  getStockByTicker,
  hasStock,
  INDIAN_STOCKS,
  IndianStock,
  SupplyChainNode,
} from '../data/indianStocks';

export interface SupplyChainSummary {
  supplierCount: number;
  customerCount: number;
  peerCount: number;
  avgWeight: number;
  strongestNode: SupplyChainNode | null;
}

export interface PathStep {
  fromTicker: string;
  toTicker: string;
  toName: string;
  role: SupplyChainNode['role'];
  exposure: string;
  relationshipDetail: string;
  weight: number;
}

export interface RippleImpactItem {
  ticker: string;
  name: string;
  tier: 1 | 2;
  role: SupplyChainNode['role'];
  viaTicker?: string;
  exposure: string;
  impactScore: number;
  severity: 'High' | 'Medium' | 'Low';
  note: string;
}

export function getSupplyChainSummary(stock: IndianStock): SupplyChainSummary {
  const nodes = stock.supplyChain;
  let supplierCount = 0;
  let customerCount = 0;
  let peerCount = 0;
  let weightSum = 0;
  let strongestNode: SupplyChainNode | null = null;

  for (const node of nodes) {
    if (node.role === 'Supplier') supplierCount++;
    else if (node.role === 'Customer') customerCount++;
    else peerCount++;

    weightSum += node.weight;
    if (!strongestNode || node.weight > strongestNode.weight) {
      strongestNode = node;
    }
  }

  return {
    supplierCount,
    customerCount,
    peerCount,
    avgWeight: nodes.length > 0 ? weightSum / nodes.length : 0,
    strongestNode,
  };
}

export function getTotalMappedLinksCount(directory: IndianStock[] = INDIAN_STOCKS): number {
  return directory.reduce((sum, s) => sum + s.supplyChain.length, 0);
}

/**
 * Finds the shortest directed path in `directory` supply-chain links
 * between `fromTicker` and `toTicker` using Breadth-First Search.
 * Returns `[]` if `fromTicker === toTicker`, or `null` if unreachable.
 */
export function findMissingLinkPath(
  fromTicker: string,
  toTicker: string,
  directory: IndianStock[] = INDIAN_STOCKS,
): PathStep[] | null {
  const byTicker = new Map<string, IndianStock>(
    directory.map((s) => [s.ticker.trim().toUpperCase(), s]),
  );
  const hasEntry = (tk: string) => byTicker.has(tk) || hasStock(tk);
  const getEntry = (tk: string) => byTicker.get(tk) ?? getStockByTicker(tk);

  const start = fromTicker.trim().toUpperCase();
  const target = toTicker.trim().toUpperCase();

  if (!hasEntry(start) || !hasEntry(target)) {
    return null;
  }
  if (start === target) {
    return [];
  }

  const visited = new Set<string>([start]);
  const parentStep = new Map<string, PathStep>();
  const queue: string[] = [start];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const stock = getEntry(current);

    // Traverse stronger links first so ties prefer tighter real dependencies
    const edges = [...stock.supplyChain].sort((a, b) => b.weight - a.weight);

    for (const edge of edges) {
      const next = edge.ticker.trim().toUpperCase();
      if (visited.has(next)) continue;

      const step: PathStep = {
        fromTicker: current,
        toTicker: next,
        toName: edge.name,
        role: edge.role,
        exposure: edge.exposure,
        relationshipDetail: edge.relationshipDetail,
        weight: edge.weight,
      };
      parentStep.set(next, step);

      if (next === target) {
        const path: PathStep[] = [];
        let cursor = target;
        while (cursor !== start) {
          const prev = parentStep.get(cursor);
          if (!prev) break;
          path.unshift(prev);
          cursor = prev.fromTicker;
        }
        return path;
      }

      if (hasEntry(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return null;
}

function classifySeverity(score: number): 'High' | 'Medium' | 'Low' {
  if (score >= 65) return 'High';
  if (score >= 38) return 'Medium';
  return 'Low';
}

function buildScenarioNote(
  originTicker: string,
  node: SupplyChainNode,
  scenario: 'disruption' | 'boom',
  viaTicker?: string,
): string {
  const hopPrefix = viaTicker ? `2nd-order via ${viaTicker}: ` : '';
  if (scenario === 'disruption') {
    if (node.role === 'Supplier') {
      return `${hopPrefix}Slowdown at ${originTicker} directly reduces procurement volumes (${node.exposure}).`;
    }
    if (node.role === 'Customer') {
      return `${hopPrefix}Delivery bottleneck at ${originTicker} delays downstream fulfillment (${node.exposure}).`;
    }
    return `${hopPrefix}Sector peer may capture spillover share or face shared input stress (${node.exposure}).`;
  }

  if (node.role === 'Supplier') {
    return `${hopPrefix}Capacity expansion at ${originTicker} lifts upstream order inflows (${node.exposure}).`;
  }
  if (node.role === 'Customer') {
    return `${hopPrefix}Higher output/throughput at ${originTicker} strengthens partner monetization (${node.exposure}).`;
  }
  return `${hopPrefix}Elevated sector momentum creates benchmark valuation read-through (${node.exposure}).`;
}

/**
 * Simulates Tier-1 and Tier-2 supply-chain ripple impact for a disruption
 * or demand surge originating at `ticker`.
 */
export function simulateShockPropagation(
  ticker: string,
  scenario: 'disruption' | 'boom',
  directory: IndianStock[] = INDIAN_STOCKS,
): RippleImpactItem[] {
  const byDir = new Map<string, IndianStock>(
    directory.map((s) => [s.ticker.trim().toUpperCase(), s]),
  );
  const originTicker = ticker.trim().toUpperCase();
  const originStock = byDir.get(originTicker) ?? getStockByTicker(originTicker);
  const byTicker = new Map<string, RippleImpactItem>();

  // Tier 1: Direct links from origin
  for (const node of originStock.supplyChain) {
    const targetTicker = node.ticker.trim().toUpperCase();
    if (targetTicker === originTicker) continue;

    const baseScore = Math.round(node.weight * 100);
    const scenarioMultiplier =
      scenario === 'disruption'
        ? node.role === 'Peer'
          ? 0.85
          : 1.0
        : node.role === 'Supplier'
        ? 1.05
        : 0.95;
    const impactScore = Math.min(99, Math.max(15, Math.round(baseScore * scenarioMultiplier)));

    byTicker.set(targetTicker, {
      ticker: targetTicker,
      name: node.name,
      tier: 1,
      role: node.role,
      exposure: node.exposure,
      impactScore,
      severity: classifySeverity(impactScore),
      note: buildScenarioNote(originTicker, node, scenario),
    });
  }

  // Tier 2: Indirect contagion through Tier-1 companies present in directory
  for (const tier1Node of originStock.supplyChain) {
    const hopTicker = tier1Node.ticker.trim().toUpperCase();
    const hopStock =
      byDir.get(hopTicker) ?? (hasStock(hopTicker) ? getStockByTicker(hopTicker) : null);
    if (!hopStock) continue;
    for (const tier2Node of hopStock.supplyChain) {
      const targetTicker = tier2Node.ticker.trim().toUpperCase();
      if (targetTicker === originTicker || byTicker.has(targetTicker)) continue;

      const compounded = Math.round(tier1Node.weight * tier2Node.weight * 100 * 0.82);
      const impactScore = Math.min(92, Math.max(12, compounded));

      byTicker.set(targetTicker, {
        ticker: targetTicker,
        name: tier2Node.name,
        tier: 2,
        role: tier2Node.role,
        viaTicker: hopTicker,
        exposure: tier2Node.exposure,
        impactScore,
        severity: classifySeverity(impactScore),
        note: buildScenarioNote(originTicker, tier2Node, scenario, hopTicker),
      });
    }
  }

  return Array.from(byTicker.values())
    .sort((a, b) => b.impactScore - a.impactScore || a.tier - b.tier)
    .slice(0, 10);
}

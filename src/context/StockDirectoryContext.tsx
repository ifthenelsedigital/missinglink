// src/context/StockDirectoryContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  INDIAN_STOCKS,
  IndianStock,
  SupplyChainNode,
} from '../data/indianStocks';
import {
  createDynamicStockRecord,
  loadDynamicNseDirectory,
} from '../services/stockDirectoryService';

export interface SupplyChainMeta {
  source: 'live_web' | 'firestore_cache' | 'curated';
  fetchedAt?: string;
  fetchedAtMs?: number;
}

interface StockDirectoryContextValue {
  stocks: IndianStock[];
  sectors: string[];
  loading: boolean;
  sourceLabel: string;
  supplyChainMeta: Record<string, SupplyChainMeta>;
  refreshDirectory: () => Promise<void>;
  getStock: (ticker: string) => IndianStock;
  hasStockInDirectory: (ticker: string) => boolean;
  setStockSupplyChain: (
    ticker: string,
    nodes: SupplyChainNode[],
    meta?: SupplyChainMeta,
  ) => void;
}

const StockDirectoryContext = createContext<StockDirectoryContextValue>({
  stocks: INDIAN_STOCKS,
  sectors: ['All'],
  loading: false,
  sourceLabel: 'Core NSE Leaders',
  supplyChainMeta: {},
  refreshDirectory: async () => {},
  getStock: (ticker: string) => createDynamicStockRecord(ticker),
  hasStockInDirectory: () => false,
  setStockSupplyChain: () => {},
});

export function StockDirectoryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [stocks, setStocks] = useState<IndianStock[]>(INDIAN_STOCKS);
  const [loading, setLoading] = useState<boolean>(true);
  const [sourceLabel, setSourceLabel] = useState<string>('NSE All Equities');
  const [supplyChainOverrides, setSupplyChainOverrides] = useState<
    Record<string, SupplyChainNode[]>
  >({});
  const [supplyChainMeta, setSupplyChainMeta] = useState<
    Record<string, SupplyChainMeta>
  >({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await loadDynamicNseDirectory();
      if (!cancelled) {
        setStocks(res.stocks);
        setSourceLabel(res.sourceLabel);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshDirectory = useCallback(async () => {
    setLoading(true);
    const res = await loadDynamicNseDirectory();
    setStocks(res.stocks);
    setSourceLabel(res.sourceLabel);
    setLoading(false);
  }, []);

  const mergedStocks = useMemo(() => {
    if (Object.keys(supplyChainOverrides).length === 0) return stocks;
    return stocks.map((s) => {
      const override = supplyChainOverrides[s.ticker.toUpperCase()];
      return override ? { ...s, supplyChain: override } : s;
    });
  }, [stocks, supplyChainOverrides]);

  const stockMap = useMemo(() => {
    const map = new Map<string, IndianStock>();
    for (const s of mergedStocks) {
      map.set(s.ticker.trim().toUpperCase(), s);
    }
    return map;
  }, [mergedStocks]);

  const sectors = useMemo(() => {
    const seen = new Set<string>(['All']);
    for (const s of mergedStocks) {
      if (s.sector) seen.add(s.sector);
    }
    return Array.from(seen);
  }, [mergedStocks]);

  const getStock = useCallback(
    (ticker: string): IndianStock => {
      const clean = ticker.trim().toUpperCase() || 'RELIANCE';
      return stockMap.get(clean) ?? createDynamicStockRecord(clean);
    },
    [stockMap],
  );

  const hasStockInDirectory = useCallback(
    (ticker: string): boolean => {
      const clean = ticker.trim().toUpperCase();
      return stockMap.has(clean);
    },
    [stockMap],
  );

  const setStockSupplyChain = useCallback(
    (ticker: string, nodes: SupplyChainNode[], meta?: SupplyChainMeta) => {
      const clean = ticker.trim().toUpperCase();
      setSupplyChainOverrides((prev) => ({ ...prev, [clean]: nodes }));
      setStocks((prev) => {
        if (prev.some((s) => s.ticker.toUpperCase() === clean)) {
          return prev;
        }
        return [
          { ...createDynamicStockRecord(clean), supplyChain: nodes },
          ...prev,
        ];
      });
      if (meta) {
        setSupplyChainMeta((prev) => ({ ...prev, [clean]: meta }));
      }
    },
    [],
  );

  const value = useMemo<StockDirectoryContextValue>(
    () => ({
      stocks: mergedStocks,
      sectors,
      loading,
      sourceLabel,
      supplyChainMeta,
      refreshDirectory,
      getStock,
      hasStockInDirectory,
      setStockSupplyChain,
    }),
    [
      mergedStocks,
      sectors,
      loading,
      sourceLabel,
      supplyChainMeta,
      refreshDirectory,
      getStock,
      hasStockInDirectory,
      setStockSupplyChain,
    ],
  );

  return (
    <StockDirectoryContext.Provider value={value}>
      {children}
    </StockDirectoryContext.Provider>
  );
}

export function useStockDirectory(): StockDirectoryContextValue {
  return useContext(StockDirectoryContext);
}

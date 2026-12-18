// src/context/PortfolioContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { firebaseDb } from '../config/firebase';
import { useAuth } from './AuthContext';

export type BrokerId = 'angelone' | 'zerodha' | 'groww' | 'upstox' | 'dhan';

export interface PortfolioHolding {
  ticker: string;
  quantity: number;
  avgPrice?: number;
}

export interface AlertPreferences {
  suppliers: boolean;
  customers: boolean;
  peers: boolean;
  minImpact: 'All' | 'High';
}

interface PersistedPortfolioState {
  holdings: PortfolioHolding[];
  preferredBroker: BrokerId;
  alertPreferences: AlertPreferences;
  dismissedAlertIds: string[];
}

const STORAGE_KEY = 'ml_portfolio_v1';

const DEFAULT_HOLDINGS: PortfolioHolding[] = [
  { ticker: 'TATAMOTORS', quantity: 25 },
  { ticker: 'RELIANCE', quantity: 10 },
  { ticker: 'HDFCBANK', quantity: 15 },
  { ticker: 'HAL', quantity: 5 },
];

const DEFAULT_ALERT_PREFS: AlertPreferences = {
  suppliers: true,
  customers: true,
  peers: true,
  minImpact: 'All',
};

const VALID_BROKERS = new Set<BrokerId>([
  'angelone',
  'zerodha',
  'groww',
  'upstox',
  'dhan',
]);

function normalizeBroker(raw: unknown): BrokerId {
  if (typeof raw === 'string' && VALID_BROKERS.has(raw as BrokerId)) {
    return raw as BrokerId;
  }
  return 'angelone';
}

function normalizeHoldings(raw: unknown): PortfolioHolding[] {
  if (!Array.isArray(raw)) return [];
  const byTicker = new Map<string, PortfolioHolding>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const ticker = String(obj.ticker ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9&-]/g, '');
    const quantity = Number(obj.quantity);
    if (!ticker || !Number.isFinite(quantity) || quantity <= 0) continue;
    const avgPriceRaw = Number(obj.avgPrice);
    const avgPrice =
      Number.isFinite(avgPriceRaw) && avgPriceRaw > 0
        ? Number(avgPriceRaw.toFixed(2))
        : undefined;
    byTicker.set(ticker, {
      ticker,
      quantity: Math.round(quantity * 100) / 100,
      ...(avgPrice !== undefined ? { avgPrice } : {}),
    });
  }
  return Array.from(byTicker.values());
}

function normalizePrefs(raw: unknown): AlertPreferences {
  if (!raw || typeof raw !== 'object') return DEFAULT_ALERT_PREFS;
  const obj = raw as Record<string, unknown>;
  return {
    suppliers: obj.suppliers !== false,
    customers: obj.customers !== false,
    peers: obj.peers !== false,
    minImpact: obj.minImpact === 'High' ? 'High' : 'All',
  };
}

function readLocalState(): PersistedPortfolioState {
  const fallback: PersistedPortfolioState = {
    holdings: DEFAULT_HOLDINGS,
    preferredBroker: 'angelone',
    alertPreferences: DEFAULT_ALERT_PREFS,
    dismissedAlertIds: [],
  };

  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const holdings = Array.isArray(parsed.holdings)
      ? normalizeHoldings(parsed.holdings)
      : DEFAULT_HOLDINGS;
    return {
      holdings,
      preferredBroker: normalizeBroker(parsed.preferredBroker),
      alertPreferences: normalizePrefs(parsed.alertPreferences),
      dismissedAlertIds: Array.isArray(parsed.dismissedAlertIds)
        ? parsed.dismissedAlertIds.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

function writeLocalState(state: PersistedPortfolioState) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

interface PortfolioContextValue {
  holdings: PortfolioHolding[];
  preferredBroker: BrokerId;
  alertPreferences: AlertPreferences;
  dismissedAlertIds: string[];
  upsertHolding: (ticker: string, quantity: number, avgPrice?: number) => void;
  removeHolding: (ticker: string) => void;
  importFromWatchlist: (watchlistTickers: string[]) => number;
  setPreferredBroker: (broker: BrokerId) => void;
  updateAlertPreferences: (patch: Partial<AlertPreferences>) => void;
  dismissAlert: (alertId: string) => void;
  clearDismissedAlerts: () => void;
}

const PortfolioContext = createContext<PortfolioContextValue>({
  holdings: DEFAULT_HOLDINGS,
  preferredBroker: 'angelone',
  alertPreferences: DEFAULT_ALERT_PREFS,
  dismissedAlertIds: [],
  upsertHolding: () => {},
  removeHolding: () => {},
  importFromWatchlist: () => 0,
  setPreferredBroker: () => {},
  updateAlertPreferences: () => {},
  dismissAlert: () => {},
  clearDismissedAlerts: () => {},
});

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [localState, setLocalState] = useState<PersistedPortfolioState>(() =>
    readLocalState(),
  );
  const [remoteState, setRemoteState] = useState<PersistedPortfolioState | null>(
    null,
  );
  const localStateRef = useRef<PersistedPortfolioState>(localState);

  useEffect(() => {
    localStateRef.current = localState;
  }, [localState]);

  useEffect(() => {
    if (!user || !firebaseDb) {
      return;
    }

    const userRef = doc(firebaseDb, 'users', user.uid);
    const unsub = onSnapshot(userRef, (snap) => {
      if (!snap.exists()) return;
      const d = snap.data() as Record<string, unknown>;
      const fallback = localStateRef.current;
      setRemoteState((prev) => ({
        holdings: Array.isArray(d.portfolio)
          ? normalizeHoldings(d.portfolio)
          : prev?.holdings ?? fallback.holdings,
        preferredBroker: d.preferredBroker
          ? normalizeBroker(d.preferredBroker)
          : prev?.preferredBroker ?? fallback.preferredBroker,
        alertPreferences: d.alertPreferences
          ? normalizePrefs(d.alertPreferences)
          : prev?.alertPreferences ?? fallback.alertPreferences,
        dismissedAlertIds: Array.isArray(d.dismissedAlertIds)
          ? d.dismissedAlertIds.filter((x): x is string => typeof x === 'string')
          : prev?.dismissedAlertIds ?? fallback.dismissedAlertIds,
      }));
    });

    return unsub;
  }, [user]);

  const activeState = useMemo(() => {
    if (user && firebaseDb && remoteState !== null) {
      return remoteState;
    }
    return localState;
  }, [user, remoteState, localState]);

  const persistState = useCallback(
    (next: PersistedPortfolioState) => {
      setLocalState(next);
      writeLocalState(next);

      if (user && firebaseDb) {
        setRemoteState(next);
        setDoc(
          doc(firebaseDb, 'users', user.uid),
          {
            portfolio: next.holdings,
            preferredBroker: next.preferredBroker,
            alertPreferences: next.alertPreferences,
            dismissedAlertIds: next.dismissedAlertIds.slice(-80),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        ).catch(() => {});
      }
    },
    [user],
  );

  const upsertHolding = useCallback(
    (ticker: string, quantity: number, avgPrice?: number) => {
      const clean = ticker
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9&-]/g, '');
      if (!clean || !Number.isFinite(quantity) || quantity <= 0) return;

      const normalizedQty = Math.round(quantity * 100) / 100;
      const cleanAvg =
        typeof avgPrice === 'number' && Number.isFinite(avgPrice) && avgPrice > 0
          ? Math.round(avgPrice * 100) / 100
          : undefined;

      const exists = activeState.holdings.some((h) => h.ticker === clean);
      const nextHoldings = exists
        ? activeState.holdings.map((h) =>
            h.ticker === clean
              ? {
                  ticker: clean,
                  quantity: normalizedQty,
                  ...(cleanAvg !== undefined ? { avgPrice: cleanAvg } : {}),
                }
              : h,
          )
        : [
            {
              ticker: clean,
              quantity: normalizedQty,
              ...(cleanAvg !== undefined ? { avgPrice: cleanAvg } : {}),
            },
            ...activeState.holdings,
          ];

      persistState({ ...activeState, holdings: nextHoldings });
    },
    [activeState, persistState],
  );

  const removeHolding = useCallback(
    (ticker: string) => {
      const clean = ticker.trim().toUpperCase();
      persistState({
        ...activeState,
        holdings: activeState.holdings.filter((h) => h.ticker !== clean),
      });
    },
    [activeState, persistState],
  );

  const importFromWatchlist = useCallback(
    (watchlistTickers: string[]): number => {
      const existing = new Set(activeState.holdings.map((h) => h.ticker));
      const added: PortfolioHolding[] = [];
      for (const tk of watchlistTickers) {
        const clean = tk.trim().toUpperCase();
        if (!clean || existing.has(clean)) continue;
        existing.add(clean);
        added.push({ ticker: clean, quantity: 10 });
      }
      if (added.length === 0) return 0;
      persistState({
        ...activeState,
        holdings: [...activeState.holdings, ...added],
      });
      return added.length;
    },
    [activeState, persistState],
  );

  const setPreferredBroker = useCallback(
    (broker: BrokerId) => {
      persistState({ ...activeState, preferredBroker: broker });
    },
    [activeState, persistState],
  );

  const updateAlertPreferences = useCallback(
    (patch: Partial<AlertPreferences>) => {
      persistState({
        ...activeState,
        alertPreferences: { ...activeState.alertPreferences, ...patch },
      });
    },
    [activeState, persistState],
  );

  const dismissAlert = useCallback(
    (alertId: string) => {
      if (activeState.dismissedAlertIds.includes(alertId)) return;
      persistState({
        ...activeState,
        dismissedAlertIds: [...activeState.dismissedAlertIds, alertId].slice(-80),
      });
    },
    [activeState, persistState],
  );

  const clearDismissedAlerts = useCallback(() => {
    persistState({ ...activeState, dismissedAlertIds: [] });
  }, [activeState, persistState]);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      holdings: activeState.holdings,
      preferredBroker: activeState.preferredBroker,
      alertPreferences: activeState.alertPreferences,
      dismissedAlertIds: activeState.dismissedAlertIds,
      upsertHolding,
      removeHolding,
      importFromWatchlist,
      setPreferredBroker,
      updateAlertPreferences,
      dismissAlert,
      clearDismissedAlerts,
    }),
    [
      activeState,
      upsertHolding,
      removeHolding,
      importFromWatchlist,
      setPreferredBroker,
      updateAlertPreferences,
      dismissAlert,
      clearDismissedAlerts,
    ],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  return useContext(PortfolioContext);
}

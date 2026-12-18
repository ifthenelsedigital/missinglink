// src/context/WatchlistContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { firebaseDb } from '../config/firebase';
import { useAuth } from './AuthContext';

const WATCHLIST_STORAGE_KEY = 'ml_watchlist_v1';

function readLocalWatchlist(): string[] {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is string => typeof t === 'string')
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function writeLocalWatchlist(tickers: string[]) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(tickers));
  } catch {
    // Ignore storage quota errors
  }
}

interface WatchlistContextValue {
  tickers: string[];
  toggle: (ticker: string) => void;
  remove: (ticker: string) => void;
  isWatchlisted: (ticker: string) => boolean;
}

const WatchlistContext = createContext<WatchlistContextValue>({
  tickers: [],
  toggle: () => {},
  remove: () => {},
  isWatchlisted: () => false,
});

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [localTickers, setLocalTickers] = useState<string[]>(() =>
    readLocalWatchlist(),
  );
  const [syncedTickers, setSyncedTickers] = useState<string[] | null>(null);

  useEffect(() => {
    if (!user || !firebaseDb) {
      return;
    }

    const userRef = doc(firebaseDb, 'users', user.uid);
    const unsub = onSnapshot(userRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.watchlist)) {
          setSyncedTickers(
            data.watchlist.filter((t): t is string => typeof t === 'string')
          );
        }
      }
    });

    return unsub;
  }, [user]);

  const tickers = useMemo(() => {
    if (user && firebaseDb && syncedTickers !== null) {
      return syncedTickers;
    }
    return localTickers;
  }, [user, syncedTickers, localTickers]);

  const persistTickers = useCallback(
    (next: string[]) => {
      setLocalTickers(next);
      writeLocalWatchlist(next);

      if (user && firebaseDb) {
        setSyncedTickers(next);
        setDoc(
          doc(firebaseDb, 'users', user.uid),
          {
            watchlist: next,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      }
    },
    [user]
  );

  const toggle = useCallback(
    (ticker: string) => {
      const normalized = ticker.trim().toUpperCase();
      const next = tickers.includes(normalized)
        ? tickers.filter((t) => t !== normalized)
        : [...tickers, normalized];
      persistTickers(next);
    },
    [tickers, persistTickers]
  );

  const remove = useCallback(
    (ticker: string) => {
      const normalized = ticker.trim().toUpperCase();
      persistTickers(tickers.filter((t) => t !== normalized));
    },
    [tickers, persistTickers]
  );

  const isWatchlisted = useCallback(
    (ticker: string) => tickers.includes(ticker.trim().toUpperCase()),
    [tickers]
  );

  const value = useMemo(
    () => ({ tickers, toggle, remove, isWatchlisted }),
    [tickers, toggle, remove, isWatchlisted]
  );

  return (
    <WatchlistContext.Provider value={value}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist(): WatchlistContextValue {
  return useContext(WatchlistContext);
}

// src/context/WatchlistContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { firebaseDb } from '../config/firebase';
import { useAuth } from './AuthContext';

const DEFAULT_TICKERS = ['RELIANCE', 'TATAMOTORS', 'HDFCBANK', 'HAL'];

interface WatchlistContextValue {
  tickers: string[];
  toggle: (ticker: string) => void;
  remove: (ticker: string) => void;
  isWatchlisted: (ticker: string) => boolean;
}

const WatchlistContext = createContext<WatchlistContextValue>({
  tickers: DEFAULT_TICKERS,
  toggle: () => {},
  remove: () => {},
  isWatchlisted: () => false,
});

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [localTickers, setLocalTickers] = useState<string[]>(DEFAULT_TICKERS);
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
      } else {
        setLocalTickers(next);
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

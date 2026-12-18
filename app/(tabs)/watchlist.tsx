// app/(tabs)/watchlist.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BROKER_LABELS, BrokerTradeSheet } from '../../src/components/BrokerTradeSheet';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { SolidGradientBadge } from '../../src/components/SolidGradientBadge';
import { StockLogo } from '../../src/components/StockLogo';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import { useAuth } from '../../src/context/AuthContext';
import { usePortfolio } from '../../src/context/PortfolioContext';
import { useStockDirectory } from '../../src/context/StockDirectoryContext';
import { useWatchlist } from '../../src/context/WatchlistContext';
import { fetchDynamicSupplyChain, isSplcCacheFresh } from '../../src/services/dynamicSupplyChain';
import {
  fetchFundamentalsBatch,
  formatPriceInr,
  formatSignedPct,
  StockFundamentals,
} from '../../src/services/fundamentalsService';
import {
  fetchSupplyChainAlerts,
  SupplyChainAlert,
} from '../../src/services/supplyChainNewsService';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../../src/theme/typography';
import {
  computePortfolioExposure,
  simulatePortfolioShock,
} from '../../src/utils/portfolioExposureEngine';

type HubTab = 'portfolio' | 'alerts' | 'watchlist';

function formatInrCompact(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '₹0';
  if (val >= 1e7) return `₹${(val / 1e7).toFixed(2)} Cr`;
  if (val >= 1e5) return `₹${(val / 1e5).toFixed(2)} L`;
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function formatRelativeTime(ms: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() - ms) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function mergeQuotesIfChanged(
  prev: Record<string, StockFundamentals>,
  batch: Record<string, StockFundamentals>,
): Record<string, StockFundamentals> {
  let changed = false;
  for (const [k, v] of Object.entries(batch)) {
    const existing = prev[k];
    if (
      !existing ||
      existing.close !== v.close ||
      existing.changePercent !== v.changePercent ||
      existing.fetchedAtMs !== v.fetchedAtMs
    ) {
      changed = true;
      break;
    }
  }
  return changed ? { ...prev, ...batch } : prev;
}

export default function PortfolioHubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const type = useMemo(() => createTypography(colors), [colors]);

  const { tickers: watchlistTickers, remove: removeWatchlist } = useWatchlist();
  const {
    holdings,
    preferredBroker,
    alertPreferences,
    dismissedAlertIds,
    upsertHolding,
    removeHolding,
    importFromWatchlist,
    updateAlertPreferences,
    dismissAlert,
    clearDismissedAlerts,
  } = usePortfolio();
  const {
    stocks: directoryStocks,
    getStock,
    setStockSupplyChain,
    supplyChainMeta,
  } = useStockDirectory();

  const paramTab: HubTab | null =
    params.tab === 'alerts' ||
    params.tab === 'watchlist' ||
    params.tab === 'portfolio'
      ? params.tab
      : null;

  const [tabState, setTabState] = useState<{
    forParam: HubTab | null;
    tab: HubTab;
  }>({ forParam: paramTab, tab: paramTab ?? 'portfolio' });
  const activeTab: HubTab =
    tabState.forParam === paramTab ? tabState.tab : (paramTab ?? 'portfolio');

  const selectTab = (next: HubTab) => {
    setTabState({ forParam: paramTab, tab: next });
    router.setParams({ tab: next });
  };

  // Live quotes state for holdings, watchlist, and linked supply-chain partners
  const [quotesByTicker, setQuotesByTicker] = useState<
    Record<string, StockFundamentals>
  >({});
  const [quotesVersion, setQuotesVersion] = useState(0);
  const [quotesLoading, setQuotesLoading] = useState(false);

  const quotesByTickerRef = useRef(quotesByTicker);
  const directoryStocksRef = useRef(directoryStocks);

  useEffect(() => {
    quotesByTickerRef.current = quotesByTicker;
  }, [quotesByTicker]);

  useEffect(() => {
    directoryStocksRef.current = directoryStocks;
  }, [directoryStocks]);

  // Supply-chain alerts state
  const [alerts, setAlerts] = useState<SupplyChainAlert[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);

  // What-If simulator state
  const [shockQuery, setShockQuery] = useState('');
  const [selectedShockTicker, setSelectedShockTicker] = useState<string>('');
  const [shockScenario, setShockScenario] = useState<'disruption' | 'boom'>(
    'disruption',
  );

  // Add / Edit holding modal state
  const [holdingModalOpen, setHoldingModalOpen] = useState(false);
  const [holdingSearch, setHoldingSearch] = useState('');
  const [draftTicker, setDraftTicker] = useState('');
  const [draftQty, setDraftQty] = useState('10');
  const [draftAvgPrice, setDraftAvgPrice] = useState('');

  // Broker handoff modal state
  const [tradeTicker, setTradeTicker] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const hydratedTickersRef = useRef<Set<string>>(new Set());

  // 1) Silently ensure holdings have fresh SPLC links from Firestore / Gemini
  useEffect(() => {
    let cancelled = false;
    const toHydrate = holdings.slice(0, 8);
    (async () => {
      for (const h of toHydrate) {
        const tk = h.ticker.trim().toUpperCase();
        if (hydratedTickersRef.current.has(tk)) continue;
        const meta = supplyChainMeta[tk];
        const alreadyFresh =
          (meta?.source === 'live_web' || meta?.source === 'firestore_cache') &&
          isSplcCacheFresh(meta?.fetchedAtMs);
        if (alreadyFresh) {
          hydratedTickersRef.current.add(tk);
          continue;
        }
        hydratedTickersRef.current.add(tk);
        const s = getStock(tk);
        const res = await fetchDynamicSupplyChain(
          {
            ticker: s.ticker,
            name: s.name,
            sector: s.sector,
            industry: s.industry,
          },
          false,
        );
        if (!cancelled && res.ok && res.nodes.length > 0) {
          setStockSupplyChain(s.ticker, res.nodes, {
            source: res.source === 'fallback' ? 'curated' : res.source,
            fetchedAtMs: res.fetchedAtMs,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [holdings, getStock, setStockSupplyChain, supplyChainMeta]);

  // 2) Compute live portfolio exposure & shared supplier concentration
  const exposureReport = useMemo(
    () => computePortfolioExposure(holdings, quotesByTicker, directoryStocks),
    [holdings, quotesByTicker, directoryStocks],
  );

  // Pick a smart default What-If ticker from the top shared dependency
  const effectiveShockTicker = useMemo(() => {
    if (selectedShockTicker) return selectedShockTicker;
    const firstDep = exposureReport.sharedDependencies[0]?.ticker;
    if (firstDep) return firstDep;
    return holdings[0]?.ticker ?? '';
  }, [selectedShockTicker, exposureReport.sharedDependencies, holdings]);

  const quotesTickerKey = useMemo(() => {
    const set = new Set<string>();
    for (const h of holdings) {
      const tk = h.ticker.trim().toUpperCase();
      if (!tk) continue;
      set.add(tk);
      const s = getStock(tk);
      for (const n of s.supplyChain.slice(0, 6)) {
        set.add(n.ticker.trim().toUpperCase());
      }
    }
    for (const w of watchlistTickers) {
      const clean = w.trim().toUpperCase();
      if (clean) set.add(clean);
    }
    return Array.from(set).sort().join(',');
  }, [holdings, watchlistTickers, getStock]);

  const holdingsKey = useMemo(
    () =>
      holdings
        .map((h) => `${h.ticker}:${getStock(h.ticker).supplyChain.length}`)
        .join(','),
    [holdings, getStock],
  );

  // 3) Batch-fetch live prices for holdings + watchlist + top supply-chain partners
  const refreshQuotes = useCallback(async () => {
    const tickerSet = new Set<string>(
      quotesTickerKey ? quotesTickerKey.split(',').filter(Boolean) : [],
    );
    if (effectiveShockTicker) tickerSet.add(effectiveShockTicker);

    const items = Array.from(tickerSet).map((tk) => {
      const s = getStock(tk);
      return { ticker: s.ticker, tvSymbol: s.tvSymbol };
    });
    if (items.length === 0) return;

    setQuotesLoading(true);
    const batch = await fetchFundamentalsBatch(items, true);
    let didChange = false;
    setQuotesByTicker((prev) => {
      const next = mergeQuotesIfChanged(prev, batch);
      didChange = next !== prev;
      return next;
    });
    if (didChange) setQuotesVersion((v) => v + 1);
    setQuotesLoading(false);
  }, [quotesTickerKey, effectiveShockTicker, getStock]);

  useEffect(() => {
    if (!quotesTickerKey) return;
    let cancelled = false;
    const items = quotesTickerKey
      .split(',')
      .filter(Boolean)
      .map((tk) => {
        const s = getStock(tk);
        return { ticker: s.ticker, tvSymbol: s.tvSymbol };
      });
    if (items.length === 0) return;

    fetchFundamentalsBatch(items).then((batch) => {
      if (cancelled) return;
      let didChange = false;
      setQuotesByTicker((prev) => {
        const next = mergeQuotesIfChanged(prev, batch);
        didChange = next !== prev;
        return next;
      });
      if (didChange) setQuotesVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [quotesTickerKey, getStock]);

  // 4) Load live supply-chain alerts (news + partner intraday moves)
  const loadAlerts = useCallback(async () => {
    if (holdings.length === 0) {
      setAlerts([]);
      return;
    }
    setAlertsLoading(true);
    const res = await fetchSupplyChainAlerts({
      holdings,
      directory: directoryStocksRef.current,
      quotesByTicker: quotesByTickerRef.current,
      preferences: alertPreferences,
    });
    setAlerts(res);
    setAlertsLoading(false);
  }, [holdings, alertPreferences]);

  useEffect(() => {
    if (!holdingsKey) return;
    let cancelled = false;
    fetchSupplyChainAlerts({
      holdings,
      directory: directoryStocksRef.current,
      quotesByTicker: quotesByTickerRef.current,
      preferences: alertPreferences,
    }).then((res) => {
      if (!cancelled) setAlerts(res);
    });
    return () => {
      cancelled = true;
    };
  }, [holdingsKey, holdings, alertPreferences, quotesVersion]);

  const visibleAlerts = useMemo(
    () => alerts.filter((a) => !dismissedAlertIds.includes(a.id)),
    [alerts, dismissedAlertIds],
  );

  // 5) Compute What-If simulation report
  const shockSimulation = useMemo(
    () =>
      simulatePortfolioShock(
        effectiveShockTicker,
        shockScenario,
        holdings,
        quotesByTicker,
        directoryStocks,
      ),
    [
      effectiveShockTicker,
      shockScenario,
      holdings,
      quotesByTicker,
      directoryStocks,
    ],
  );

  // Quick-pick chips for What-If simulator
  const shockQuickPicks = useMemo(() => {
    const out: string[] = [];
    for (const dep of exposureReport.sharedDependencies) {
      if (!out.includes(dep.ticker)) out.push(dep.ticker);
      if (out.length >= 6) break;
    }
    for (const fallbackTk of ['TATASTEEL', 'ONGC', 'TCS', 'BHARTIARTL', 'RELIANCE']) {
      if (out.length >= 6) break;
      if (!out.includes(fallbackTk)) out.push(fallbackTk);
    }
    return out;
  }, [exposureReport.sharedDependencies]);

  const shockSuggestions = useMemo(() => {
    const q = shockQuery.trim().toLowerCase();
    if (q.length < 1) return [];
    return directoryStocks
      .filter(
        (s) =>
          s.ticker.toLowerCase().includes(q) || s.name.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [shockQuery, directoryStocks]);

  const holdingSearchSuggestions = useMemo(() => {
    const q = holdingSearch.trim().toLowerCase();
    if (!q) return directoryStocks.slice(0, 12);
    return directoryStocks
      .filter(
        (s) =>
          s.ticker.toLowerCase().includes(q) || s.name.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [holdingSearch, directoryStocks]);

  const watchlistStocks = useMemo(
    () => watchlistTickers.map(getStock),
    [watchlistTickers, getStock],
  );

  const openAddHoldingModal = (prefillTicker?: string) => {
    if (prefillTicker) {
      const clean = prefillTicker.trim().toUpperCase();
      const existing = holdings.find((h) => h.ticker === clean);
      setDraftTicker(clean);
      setHoldingSearch(clean);
      setDraftQty(existing ? String(existing.quantity) : '10');
      setDraftAvgPrice(existing?.avgPrice ? String(existing.avgPrice) : '');
    } else {
      setDraftTicker('');
      setHoldingSearch('');
      setDraftQty('10');
      setDraftAvgPrice('');
    }
    setHoldingModalOpen(true);
  };

  const handleSaveHolding = () => {
    const targetTk = (
      draftTicker ||
      holdingSearchSuggestions[0]?.ticker ||
      holdingSearch
    )
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9&-]/g, '');
    const qty = Number(draftQty);
    const avg = Number(draftAvgPrice);
    if (!targetTk || !Number.isFinite(qty) || qty <= 0) return;
    upsertHolding(
      targetTk,
      qty,
      Number.isFinite(avg) && avg > 0 ? avg : undefined,
    );
    setHoldingModalOpen(false);
    setToastMsg(`Saved ${qty} shares of ${targetTk} to portfolio.`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleImportWatchlist = () => {
    const count = importFromWatchlist(watchlistTickers);
    setToastMsg(
      count > 0
        ? `Imported ${count} stocks from your watchlist.`
        : 'All watchlist stocks are already in your portfolio.',
    );
    setTimeout(() => setToastMsg(null), 3000);
  };

  const activeBtnText = isDark ? '#041918' : '#FFFFFF';
  const tradeStock = tradeTicker ? getStock(tradeTicker) : getStock('RELIANCE');

  const riskBadgeColor = (level: 'High' | 'Moderate' | 'Medium' | 'Low') => {
    if (level === 'High') return colors.negative;
    if (level === 'Moderate' || level === 'Medium') return colors.warning;
    return colors.positive;
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <ResponsiveContainer>
          <View style={styles.headerRow}>
            <View>
              <Text style={type.headlineMedium}>Portfolio &amp; Alerts</Text>
              <Text style={[type.bodySmall, { fontSize: 11 }]}>
                Supply-Chain Exposure · What-If Stress Test · Watchlist
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => {
                  void refreshQuotes();
                  void loadAlerts();
                }}
                style={[
                  styles.refreshBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                {quotesLoading || alertsLoading ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <Ionicons name="refresh" size={16} color={colors.accent} />
                )}
              </Pressable>
              <ThemeToggleButton compact />
            </View>
          </View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer>
          <View style={styles.listWrap}>
            {/* Cloud Sync Status Banner */}
            <Pressable
              onPress={() => !user && router.push('/auth')}
              style={[
                styles.syncBanner,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name={user ? 'cloud-done-outline' : 'person-add-outline'}
                size={16}
                color={user ? colors.positive : colors.accent}
              />
              <Text style={[type.bodySmall, { flex: 1 }]}>
                {user
                  ? preferredBroker
                    ? `Synced with Cloud Firestore · Default broker: ${BROKER_LABELS[preferredBroker]}`
                    : 'Synced with Cloud Firestore'
                  : preferredBroker
                  ? `Local mode · Sign in to sync portfolio, alerts & ${BROKER_LABELS[preferredBroker]} preference`
                  : 'Local mode · Sign in to sync portfolio, watchlist & alerts'}
              </Text>
              {!user && (
                <Text style={[type.labelSmall, { color: colors.accent }]}>
                  Sign in →
                </Text>
              )}
            </Pressable>

            {toastMsg && (
              <View
                style={[
                  styles.toastBanner,
                  {
                    backgroundColor: colors.accentMuted,
                    borderColor: colors.borderHighlight,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={colors.accent}
                />
                <Text style={[type.bodySmall, { color: colors.accent, flex: 1 }]}>
                  {toastMsg}
                </Text>
              </View>
            )}

            {/* 3-Tab Switcher */}
            <View
              style={[
                styles.tabWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {(
                [
                  { id: 'portfolio', label: `Portfolio & Risk (${holdings.length})` },
                  { id: 'alerts', label: `Alerts (${visibleAlerts.length})` },
                  { id: 'watchlist', label: `Watchlist (${watchlistStocks.length})` },
                ] as const
              ).map((tabItem) => {
                const active = activeTab === tabItem.id;
                return (
                  <Pressable
                    key={tabItem.id}
                    onPress={() => selectTab(tabItem.id)}
                    style={[
                      styles.tabBtn,
                      active && { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text
                      style={[
                        type.labelSmall,
                        {
                          color: active ? activeBtnText : colors.textSecondary,
                          fontFamily: FontFamily.bold,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {tabItem.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* ================= TAB 1: PORTFOLIO & EXPOSURE ================= */}
            {activeTab === 'portfolio' && (
              <View style={styles.sectionGap}>
                {/* Summary Card */}
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.summaryTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[type.labelSmall, { color: colors.textMuted }]}>
                        LIVE PORTFOLIO VALUE
                      </Text>
                      <Text style={[styles.totalValText, { color: colors.textPrimary }]}>
                        {exposureReport.totalValueInr > 0
                          ? formatInrCompact(exposureReport.totalValueInr)
                          : `${holdings.length} Holdings`}
                      </Text>
                      {exposureReport.totalValueInr > 0 && (
                        <Text
                          style={[
                            type.labelSmall,
                            {
                              color:
                                exposureReport.dayChangePct >= 0
                                  ? colors.positive
                                  : colors.negative,
                              marginTop: 2,
                            },
                          ]}
                        >
                          1D {formatSignedPct(exposureReport.dayChangePct)} (
                          {exposureReport.dayChangeInr >= 0 ? '+' : ''}
                          {formatInrCompact(Math.abs(exposureReport.dayChangeInr))})
                        </Text>
                      )}
                    </View>

                    <SolidGradientBadge
                      label={`${exposureReport.concentrationLevel} Concentration`}
                      variant={exposureReport.concentrationLevel}
                    />
                  </View>

                  <Text
                    style={[
                      type.bodySmall,
                      { color: colors.textSecondary, marginTop: 10 },
                    ]}
                  >
                    {exposureReport.headlineSummary}
                  </Text>

                  <View style={styles.summaryActionRow}>
                    <Pressable
                      onPress={() => openAddHoldingModal()}
                      style={[
                        styles.primaryBtn,
                        { backgroundColor: colors.accent },
                      ]}
                    >
                      <Ionicons name="add" size={16} color={activeBtnText} />
                      <Text style={[type.labelMedium, { color: activeBtnText, fontFamily: FontFamily.bold }]}>
                        Add Holding
                      </Text>
                    </Pressable>
                    {watchlistTickers.length > 0 && (
                      <Pressable
                        onPress={handleImportWatchlist}
                        style={[
                          styles.outlineBtn,
                          {
                            backgroundColor: colors.buttonSecondaryBg,
                            borderWidth: 0,
                          },
                        ]}
                      >
                        <Ionicons
                          name="download-outline"
                          size={15}
                          color={colors.buttonSecondaryText}
                        />
                        <Text
                          style={[
                            type.labelMedium,
                            { color: colors.buttonSecondaryText },
                          ]}
                        >
                          Import Watchlist
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>

                {/* Holdings List */}
                <Text style={type.sectionHeader}>
                  Holdings ({exposureReport.enrichedHoldings.length})
                </Text>
                {exposureReport.enrichedHoldings.length === 0 ? (
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        alignItems: 'center',
                        paddingVertical: 28,
                      },
                    ]}
                  >
                    <Ionicons
                      name="briefcase-outline"
                      size={32}
                      color={colors.accent}
                    />
                    <Text style={[type.labelLarge, { marginTop: 10 }]}>
                      No holdings added yet
                    </Text>
                    <Text
                      style={[
                        type.bodySmall,
                        { textAlign: 'center', marginTop: 4 },
                      ]}
                    >
                      Add NSE holdings or import from your watchlist to reveal shared supplier concentration and shock exposure.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.rowsGap}>
                    {exposureReport.enrichedHoldings.map((item) => {
                      const chgColor =
                        item.changePercent === null
                          ? colors.textMuted
                          : item.changePercent >= 0
                          ? colors.positive
                          : colors.negative;
                      return (
                        <View
                          key={item.stock.ticker}
                          style={[
                            styles.holdingCard,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Pressable
                            onPress={() => router.push(`/stock/${item.stock.ticker}`)}
                            style={styles.holdingTopRow}
                          >
                            <StockLogo
                              ticker={item.stock.ticker}
                              name={item.stock.name}
                              size={36}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text style={type.labelLarge} numberOfLines={1}>
                                {item.stock.name}
                              </Text>
                              <Text style={type.bodySmall} numberOfLines={1}>
                                {item.stock.ticker} · {item.holding.quantity} qty ·{' '}
                                {item.weightPct}% weight
                              </Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={type.labelLarge}>
                                {item.marketValueInr !== null
                                  ? formatInrCompact(item.marketValueInr)
                                  : 'Live...'}
                              </Text>
                              <Text style={[type.labelSmall, { color: chgColor }]}>
                                {formatPriceInr(item.livePrice)}{' '}
                                {item.changePercent !== null
                                  ? `(${formatSignedPct(item.changePercent)})`
                                  : ''}
                              </Text>
                            </View>
                          </Pressable>

                          <View style={styles.holdingBtnRow}>
                            <Pressable
                              onPress={() =>
                                router.push(`/links?ticker=${item.stock.ticker}`)
                              }
                              style={[
                                styles.miniActionBtn,
                                {
                                  backgroundColor: colors.buttonNeutralBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Ionicons
                                name="git-network-outline"
                                size={13}
                                color={colors.buttonNeutralText}
                              />
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.buttonNeutralText },
                                ]}
                              >
                                SPLC ({item.stock.supplyChain.length})
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => setTradeTicker(item.stock.ticker)}
                              style={[
                                styles.miniActionBtn,
                                {
                                  backgroundColor: colors.buttonSecondaryBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Ionicons
                                name="swap-horizontal"
                                size={13}
                                color={colors.buttonSecondaryText}
                              />
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.buttonSecondaryText },
                                ]}
                              >
                                {preferredBroker
                                  ? BROKER_LABELS[preferredBroker]
                                  : 'Trade'}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => openAddHoldingModal(item.stock.ticker)}
                              style={[
                                styles.miniActionBtn,
                                {
                                  backgroundColor: colors.buttonNeutralBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Ionicons
                                name="create-outline"
                                size={13}
                                color={colors.buttonNeutralText}
                              />
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.buttonNeutralText },
                                ]}
                              >
                                Edit
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => removeHolding(item.stock.ticker)}
                              style={styles.iconAction}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={15}
                                color={colors.textMuted}
                              />
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Shared Supplier & Customer Concentration */}
                {exposureReport.sharedDependencies.length > 0 && (
                  <>
                    <Text style={[type.sectionHeader, { marginTop: 4 }]}>
                      Shared Supply-Chain Exposure
                    </Text>
                    <View
                      style={[
                        styles.card,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[type.bodySmall, { color: colors.textSecondary }]}>
                        External suppliers, customers, and sector peers linked across multiple holdings in your portfolio:
                      </Text>

                      <View style={styles.rowsGap}>
                        {exposureReport.sharedDependencies.slice(0, 6).map((dep) => {
                          const rColor = riskBadgeColor(dep.riskLevel);
                          const holdingNames = dep.exposedHoldings
                            .map((e) => `${e.holdingTicker} (${e.role})`)
                            .join(', ');
                          return (
                            <View
                              key={dep.ticker}
                              style={[
                                styles.depRow,
                                {
                                  backgroundColor: colors.surfaceElevated,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <StockLogo ticker={dep.ticker} name={dep.name} size={30} />
                              <View style={{ flex: 1, minWidth: 0 }}>
                                <View style={styles.depTitleRow}>
                                  <Text style={type.labelLarge} numberOfLines={1}>
                                    {dep.ticker}
                                  </Text>
                                  <Text
                                    style={[type.labelSmall, { color: rColor }]}
                                  >
                                    {dep.combinedPortfolioPct}% portfolio
                                  </Text>
                                </View>
                                <Text style={type.bodySmall} numberOfLines={1}>
                                  {holdingNames}
                                </Text>
                              </View>
                              <Pressable
                                onPress={() => {
                                  setSelectedShockTicker(dep.ticker);
                                  setShockScenario('disruption');
                                }}
                                style={[
                                  styles.simBtn,
                                  {
                                    backgroundColor: colors.buttonSecondaryBg,
                                    borderWidth: 0,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    type.labelSmall,
                                    { color: colors.buttonSecondaryText },
                                  ]}
                                >
                                  What-If
                                </Text>
                              </Pressable>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </>
                )}

                {/* Interactive "What-If" Supply Shock Simulator */}
                {holdings.length > 0 && (
                  <>
                    <Text style={[type.sectionHeader, { marginTop: 4 }]}>
                      &quot;What-If&quot; Portfolio Shock Simulator
                    </Text>
                    <View
                      style={[
                        styles.card,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Text style={[type.bodySmall, { color: colors.textSecondary }]}>
                        Ask: &quot;If {effectiveShockTicker} faces a bottleneck or demand surge, which of my holdings are exposed?&quot;
                      </Text>

                      {/* Search any NSE company as shock source */}
                      <View
                        style={[
                          styles.searchInputBox,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name="flash-outline"
                          size={15}
                          color={colors.accent}
                        />
                        <TextInput
                          value={shockQuery}
                          onChangeText={setShockQuery}
                          placeholder="Test any NSE supplier/stock (e.g. TATASTEEL, ONGC, BEL)..."
                          placeholderTextColor={colors.textMuted}
                          style={[
                            type.bodySmall,
                            { flex: 1, color: colors.textPrimary, paddingVertical: 0 },
                          ]}
                          autoCorrect={false}
                        />
                        {shockQuery.length > 0 && (
                          <Pressable onPress={() => setShockQuery('')}>
                            <Ionicons
                              name="close"
                              size={15}
                              color={colors.textMuted}
                            />
                          </Pressable>
                        )}
                      </View>

                      {shockSuggestions.length > 0 && (
                        <View style={styles.chipRow}>
                          {shockSuggestions.map((s) => (
                            <Pressable
                              key={`sugg-${s.ticker}`}
                              onPress={() => {
                                setSelectedShockTicker(s.ticker);
                                setShockQuery('');
                              }}
                              style={[
                                styles.pickChip,
                                {
                                  backgroundColor: colors.buttonSecondaryBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.buttonSecondaryText },
                                ]}
                              >
                                {s.ticker}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      )}

                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipRow}
                      >
                        {shockQuickPicks.map((tk) => {
                          const active = effectiveShockTicker === tk;
                          return (
                            <Pressable
                              key={`qp-${tk}`}
                              onPress={() => setSelectedShockTicker(tk)}
                              style={[
                                styles.pickChip,
                                {
                                  backgroundColor: active
                                    ? colors.accent
                                    : colors.surfaceElevated,
                                  borderColor: active ? colors.accent : colors.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  type.labelSmall,
                                  {
                                    color: active
                                      ? activeBtnText
                                      : colors.textSecondary,
                                  },
                                ]}
                              >
                                {tk}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>

                      {/* Scenario Toggle */}
                      <View style={styles.scenarioRow}>
                        {(
                          [
                            { id: 'disruption', label: 'Supplier / Plant Disruption' },
                            { id: 'boom', label: 'Demand / Order Surge' },
                          ] as const
                        ).map((sc) => {
                          const active = shockScenario === sc.id;
                          return (
                            <Pressable
                              key={sc.id}
                              onPress={() => setShockScenario(sc.id)}
                              style={[
                                styles.scenarioBtn,
                                {
                                  backgroundColor: active
                                    ? colors.accent
                                    : colors.surfaceElevated,
                                  borderColor: active ? colors.accent : colors.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  type.labelSmall,
                                  {
                                    color: active
                                      ? activeBtnText
                                      : colors.textSecondary,
                                    fontFamily: FontFamily.bold,
                                  },
                                ]}
                              >
                                {sc.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      {/* Simulation Result Banner */}
                      <View
                        style={[
                          styles.simResultBanner,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor:
                              shockSimulation.affectedHoldings.length > 0
                                ? colors.warning
                                : colors.positive,
                          },
                        ]}
                      >
                        <Text style={type.labelLarge}>
                          {shockSimulation.affectedHoldings.length} of{' '}
                          {holdings.length} holdings exposed ({shockSimulation.totalPortfolioWeightExposedPct}% weight)
                        </Text>
                        <Text
                          style={[
                            type.bodySmall,
                            { color: colors.textSecondary, marginTop: 2 },
                          ]}
                        >
                          {shockSimulation.totalValueExposedInr > 0
                            ? `${formatInrCompact(shockSimulation.totalValueExposedInr)} at risk / impacted if ${shockSimulation.shockName} shifts.`
                            : `${shockSimulation.unaffectedHoldings.length} holdings appear insulated from ${shockSimulation.shockTicker}.`}
                        </Text>
                      </View>

                      {shockSimulation.affectedHoldings.length > 0 && (
                        <View style={styles.rowsGap}>
                          {shockSimulation.affectedHoldings.map((item) => {
                            const sCol = riskBadgeColor(item.severity);
                            return (
                              <View
                                key={`sim-${item.holdingTicker}`}
                                style={[
                                  styles.simItemCard,
                                  {
                                    backgroundColor: colors.surfaceElevated,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <View style={styles.depTitleRow}>
                                  <Text style={type.labelLarge}>
                                    {item.holdingTicker} · {item.holdingWeightPct}%
                                  </Text>
                                  <Text style={[type.labelSmall, { color: sCol }]}>
                                    Tier {item.tier} · {item.severity} ({item.impactScore}/100)
                                  </Text>
                                </View>
                                <Text
                                  style={[
                                    type.labelSmall,
                                    { color: colors.accent, marginTop: 3 },
                                  ]}
                                >
                                  {item.pathLabel}
                                </Text>
                                <Text
                                  style={[
                                    type.bodySmall,
                                    { color: colors.textSecondary, marginTop: 4 },
                                  ]}
                                >
                                  {item.impactNote}
                                </Text>
                                <View style={styles.simItemActions}>
                                  <Pressable
                                    onPress={() =>
                                      router.push(`/stock/${item.holdingTicker}`)
                                    }
                                    style={[
                                      styles.miniActionBtn,
                                      {
                                        backgroundColor: colors.buttonNeutralBg,
                                        borderWidth: 0,
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        type.labelSmall,
                                        { color: colors.buttonNeutralText },
                                      ]}
                                    >
                                      Inspect Stock
                                    </Text>
                                  </Pressable>
                                  <Pressable
                                    onPress={() => setTradeTicker(item.holdingTicker)}
                                    style={[
                                      styles.miniActionBtn,
                                      {
                                        backgroundColor: colors.buttonSecondaryBg,
                                        borderWidth: 0,
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        type.labelSmall,
                                        { color: colors.buttonSecondaryText },
                                      ]}
                                    >
                                      {preferredBroker
                                        ? `Trade on ${BROKER_LABELS[preferredBroker]}`
                                        : 'Buy / Sell'}
                                    </Text>
                                  </Pressable>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  </>
                )}
              </View>
            )}

            {/* ================= TAB 2: SUPPLY-CHAIN ALERTS ================= */}
            {activeTab === 'alerts' && (
              <View style={styles.sectionGap}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.depTitleRow}>
                    <Text style={type.labelLarge}>Alert Filters</Text>
                    <Pressable
                      onPress={loadAlerts}
                      disabled={alertsLoading}
                      style={[
                        styles.miniActionBtn,
                        {
                          backgroundColor: colors.buttonSecondaryBg,
                          borderWidth: 0,
                        },
                      ]}
                    >
                      <Ionicons
                        name="refresh"
                        size={12}
                        color={colors.buttonSecondaryText}
                      />
                      <Text
                        style={[
                          type.labelSmall,
                          { color: colors.buttonSecondaryText },
                        ]}
                      >
                        {alertsLoading ? 'Scanning...' : 'Scan Partners'}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={[styles.chipRow, { marginTop: 8 }]}>
                    {(
                      [
                        {
                          key: 'suppliers',
                          label: 'Suppliers',
                          active: alertPreferences.suppliers,
                          toggle: () =>
                            updateAlertPreferences({
                              suppliers: !alertPreferences.suppliers,
                            }),
                        },
                        {
                          key: 'customers',
                          label: 'Customers',
                          active: alertPreferences.customers,
                          toggle: () =>
                            updateAlertPreferences({
                              customers: !alertPreferences.customers,
                            }),
                        },
                        {
                          key: 'peers',
                          label: 'Peers',
                          active: alertPreferences.peers,
                          toggle: () =>
                            updateAlertPreferences({
                              peers: !alertPreferences.peers,
                            }),
                        },
                        {
                          key: 'high',
                          label: 'High Impact Only',
                          active: alertPreferences.minImpact === 'High',
                          toggle: () =>
                            updateAlertPreferences({
                              minImpact:
                                alertPreferences.minImpact === 'High'
                                  ? 'All'
                                  : 'High',
                            }),
                        },
                      ] as const
                    ).map((pref) => (
                      <Pressable
                        key={pref.key}
                        onPress={pref.toggle}
                        style={[
                          styles.pickChip,
                          {
                            backgroundColor: pref.active
                              ? colors.accent
                              : colors.surfaceElevated,
                            borderColor: pref.active
                              ? colors.accent
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            type.labelSmall,
                            {
                              color: pref.active
                                ? activeBtnText
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {pref.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {alertsLoading && visibleAlerts.length === 0 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', paddingVertical: 30 }]}>
                    <ActivityIndicator size="small" color={colors.accent} />
                    <Text style={[type.bodySmall, { marginTop: 8 }]}>
                      Scanning suppliers, customers, and news headlines for your holdings...
                    </Text>
                  </View>
                ) : visibleAlerts.length === 0 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', paddingVertical: 28 }]}>
                    <Ionicons
                      name="notifications-off-outline"
                      size={30}
                      color={colors.accent}
                    />
                    <Text style={[type.labelLarge, { marginTop: 10 }]}>
                      No active partner alerts right now
                    </Text>
                    <Text
                      style={[
                        type.bodySmall,
                        { textAlign: 'center', marginTop: 4 },
                      ]}
                    >
                      We monitor news headlines and &gt;= 2% intraday swings across suppliers and customers of your holdings.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.rowsGap}>
                    {visibleAlerts.map((alert) => {
                      const sevColor =
                        alert.severity === 'High'
                          ? colors.negative
                          : alert.severity === 'Medium'
                          ? colors.warning
                          : colors.accent;
                      const sentColor =
                        alert.sentiment === 'Risk'
                          ? colors.negative
                          : alert.sentiment === 'Catalyst'
                          ? colors.positive
                          : colors.textSecondary;

                      return (
                        <View
                          key={alert.id}
                          style={[
                            styles.alertCard,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.alertTopRow}>
                            <View
                              style={[
                                styles.riskPill,
                                {
                                  backgroundColor: `${sevColor}18`,
                                  borderColor: sevColor,
                                },
                              ]}
                            >
                              <Text style={[type.labelSmall, { color: sevColor }]}>
                                {alert.severity} · {alert.sentiment}
                              </Text>
                            </View>
                            <Text style={[type.bodySmall, { color: sentColor, fontSize: 11 }]}>
                              {alert.provider} · {formatRelativeTime(alert.publishedMs)}
                            </Text>
                          </View>

                          <Text style={[type.labelLarge, { marginTop: 8 }]}>
                            {alert.headline}
                          </Text>
                          <Text
                            style={[
                              type.bodySmall,
                              { color: colors.textSecondary, marginTop: 4 },
                            ]}
                          >
                            Trigger: {alert.triggerTicker} ({alert.triggerName}) · {alert.detail}
                          </Text>

                          <View style={styles.alertActionsRow}>
                            <Pressable
                              onPress={() => {
                                setSelectedShockTicker(alert.triggerTicker);
                                selectTab('portfolio');
                              }}
                              style={[
                                styles.miniActionBtn,
                                {
                                  backgroundColor: colors.buttonSecondaryBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Ionicons
                                name="flash-outline"
                                size={12}
                                color={colors.buttonSecondaryText}
                              />
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.buttonSecondaryText },
                                ]}
                              >
                                Simulate What-If
                              </Text>
                            </Pressable>

                            {alert.url && (
                              <Pressable
                                onPress={() => Linking.openURL(alert.url!)}
                                style={[
                                  styles.miniActionBtn,
                                  {
                                    backgroundColor: colors.buttonNeutralBg,
                                    borderWidth: 0,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name="open-outline"
                                  size={12}
                                  color={colors.buttonNeutralText}
                                />
                                <Text
                                  style={[
                                    type.labelSmall,
                                    { color: colors.buttonNeutralText },
                                  ]}
                                >
                                  Read Source
                                </Text>
                              </Pressable>
                            )}

                            <Pressable
                              onPress={() =>
                                setTradeTicker(
                                  alert.affectedHoldings[0]?.ticker ??
                                    alert.triggerTicker,
                                )
                              }
                              style={[
                                styles.miniActionBtn,
                                {
                                  backgroundColor: colors.buttonNeutralBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.buttonNeutralText },
                                ]}
                              >
                                Trade
                              </Text>
                            </Pressable>

                            <Pressable
                              onPress={() => dismissAlert(alert.id)}
                              style={{ paddingHorizontal: 6, paddingVertical: 4 }}
                            >
                              <Text style={[type.labelSmall, { color: colors.textMuted }]}>
                                Dismiss
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                {dismissedAlertIds.length > 0 && (
                  <Pressable
                    onPress={clearDismissedAlerts}
                    style={{ alignSelf: 'center', paddingVertical: 8 }}
                  >
                    <Text style={[type.labelSmall, { color: colors.accent }]}>
                      Restore {dismissedAlertIds.length} dismissed alerts
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* ================= TAB 3: SAVED WATCHLIST ================= */}
            {activeTab === 'watchlist' && (
              <>
                {watchlistStocks.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <View
                      style={[
                        styles.emptyCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name="bookmark-outline"
                        size={38}
                        color={colors.accent}
                      />
                      <Text style={[type.headlineSmall, { marginTop: 14 }]}>
                        Your watchlist is empty
                      </Text>
                      <Text
                        style={[
                          type.bodySmall,
                          { textAlign: 'center', marginTop: 6 },
                        ]}
                      >
                        Bookmark any NSE/BSE stock to track live quotes and jump directly to its supply chain.
                      </Text>
                      <Pressable
                        onPress={() => router.push('/')}
                        style={[
                          styles.browseBtn,
                          { backgroundColor: colors.accent },
                        ]}
                      >
                        <Text style={[type.labelLarge, { color: activeBtnText }]}>
                          Browse Indian Stocks
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.sortRow}>
                      <Text
                        style={[
                          type.bodySmall,
                          { fontFamily: FontFamily.semiBold },
                        ]}
                      >
                        {watchlistStocks.length} saved stocks
                      </Text>
                      <Text style={[type.bodySmall, { color: colors.textMuted }]}>
                        Live prices via NSE/BSE feed
                      </Text>
                    </View>

                    <View style={styles.rowsGap}>
                      {watchlistStocks.map((stock) => {
                        const q = quotesByTicker[stock.ticker];
                        const inPortfolio = holdings.some(
                          (h) => h.ticker === stock.ticker,
                        );
                        const chgColor =
                          q?.changePercent === null || q?.changePercent === undefined
                            ? colors.textMuted
                            : q.changePercent >= 0
                            ? colors.positive
                            : colors.negative;

                        return (
                          <View
                            key={stock.ticker}
                            style={[
                              styles.rowCard,
                              {
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <Pressable
                              onPress={() => router.push(`/stock/${stock.ticker}`)}
                              style={styles.watchlistMainTap}
                            >
                              <StockLogo
                                ticker={stock.ticker}
                                name={stock.name}
                                size={38}
                              />

                              <View style={styles.meta}>
                                <Text style={type.labelLarge} numberOfLines={1}>
                                  {stock.name}
                                </Text>
                                <Text style={type.bodySmall} numberOfLines={1}>
                                  {stock.ticker} ·{' '}
                                  {q?.close
                                    ? `${formatPriceInr(q.close)} `
                                    : `${stock.sector}`}
                                  {q?.changePercent !== null &&
                                  q?.changePercent !== undefined ? (
                                    <Text style={{ color: chgColor }}>
                                      ({formatSignedPct(q.changePercent)})
                                    </Text>
                                  ) : null}
                                </Text>
                              </View>
                            </Pressable>

                            {!inPortfolio && (
                              <Pressable
                                onPress={() => openAddHoldingModal(stock.ticker)}
                                style={[
                                  styles.quickPill,
                                  {
                                    backgroundColor: colors.buttonSecondaryBg,
                                    borderWidth: 0,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name="briefcase-outline"
                                  size={14}
                                  color={colors.buttonSecondaryText}
                                />
                              </Pressable>
                            )}

                            <Pressable
                              onPress={() =>
                                router.push(`/links?ticker=${stock.ticker}`)
                              }
                              style={[
                                styles.quickPill,
                                {
                                  backgroundColor: colors.buttonNeutralBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Ionicons
                                name="git-network-outline"
                                size={15}
                                color={colors.buttonNeutralText}
                              />
                            </Pressable>

                            <Pressable
                              onPress={() => setTradeTicker(stock.ticker)}
                              style={[
                                styles.quickPill,
                                {
                                  backgroundColor: colors.buttonNeutralBg,
                                  borderWidth: 0,
                                },
                              ]}
                            >
                              <Ionicons
                                name="swap-horizontal"
                                size={14}
                                color={colors.buttonNeutralText}
                              />
                            </Pressable>

                            <Pressable
                              onPress={() => removeWatchlist(stock.ticker)}
                              style={styles.iconAction}
                            >
                              <Ionicons
                                name="close"
                                size={18}
                                color={colors.textMuted}
                              />
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  </>
                )}
              </>
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>

      {/* Add / Edit Portfolio Holding Modal */}
      <Modal
        visible={holdingModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setHoldingModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.depTitleRow}>
              <Text style={type.headlineSmall}>Add / Edit Holding</Text>
              <Pressable onPress={() => setHoldingModalOpen(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={[type.labelSmall, { color: colors.textMuted, marginTop: 10 }]}>
              SEARCH NSE STOCK
            </Text>
            <View
              style={[
                styles.searchInputBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search" size={15} color={colors.textMuted} />
              <TextInput
                value={holdingSearch}
                onChangeText={(txt) => {
                  setHoldingSearch(txt);
                  setDraftTicker(txt.trim().toUpperCase());
                }}
                placeholder="Search symbol or company (e.g. HAL, ITC)..."
                placeholderTextColor={colors.textMuted}
                style={[
                  type.bodySmall,
                  { flex: 1, color: colors.textPrimary, paddingVertical: 0 },
                ]}
                autoCorrect={false}
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {holdingSearchSuggestions.map((s) => {
                const active = draftTicker === s.ticker;
                return (
                  <Pressable
                    key={`pick-${s.ticker}`}
                    onPress={() => {
                      setDraftTicker(s.ticker);
                      setHoldingSearch(s.ticker);
                    }}
                    style={[
                      styles.pickChip,
                      {
                        backgroundColor: active
                          ? colors.accent
                          : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.labelSmall,
                        { color: active ? activeBtnText : colors.textPrimary },
                      ]}
                    >
                      {s.ticker}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalFieldsRow}>
              <View style={{ flex: 1 }}>
                <Text style={[type.labelSmall, { color: colors.textMuted }]}>
                  QUANTITY (SHARES)
                </Text>
                <TextInput
                  value={draftQty}
                  onChangeText={setDraftQty}
                  keyboardType="numeric"
                  placeholder="10"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[type.labelSmall, { color: colors.textMuted }]}>
                  AVG BUY ₹ (OPTIONAL)
                </Text>
                <TextInput
                  value={draftAvgPrice}
                  onChangeText={setDraftAvgPrice}
                  keyboardType="numeric"
                  placeholder="Live price"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                />
              </View>
            </View>

            <Pressable
              onPress={handleSaveHolding}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.accent, marginTop: 14 },
              ]}
            >
              <Text
                style={[
                  type.labelLarge,
                  { color: activeBtnText, fontFamily: FontFamily.bold },
                ]}
              >
                Save Holding
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <BrokerTradeSheet
        visible={tradeTicker !== null}
        stock={tradeStock}
        onClose={() => setTradeTicker(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  listWrap: {
    padding: 16,
  },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  tabWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 9,
  },
  sectionGap: {
    gap: 14,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  totalValText: {
    fontFamily: FontFamily.numBold,
    fontSize: 24,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  riskPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  summaryActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    flexWrap: 'wrap',
  },
  primaryBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  outlineBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  rowsGap: {
    gap: 10,
    marginTop: 8,
  },
  holdingCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  holdingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  holdingBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  miniActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  depRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  depTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  simBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    marginTop: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  pickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  scenarioRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  scenarioBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  simResultBanner: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  simItemCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  simItemActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  alertCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  alertTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  alertActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 12,
  },
  emptyWrap: {
    paddingTop: 28,
    alignItems: 'center',
  },
  emptyCard: {
    width: '100%',
    maxWidth: 420,
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  browseBtn: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  watchlistMainTap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  quickPill: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAction: {
    padding: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 10, 10, 0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  modalFieldsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalInput: {
    marginTop: 6,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontFamily: FontFamily.numSemiBold,
    fontSize: 13,
  },
});

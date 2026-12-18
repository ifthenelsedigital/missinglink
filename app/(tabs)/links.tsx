// app/(tabs)/links.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BROKER_LABELS, BrokerTradeSheet } from '../../src/components/BrokerTradeSheet';
import { EdgeTrustBadgeRow } from '../../src/components/EdgeTrustBadgeRow';
import { FormattedAiText } from '../../src/components/FormattedAiText';
import { MissingLinkLogo } from '../../src/components/MissingLinkLogo';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { StockAiChatModal } from '../../src/components/StockAiChatModal';
import { StockLogo } from '../../src/components/StockLogo';
import { RoleFilter, SupplyChainGraph } from '../../src/components/SupplyChainGraph';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import { TradingViewSymbolOverview } from '../../src/components/TradingViewWidget';
import { usePortfolio } from '../../src/context/PortfolioContext';
import { useStockDirectory } from '../../src/context/StockDirectoryContext';
import { SupplyChainNode } from '../../src/data/indianStocks';
import {
  fetchDynamicSupplyChain,
  isSplcCacheFresh,
  WebSourceLink,
} from '../../src/services/dynamicSupplyChain';
import {
  fetchFundamentalsBatch,
  StockFundamentals,
} from '../../src/services/fundamentalsService';
import {
  GeminiResearchResult,
  generateStockResearchBrief,
  generateSupplyChainImpactAnalysis,
} from '../../src/services/geminiResearch';
import {
  EdgeFlagSummary,
  fetchEdgeFlagsForStock,
} from '../../src/services/splcTrustService';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../../src/theme/typography';
import { simulatePortfolioShock } from '../../src/utils/portfolioExposureEngine';
import {
  findMissingLinkPath,
  getSupplyChainSummary,
  simulateShockPropagation,
} from '../../src/utils/supplyChainEngine';

type SplcMode = 'graph' | 'path' | 'ripple';
const ROLES: RoleFilter[] = ['All', 'Supplier', 'Customer', 'Peer'];
const SPOTLIGHT_TICKERS = ['TATAMOTORS', 'RELIANCE', 'HAL', 'HDFCBANK'] as const;

export default function LinksScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ ticker?: string; mode?: string }>();
  const { colors, isDark } = useTheme();
  const type = useMemo(() => createTypography(colors), [colors]);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const { stocks, getStock, setStockSupplyChain, supplyChainMeta } =
    useStockDirectory();
  const { holdings, preferredBroker } = usePortfolio();

  const initialTicker =
    typeof params.ticker === 'string' && params.ticker.trim().length > 0
      ? params.ticker.trim().toUpperCase()
      : 'TATAMOTORS';

  const activeMode: SplcMode =
    params.mode === 'path' || params.mode === 'ripple' ? params.mode : 'graph';

  const [companyQuery, setCompanyQuery] = useState('');
  const [spotlightTicker, setSpotlightTicker] = useState<string>('TATAMOTORS');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [selectedNodeTicker, setSelectedNodeTicker] = useState<string | null>(null);
  const [inspectedTicker, setInspectedTicker] = useState<string | null>(null);
  const [tradeSheetOpen, setTradeSheetOpen] = useState(false);
  const [panelChatOpen, setPanelChatOpen] = useState(false);
  const [panelAiLoading, setPanelAiLoading] = useState(false);
  const [splcRefreshing, setSplcRefreshing] = useState(false);
  const [splcErrorsByTicker, setSplcErrorsByTicker] = useState<
    Record<string, string | null>
  >({});
  const [splcSourcesByTicker, setSplcSourcesByTicker] = useState<
    Record<string, WebSourceLink[]>
  >({});
  const [panelAiByTicker, setPanelAiByTicker] = useState<
    Record<string, GeminiResearchResult>
  >({});
  const [trail, setTrail] = useState<string[]>([initialTicker]);

  // Path Finder state
  const [pathSourceOverride, setPathSourceOverride] = useState<string | null>(null);
  const [pathTarget, setPathTarget] = useState<string>('ETERNAL');

  // Ripple AI state
  const [scenario, setScenario] = useState<'disruption' | 'boom'>('disruption');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiResults, setGeminiResults] = useState<
    Record<string, GeminiResearchResult>
  >({});
  const [edgeFlags, setEdgeFlags] = useState<Record<string, EdgeFlagSummary>>({});
  const [portfolioQuotes, setPortfolioQuotes] = useState<
    Record<string, StockFundamentals>
  >({});

  const stock = getStock(initialTicker);
  const summary = useMemo(() => getSupplyChainSummary(stock), [stock]);
  const spotlightStock = getStock(spotlightTicker);
  const spotlightSummary = useMemo(
    () => getSupplyChainSummary(spotlightStock),
    [spotlightStock],
  );

  const currentSplcError = splcErrorsByTicker[stock.ticker] ?? null;
  const currentSplcSources = splcSourcesByTicker[stock.ticker] ?? [];
  const currentSplcMeta = supplyChainMeta[stock.ticker];
  const isSplcHydrated =
    currentSplcMeta?.source === 'live_web' ||
    currentSplcMeta?.source === 'firestore_cache';
  const isAutoFetchingSplc = !isSplcHydrated && !currentSplcError;

  const spotlightMeta = supplyChainMeta[spotlightStock.ticker];
  const isSpotlightHydrated =
    spotlightMeta?.source === 'live_web' ||
    spotlightMeta?.source === 'firestore_cache';

  const {
    ticker: focalTicker,
    name: focalName,
    sector: focalSector,
    industry: focalIndustry,
  } = stock;
  const {
    ticker: spotTicker,
    name: spotName,
    sector: spotSector,
    industry: spotIndustry,
  } = spotlightStock;

  useEffect(() => {
    let cancelled = false;
    fetchEdgeFlagsForStock(focalTicker).then((flags) => {
      if (!cancelled) setEdgeFlags(flags);
    });
    return () => {
      cancelled = true;
    };
  }, [focalTicker]);

  useEffect(() => {
    if (activeMode !== 'ripple' || holdings.length === 0) return;
    let cancelled = false;
    const items = holdings.map((h) => {
      const s = getStock(h.ticker);
      return { ticker: s.ticker, tvSymbol: s.tvSymbol };
    });
    fetchFundamentalsBatch(items).then((res) => {
      if (!cancelled) setPortfolioQuotes(res);
    });
    return () => {
      cancelled = true;
    };
  }, [activeMode, holdings, getStock]);

  useEffect(() => {
    if (isSplcHydrated && isSplcCacheFresh(currentSplcMeta?.fetchedAtMs)) {
      return;
    }

    let cancelled = false;
    (async () => {
      const res = await fetchDynamicSupplyChain(
        {
          ticker: focalTicker,
          name: focalName,
          sector: focalSector,
          industry: focalIndustry,
        },
        false,
      );
      if (cancelled) return;
      if (res.ok && res.nodes.length > 0) {
        setStockSupplyChain(focalTicker, res.nodes, {
          source: res.source === 'fallback' ? 'curated' : res.source,
          fetchedAtMs: res.fetchedAtMs,
        });
        if (res.sources) {
          setSplcSourcesByTicker((prev) => ({
            ...prev,
            [focalTicker]: res.sources ?? [],
          }));
        }
        setSplcErrorsByTicker((prev) => ({ ...prev, [focalTicker]: null }));
      } else if (res.error) {
        setSplcErrorsByTicker((prev) => ({
          ...prev,
          [focalTicker]: res.error ?? 'Could not fetch live supply chain.',
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    focalTicker,
    focalName,
    focalSector,
    focalIndustry,
    isSplcHydrated,
    currentSplcMeta?.fetchedAtMs,
    setStockSupplyChain,
  ]);

  useEffect(() => {
    if (isSpotlightHydrated && isSplcCacheFresh(spotlightMeta?.fetchedAtMs)) {
      return;
    }

    let cancelled = false;
    (async () => {
      const res = await fetchDynamicSupplyChain(
        {
          ticker: spotTicker,
          name: spotName,
          sector: spotSector,
          industry: spotIndustry,
        },
        false,
      );
      if (cancelled) return;
      if (res.ok && res.nodes.length > 0) {
        setStockSupplyChain(spotTicker, res.nodes, {
          source: res.source === 'fallback' ? 'curated' : res.source,
          fetchedAtMs: res.fetchedAtMs,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    spotTicker,
    spotName,
    spotSector,
    spotIndustry,
    isSpotlightHydrated,
    spotlightMeta?.fetchedAtMs,
    setStockSupplyChain,
  ]);

  const filteredCompanies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    if (!q) return stocks.slice(0, 28);
    return stocks
      .filter(
        (s) =>
          s.ticker.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.sector.toLowerCase().includes(q),
      )
      .slice(0, 28);
  }, [companyQuery, stocks]);

  const graphReadyStocks = useMemo(
    () => stocks.filter((s) => s.supplyChain.length > 0 || s.ticker === stock.ticker),
    [stocks, stock.ticker],
  );

  const selectedNode = selectedNodeTicker
    ? stock.supplyChain.find((n) => n.ticker === selectedNodeTicker) ?? null
    : null;

  const inspectedStock = inspectedTicker ? getStock(inspectedTicker) : null;
  const inspectedLinkNode = inspectedStock
    ? stock.supplyChain.find((n) => n.ticker === inspectedStock.ticker) ?? null
    : null;
  const currentPanelAi = inspectedStock
    ? panelAiByTicker[inspectedStock.ticker] ?? null
    : null;

  const rankedNodes = useMemo(() => {
    if (!isSplcHydrated) return [];
    const base =
      roleFilter === 'All'
        ? stock.supplyChain
        : stock.supplyChain.filter((n) => n.role === roleFilter);
    return [...base].sort((a, b) => b.weight - a.weight);
  }, [isSplcHydrated, stock.supplyChain, roleFilter]);

  const effectiveSource = pathSourceOverride ?? stock.ticker;
  const effectiveTarget =
    pathTarget === effectiveSource
      ? effectiveSource === 'ETERNAL'
        ? 'RELIANCE'
        : 'ETERNAL'
      : pathTarget;

  const shortestPath = useMemo(
    () => findMissingLinkPath(effectiveSource, effectiveTarget, stocks),
    [effectiveSource, effectiveTarget, stocks],
  );

  const rippleItems = useMemo(
    () => simulateShockPropagation(stock.ticker, scenario, stocks),
    [stock.ticker, scenario, stocks],
  );

  const portfolioShock = useMemo(
    () =>
      simulatePortfolioShock(
        stock.ticker,
        scenario,
        holdings,
        portfolioQuotes,
        stocks,
      ),
    [stock.ticker, scenario, holdings, portfolioQuotes, stocks],
  );

  const geminiKey = `${stock.ticker}:${scenario}`;
  const currentGemini = geminiResults[geminiKey] ?? null;

  const focusStock = (ticker: string, pushTrail = true) => {
    const next = getStock(ticker);
    setRoleFilter('All');
    setSelectedNodeTicker(null);
    setInspectedTicker(null);
    setPathSourceOverride(null);
    if (pushTrail) {
      setTrail((prev) => {
        const existingIdx = prev.indexOf(next.ticker);
        if (existingIdx !== -1) {
          return prev.slice(0, existingIdx + 1);
        }
        return [...prev, next.ticker].slice(-6);
      });
    } else {
      setTrail([next.ticker]);
    }
    router.setParams({ ticker: next.ticker });
  };

  const handleRefreshLiveSplc = async () => {
    setSplcRefreshing(true);
    const res = await fetchDynamicSupplyChain(stock, true);
    if (res.ok && res.nodes.length > 0) {
      setStockSupplyChain(stock.ticker, res.nodes, {
        source: res.source === 'fallback' ? 'curated' : res.source,
        fetchedAtMs: res.fetchedAtMs,
      });
      if (res.sources) {
        setSplcSourcesByTicker((prev) => ({
          ...prev,
          [stock.ticker]: res.sources ?? [],
        }));
      }
      setSplcErrorsByTicker((prev) => ({ ...prev, [stock.ticker]: null }));
    } else if (res.error) {
      setSplcErrorsByTicker((prev) => ({
        ...prev,
        [stock.ticker]: res.error ?? 'Could not refresh live supply chain.',
      }));
    }
    setSplcRefreshing(false);
  };

  const setSplcMode = (nextMode: SplcMode) => {
    router.setParams({ mode: nextMode });
  };

  const handleSwapPathEnds = () => {
    const nextSource = effectiveTarget;
    const nextTarget = effectiveSource;
    setPathSourceOverride(nextSource);
    setPathTarget(nextTarget);
  };

  const handleRunPanelAi = async () => {
    if (!inspectedStock) return;
    setPanelAiLoading(true);
    const result = await generateStockResearchBrief(inspectedStock);
    setPanelAiByTicker((prev) => ({ ...prev, [inspectedStock.ticker]: result }));
    setPanelAiLoading(false);
  };

  const handleRunGeminiImpact = async () => {
    setGeminiLoading(true);
    const result = await generateSupplyChainImpactAnalysis(stock, scenario);
    setGeminiResults((prev) => ({ ...prev, [geminiKey]: result }));
    setGeminiLoading(false);
  };

  const roleColor = (role: SupplyChainNode['role']) => {
    if (role === 'Supplier') return colors.nodeSupplier;
    if (role === 'Customer') return colors.nodeCustomer;
    return colors.nodeCompetitor;
  };

  const severityColor = (severity: 'High' | 'Medium' | 'Low') => {
    if (severity === 'High') return colors.negative;
    if (severity === 'Medium') return colors.champagne;
    return colors.accent;
  };

  const activeBtnText = isDark ? '#041918' : '#FFFFFF';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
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
            <View style={styles.brandRow}>
              <MissingLinkLogo size={26} />
              <View>
                <Text style={type.headlineMedium}>SPLC Explorer</Text>
                <Text style={[type.bodySmall, { fontSize: 11 }]}>
                  Supply Chain Map · Path Finder · Shock Ripple
                </Text>
              </View>
            </View>
            <ThemeToggleButton compact />
          </View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer maxWidth={1320}>
          {/* Supply Chain Spotlight */}
          <View style={[styles.padH, { paddingTop: 14 }]}>
            <Text style={[type.sectionHeader, { marginBottom: 8 }]}>
              Supply Chain Spotlight
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.spotlightTabsRow}
          >
            {SPOTLIGHT_TICKERS.map((tk) => {
              const active = tk === spotlightTicker;
              return (
                <Pressable
                  key={`spot-${tk}`}
                  onPress={() => setSpotlightTicker(tk)}
                  style={[
                    styles.spotlightTabPill,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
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
                  >
                    {tk}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.padH}>
            <View
              style={[
                styles.spotlightCard,
                {
                  backgroundColor: isDark
                    ? colors.surfaceElevated
                    : colors.accentMuted,
                  borderColor: colors.borderHighlight,
                },
              ]}
            >
              <View
                style={[
                  styles.spotlightStripe,
                  { backgroundColor: colors.accent },
                ]}
              />
              <View style={styles.spotlightBody}>
                <View style={styles.spotlightHeader}>
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <Text style={type.headlineSmall}>
                      {spotlightStock.name} Web
                    </Text>
                    <Text style={[type.bodySmall, { marginTop: 3 }]}>
                      {spotlightSummary.supplierCount} Suppliers ·{' '}
                      {spotlightSummary.customerCount} Customers ·{' '}
                      {spotlightSummary.peerCount} Peers
                    </Text>
                  </View>
                  <View style={styles.spotlightBtnRow}>
                    <Pressable
                      onPress={() => focusStock(spotlightStock.ticker, true)}
                      style={[
                        styles.spotlightPrimaryBtn,
                        { backgroundColor: colors.accent },
                      ]}
                    >
                      <Ionicons
                        name="locate-outline"
                        size={14}
                        color={activeBtnText}
                      />
                      <Text
                        style={[
                          styles.spotlightBtnText,
                          { color: activeBtnText },
                        ]}
                      >
                        Load Graph
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        router.setParams({
                          ticker: spotlightStock.ticker,
                          mode: 'path',
                        })
                      }
                      style={[
                        styles.spotlightOutlineBtn,
                        {
                          backgroundColor: colors.buttonNeutralBg,
                          borderWidth: 0,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.spotlightBtnText,
                          { color: colors.buttonNeutralText },
                        ]}
                      >
                        Find Link
                      </Text>
                    </Pressable>
                  </View>
                </View>
                <View style={styles.spotlightPillsWrap}>
                  {!isSpotlightHydrated ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <ActivityIndicator size="small" color={colors.accent} />
                      <Text style={[type.bodySmall, { color: colors.textSecondary }]}>
                        Loading live SPLC...
                      </Text>
                    </View>
                  ) : (
                    spotlightStock.supplyChain.slice(0, 5).map((node) => (
                      <Pressable
                        key={`spnode-${node.ticker}`}
                        onPress={() => {
                          setSelectedNodeTicker(node.ticker);
                          setInspectedTicker(node.ticker);
                        }}
                        style={[
                          styles.miniNodePill,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.miniDot,
                            { backgroundColor: roleColor(node.role) },
                          ]}
                        />
                        <Text
                          style={[
                            type.labelSmall,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {node.ticker} · {node.role}
                        </Text>
                      </Pressable>
                    ))
                  )}
                </View>
              </View>
            </View>
          </View>

          {/* Quick Filter + Focal Company Selector */}
          <View style={[styles.padH, { paddingTop: 12 }]}>
            <View
              style={[
                styles.quickFilterBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search" size={15} color={colors.textMuted} />
              <TextInput
                value={companyQuery}
                onChangeText={setCompanyQuery}
                placeholder={`Jump to any of ${stocks.length}+ companies (e.g. ETERNAL, TITAN, TRENT)...`}
                placeholderTextColor={colors.textMuted}
                style={[type.bodySmall, styles.quickFilterInput, { color: colors.textPrimary }]}
                autoCorrect={false}
              />
              {companyQuery.length > 0 && (
                <Pressable onPress={() => setCompanyQuery('')}>
                  <Ionicons name="close" size={15} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.companyRow}
          >
            {filteredCompanies.map((s) => {
              const active = s.ticker === stock.ticker;
              return (
                <Pressable
                  key={s.ticker}
                  onPress={() => focusStock(s.ticker, false)}
                  style={[
                    styles.companyPill,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.labelMedium,
                      {
                        color: active ? activeBtnText : colors.textPrimary,
                        fontFamily: FontFamily.bold,
                      },
                    ]}
                  >
                    {s.ticker}
                  </Text>
                </Pressable>
              );
            })}
            {companyQuery.trim().length >= 2 &&
              !filteredCompanies.some(
                (s) =>
                  s.ticker.toUpperCase() ===
                  companyQuery.trim().toUpperCase().replace(/[^A-Z0-9&-]/g, ''),
              ) && (
                <Pressable
                  onPress={() =>
                    focusStock(
                      companyQuery
                        .trim()
                        .toUpperCase()
                        .replace(/[^A-Z0-9&-]/g, ''),
                      false,
                    )
                  }
                  style={[
                    styles.companyPill,
                    {
                      backgroundColor: colors.buttonSecondaryBg,
                      borderWidth: 0,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.labelMedium,
                      {
                        color: colors.buttonSecondaryText,
                        fontFamily: FontFamily.bold,
                      },
                    ]}
                  >
                    Fetch{' '}
                    {companyQuery
                      .trim()
                      .toUpperCase()
                      .replace(/[^A-Z0-9&-]/g, '')}{' '}
                    →
                  </Text>
                </Pressable>
              )}
          </ScrollView>

          {/* Traversal Breadcrumb Trail */}
          {trail.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.trailRow}
            >
              <Text style={[type.bodySmall, { color: colors.textMuted, fontSize: 11 }]}>
                Trail:
              </Text>
              {trail.map((tk, idx) => {
                const isLast = idx === trail.length - 1;
                return (
                  <React.Fragment key={`${tk}-${idx}`}>
                    {idx > 0 && (
                      <Ionicons
                        name="chevron-forward"
                        size={12}
                        color={colors.textMuted}
                      />
                    )}
                    <Pressable
                      onPress={() => !isLast && focusStock(tk, true)}
                      style={[
                        styles.trailChip,
                        {
                          backgroundColor: isLast
                            ? colors.accentMuted
                            : colors.surface,
                          borderColor: isLast ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.labelSmall,
                          {
                            fontSize: 11,
                            color: isLast ? colors.accent : colors.textSecondary,
                          },
                        ]}
                      >
                        {tk}
                      </Text>
                    </Pressable>
                  </React.Fragment>
                );
              })}
            </ScrollView>
          )}

          {/* SPLC Mode Switcher */}
          <View style={[styles.padH, { marginTop: 8, marginBottom: 10 }]}>
            <View
              style={[
                styles.modeWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {(
                [
                  { id: 'graph', label: 'Network Graph', icon: 'git-network-outline' },
                  { id: 'path', label: 'Find Link', icon: 'link-outline' },
                  { id: 'ripple', label: 'Ripple AI', icon: 'pulse-outline' },
                ] as const
              ).map((tabItem) => {
                const active = activeMode === tabItem.id;
                return (
                  <Pressable
                    key={tabItem.id}
                    onPress={() => setSplcMode(tabItem.id)}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.accent },
                    ]}
                  >
                    <Ionicons
                      name={tabItem.icon}
                      size={14}
                      color={active ? activeBtnText : colors.textSecondary}
                    />
                    <Text
                      style={[
                        type.labelSmall,
                        {
                          color: active ? activeBtnText : colors.textSecondary,
                          fontFamily: FontFamily.bold,
                        },
                      ]}
                    >
                      {tabItem.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={isDesktop && inspectedStock ? styles.splitRow : undefined}>
            <View style={isDesktop && inspectedStock ? styles.leftPane : undefined}>
              {activeMode === 'graph' && (
            <>
              {/* Graph Summary Bar */}
              <View style={[styles.padH, styles.summaryRow]}>
                <View
                  style={[
                    styles.summaryPill,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[type.labelSmall, { color: colors.nodeSupplier }]}>
                    {summary.supplierCount} Suppliers
                  </Text>
                </View>
                <View
                  style={[
                    styles.summaryPill,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[type.labelSmall, { color: colors.nodeCustomer }]}>
                    {summary.customerCount} Customers
                  </Text>
                </View>
                <View
                  style={[
                    styles.summaryPill,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[type.labelSmall, { color: colors.nodeCompetitor }]}>
                    {summary.peerCount} Peers
                  </Text>
                </View>
                <View
                  style={[
                    styles.summaryPill,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[type.labelSmall, { color: colors.accent }]}>
                    Avg {Math.round(summary.avgWeight * 100)}%
                  </Text>
                </View>
                <Pressable
                  onPress={handleRefreshLiveSplc}
                  disabled={splcRefreshing}
                  style={[
                    styles.summaryPill,
                    styles.refreshPillBtn,
                    {
                      backgroundColor: colors.buttonSecondaryBg,
                      borderWidth: 0,
                    },
                  ]}
                >
                  {splcRefreshing ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.buttonSecondaryText}
                    />
                  ) : (
                    <Ionicons
                      name="refresh"
                      size={12}
                      color={colors.buttonSecondaryText}
                    />
                  )}
                  <Text
                    style={[
                      type.labelSmall,
                      { color: colors.buttonSecondaryText },
                    ]}
                  >
                    {splcRefreshing
                      ? 'Fetching...'
                      : currentSplcMeta?.source === 'live_web'
                      ? 'Live Web'
                      : 'Fetch Web SPLC'}
                  </Text>
                </Pressable>
              </View>

              {/* Role Filter Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.roleRow}
              >
                {ROLES.map((role) => {
                  const count =
                    role === 'All'
                      ? stock.supplyChain.length
                      : stock.supplyChain.filter((n) => n.role === role).length;
                  const active = roleFilter === role;
                  const dotColor =
                    role === 'Supplier'
                      ? colors.nodeSupplier
                      : role === 'Customer'
                      ? colors.nodeCustomer
                      : role === 'Peer'
                      ? colors.nodeCompetitor
                      : colors.accent;

                  return (
                    <Pressable
                      key={role}
                      onPress={() => setRoleFilter(role)}
                      style={[
                        styles.roleChip,
                        {
                          backgroundColor: active
                            ? colors.buttonSecondaryBg
                            : colors.surface,
                          borderColor: active
                            ? colors.buttonSecondaryBg
                            : colors.border,
                        },
                      ]}
                    >
                      {role !== 'All' && (
                        <View
                          style={[styles.dot, { backgroundColor: dotColor }]}
                        />
                      )}
                      <Text
                        style={[
                          type.labelMedium,
                          {
                            color: active
                              ? colors.buttonSecondaryText
                              : colors.textSecondary,
                            fontFamily: active
                              ? FontFamily.bold
                              : FontFamily.medium,
                          },
                        ]}
                      >
                        {role === 'All' ? `All (${count})` : `${role}s (${count})`}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Interactive Supply Chain Node Graph */}
              <View style={styles.padH}>
                <View
                  style={[
                    styles.graphCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {isSplcHydrated && currentSplcError && (
                    <Text
                      style={[
                        type.bodySmall,
                        {
                          color: colors.champagne,
                          textAlign: 'center',
                          paddingTop: 6,
                        },
                      ]}
                    >
                      Refresh warning: {currentSplcError}
                    </Text>
                  )}

                  {isAutoFetchingSplc || (splcRefreshing && !isSplcHydrated) ? (
                    <View style={styles.splcLoadingBox}>
                      <ActivityIndicator size="small" color={colors.accent} />
                      <Text style={[type.bodySmall, { marginTop: 8 }]}>
                        Fetching live supply chain from web for {stock.ticker}...
                      </Text>
                    </View>
                  ) : !isSplcHydrated && currentSplcError ? (
                    <View style={styles.splcLoadingBox}>
                      <Text style={[type.bodySmall, { color: colors.champagne, textAlign: 'center' }]}>
                        {currentSplcError}
                      </Text>
                      <Pressable
                        onPress={handleRefreshLiveSplc}
                        style={[
                          styles.summaryPill,
                          styles.refreshPillBtn,
                          {
                            marginTop: 12,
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
                          Retry Live Fetch
                        </Text>
                      </Pressable>
                    </View>
                  ) : isSplcHydrated && stock.supplyChain.length > 0 ? (
                    <>
                      <SupplyChainGraph
                        stock={stock}
                        roleFilter={roleFilter}
                        selectedTicker={inspectedStock?.ticker}
                        onNodeTap={(node) => {
                          setSelectedNodeTicker(node.ticker);
                          setInspectedTicker(node.ticker);
                        }}
                        onCenterTap={() => {
                          setSelectedNodeTicker(null);
                          setInspectedTicker(stock.ticker);
                        }}
                        height={350}
                        showZoomControls
                      />
                      <Text
                        style={[
                          type.bodySmall,
                          styles.hintText,
                          { color: colors.textMuted },
                        ]}
                      >
                        Tap any node to open its live stock card on the right · Use +/- to zoom
                      </Text>
                    </>
                  ) : null}
                </View>
              </View>

              {currentSplcSources.length > 0 && (
                <View style={[styles.padH, styles.sourcesWrap]}>
                  {currentSplcSources.map((src, i) => (
                    <Pressable
                      key={`${src.uri}-${i}`}
                      onPress={() => Linking.openURL(src.uri)}
                      style={[
                        styles.sourcePill,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Ionicons name="globe-outline" size={12} color={colors.accent} />
                      <Text
                        style={[type.bodySmall, { color: colors.accent, fontSize: 11 }]}
                        numberOfLines={1}
                      >
                        {src.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Selected Node Inspector */}
              {selectedNode && (
                <View style={[styles.padH, styles.inspectorWrap]}>
                  <View
                    style={[
                      styles.inspectorCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.inspectorTop}>
                      <View
                        style={[
                          styles.roleBadge,
                          {
                            backgroundColor: `${roleColor(selectedNode.role)}22`,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            type.labelSmall,
                            { color: roleColor(selectedNode.role) },
                          ]}
                        >
                          {selectedNode.role}
                        </Text>
                      </View>
                      <Text
                        style={[
                          type.bodySmall,
                          { flex: 1, fontFamily: FontFamily.semiBold },
                        ]}
                        numberOfLines={1}
                      >
                        {selectedNode.exposure}
                      </Text>
                      <Text
                        style={[type.labelSmall, { color: colors.accent }]}
                      >
                        {Math.round(selectedNode.weight * 100)}% tie
                      </Text>
                    </View>

                    {/* Dependency Strength Bar */}
                    <View
                      style={[
                        styles.weightTrack,
                        { backgroundColor: colors.surfaceElevated },
                      ]}
                    >
                      <View
                        style={[
                          styles.weightFill,
                          {
                            width: `${Math.round(selectedNode.weight * 100)}%`,
                            backgroundColor: roleColor(selectedNode.role),
                          },
                        ]}
                      />
                    </View>

                    <View style={[styles.inspectorTitleRow, { marginTop: 10 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={type.headlineSmall}>
                          {selectedNode.name}
                        </Text>
                        <Text style={type.bodySmall}>
                          {selectedNode.ticker} · Linked to {stock.ticker}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        type.bodyMedium,
                        { color: colors.textSecondary, marginTop: 10 },
                      ]}
                    >
                      {selectedNode.relationshipDetail}
                    </Text>

                    <EdgeTrustBadgeRow
                      focalTicker={stock.ticker}
                      node={selectedNode}
                      flagSummary={edgeFlags[selectedNode.ticker]}
                      onFlagSubmitted={(nodeTk, reason) =>
                        setEdgeFlags((prev) => ({
                          ...prev,
                          [nodeTk]: {
                            count: (prev[nodeTk]?.count ?? 0) + 1,
                            latestReason: reason,
                            flaggedByUser: true,
                          },
                        }))
                      }
                    />

                    <View style={styles.inspectorActions}>
                      <Pressable
                        onPress={() => focusStock(selectedNode.ticker, true)}
                        style={[
                          styles.secondaryBtn,
                          {
                            backgroundColor: colors.buttonSecondaryBg,
                            borderWidth: 0,
                          },
                        ]}
                      >
                        <Ionicons
                          name="locate-outline"
                          size={16}
                          color={colors.buttonSecondaryText}
                        />
                        <Text
                          style={[
                            type.labelMedium,
                            {
                              color: colors.buttonSecondaryText,
                              fontFamily: FontFamily.bold,
                            },
                          ]}
                        >
                          Focus Graph Here
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          router.push(`/stock/${selectedNode.ticker}`)
                        }
                        style={[
                          styles.primaryBtn,
                          { backgroundColor: colors.accent },
                        ]}
                      >
                        <Text
                          style={[type.labelLarge, { color: activeBtnText }]}
                        >
                          Open Live Chart
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              )}

              {/* Bloomberg SPLC Ranked Connections Table */}
              <View style={[styles.padH, { marginTop: 18 }]}>
                <Text style={[type.sectionHeader, { marginBottom: 10 }]}>
                  Ranked Supply Chain Exposure ({rankedNodes.length})
                </Text>
                <View style={styles.tableGap}>
                  {rankedNodes.map((node, idx) => {
                    const selected = inspectedStock?.ticker === node.ticker;
                    const color = roleColor(node.role);
                    const pct = Math.round(node.weight * 100);
                    return (
                      <Pressable
                        key={`${node.ticker}-${idx}`}
                        onPress={() => {
                          setSelectedNodeTicker(node.ticker);
                          setInspectedTicker(node.ticker);
                        }}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: selected
                              ? colors.surfaceElevated
                              : colors.surface,
                            borderColor: selected ? color : colors.border,
                          },
                        ]}
                      >
                        <StockLogo ticker={node.ticker} size={28} />
                        <View
                          style={[styles.dot, { backgroundColor: color }]}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={type.labelLarge} numberOfLines={1}>
                            {node.ticker} · {node.name}
                          </Text>
                          <Text style={type.bodySmall} numberOfLines={1}>
                            {node.role} · {node.exposure}
                            {node.confidence ? ` · ${node.confidence}` : ''}
                          </Text>
                        </View>
                        <View style={styles.tableRight}>
                          <Text
                            style={[type.labelSmall, { color: colors.accent }]}
                          >
                            {pct}%
                          </Text>
                          <View
                            style={[
                              styles.miniBarTrack,
                              { backgroundColor: colors.surfaceElevated },
                            ]}
                          >
                            <View
                              style={[
                                styles.miniBarFill,
                                { width: `${pct}%`, backgroundColor: color },
                              ]}
                            />
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          )}

          {activeMode === 'path' && (
            <View style={styles.padH}>
              <View
                style={[
                  styles.inspectorCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.pathHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.headlineSmall}>
                      Missing Link Path Finder
                    </Text>
                    <Text style={[type.bodySmall, { marginTop: 2 }]}>
                      Discover shortest corporate supply-chain connections
                      between any two Indian leaders
                    </Text>
                  </View>
                  <Pressable
                    onPress={handleSwapPathEnds}
                    style={[
                      styles.swapBtn,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="swap-vertical"
                      size={16}
                      color={colors.accent}
                    />
                  </Pressable>
                </View>

                <Text
                  style={[
                    type.labelSmall,
                    { color: colors.textMuted, marginTop: 14, marginBottom: 6 },
                  ]}
                >
                  FROM: {effectiveSource}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.pickerRow}
                >
                  {graphReadyStocks.map((s) => {
                    const active = s.ticker === effectiveSource;
                    return (
                      <Pressable
                        key={`src-${s.ticker}`}
                        onPress={() => setPathSourceOverride(s.ticker)}
                        style={[
                          styles.smallChip,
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
                          {s.ticker}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text
                  style={[
                    type.labelSmall,
                    { color: colors.textMuted, marginTop: 12, marginBottom: 6 },
                  ]}
                >
                  TO: {effectiveTarget}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.pickerRow}
                >
                  {graphReadyStocks.map((s) => {
                    const active = s.ticker === effectiveTarget;
                    return (
                      <Pressable
                        key={`dst-${s.ticker}`}
                        onPress={() => setPathTarget(s.ticker)}
                        style={[
                          styles.smallChip,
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
                          {s.ticker}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={{ marginTop: 14 }}>
                {shortestPath === null ? (
                  <View
                    style={[
                      styles.inspectorCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={type.labelLarge}>
                      No direct path mapped yet
                    </Text>
                    <Text style={[type.bodySmall, { marginTop: 4 }]}>
                      Try picking a cross-sector hub like RELIANCE, TCS, LT, or
                      HDFCBANK to bridge {effectiveSource} and {effectiveTarget}.
                    </Text>
                  </View>
                ) : shortestPath.length === 0 ? (
                  <View
                    style={[
                      styles.inspectorCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={type.labelLarge}>Same company selected</Text>
                    <Text style={[type.bodySmall, { marginTop: 4 }]}>
                      Choose two distinct companies above to trace supply hops.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.tableGap}>
                    <Text style={[type.sectionHeader, { marginBottom: 4 }]}>
                      {shortestPath.length}-Hop Connection Discovered
                    </Text>
                    {shortestPath.map((step, idx) => {
                      const badgeCol = roleColor(step.role);
                      return (
                        <Pressable
                          key={`${step.fromTicker}-${step.toTicker}-${idx}`}
                          onPress={() => setInspectedTicker(step.toTicker)}
                          style={[
                            styles.inspectorCard,
                            {
                              backgroundColor: colors.surface,
                              borderColor:
                                inspectedStock?.ticker === step.toTicker
                                  ? badgeCol
                                  : colors.border,
                            },
                          ]}
                        >
                          <View style={styles.pathStepTop}>
                            <View style={styles.pathStepTitleGroup}>
                              <StockLogo ticker={step.toTicker} size={28} />
                              <Text style={[type.labelLarge, { color: colors.accent }]}>
                                Hop {idx + 1}: {step.fromTicker} → {step.toTicker}
                              </Text>
                            </View>
                            <View
                              style={[
                                styles.roleBadge,
                                { backgroundColor: `${badgeCol}22` },
                              ]}
                            >
                              <Text style={[type.labelSmall, { color: badgeCol }]}>
                                {step.role} · {Math.round(step.weight * 100)}%
                              </Text>
                            </View>
                          </View>
                          <Text style={[type.labelMedium, { marginTop: 4 }]}>
                            {step.toName} ({step.exposure})
                          </Text>
                          <Text
                            style={[
                              type.bodySmall,
                              { color: colors.textSecondary, marginTop: 6 },
                            ]}
                          >
                            {step.relationshipDetail}
                          </Text>
                          <View style={styles.pathStepActions}>
                            <Pressable
                              onPress={() => focusStock(step.toTicker, true)}
                              style={[
                                styles.smallChip,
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
                                Focus {step.toTicker}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() =>
                                router.push(`/stock/${step.toTicker}`)
                              }
                              style={[
                                styles.smallChip,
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
                                Open Stock →
                              </Text>
                            </Pressable>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          )}

          {activeMode === 'ripple' && (
            <View style={styles.padH}>
              <View
                style={[
                  styles.inspectorCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={type.headlineSmall}>
                  Shock Contagion Simulator · {stock.ticker}
                </Text>
                <Text style={[type.bodySmall, { marginTop: 3 }]}>
                  Models how an operational disruption or capex surge at{' '}
                  {stock.name} propagates across Tier-1 &amp; Tier-2 partners
                </Text>

                <View style={styles.scenarioRow}>
                  {(
                    [
                      { id: 'disruption', label: 'Supply Disruption' },
                      { id: 'boom', label: 'Demand Surge' },
                    ] as const
                  ).map((sc) => {
                    const active = scenario === sc.id;
                    return (
                      <Pressable
                        key={sc.id}
                        onPress={() => setScenario(sc.id)}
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

                {/* Gemini Impact Analysis Box */}
                <View
                  style={[
                    styles.geminiBox,
                    {
                      backgroundColor: isDark
                        ? colors.surfaceElevated
                        : colors.accentMuted,
                      borderColor: colors.borderHighlight,
                    },
                  ]}
                >
                  <View style={styles.geminiHeader}>
                    <Ionicons
                      name="sparkles"
                      size={15}
                      color={colors.accent}
                    />
                    <Text style={[type.labelLarge, { flex: 1 }]}>
                      Missing Link AI Ripple Analysis
                    </Text>
                    <Text style={[type.labelSmall, { color: colors.accent }]}>
                      Live AI
                    </Text>
                  </View>

                  {currentGemini ? (
                    currentGemini.ok ? (
                      <View style={{ marginTop: 8 }}>
                        <FormattedAiText text={currentGemini.text} />
                        <Text
                          style={[
                            type.bodySmall,
                            {
                              color: colors.textMuted,
                              fontSize: 10.5,
                              marginTop: 8,
                            },
                          ]}
                        >
                          For informational &amp; research purposes only. Not SEBI-registered investment advice.
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={[
                          type.bodySmall,
                          { color: colors.champagne, marginTop: 8 },
                        ]}
                      >
                        {currentGemini.error}
                      </Text>
                    )
                  ) : (
                    <Text style={[type.bodySmall, { marginTop: 6 }]}>
                      Generate an AI supply-chain transmission brief for{' '}
                      {stock.ticker} under this scenario.
                    </Text>
                  )}

                  <Pressable
                    onPress={handleRunGeminiImpact}
                    disabled={geminiLoading}
                    style={[
                      styles.geminiBtn,
                      {
                        backgroundColor: colors.accent,
                        opacity: geminiLoading ? 0.75 : 1,
                      },
                    ]}
                  >
                    {geminiLoading ? (
                      <ActivityIndicator size="small" color={activeBtnText} />
                    ) : (
                      <>
                        <Ionicons
                          name="sparkles"
                          size={14}
                          color={activeBtnText}
                        />
                        <Text
                          style={[
                            type.labelSmall,
                            { color: activeBtnText, fontFamily: FontFamily.bold },
                          ]}
                        >
                          {currentGemini?.ok
                            ? 'Refresh Missing Link AI'
                            : 'Analyze with Missing Link AI'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Personal Portfolio Exposure to Shock */}
              {holdings.length > 0 && (
                <View
                  style={[
                    styles.inspectorCard,
                    {
                      marginTop: 14,
                      backgroundColor: colors.surface,
                      borderColor:
                        portfolioShock.affectedHoldings.length > 0
                          ? colors.warning
                          : colors.positive,
                    },
                  ]}
                >
                  <View style={styles.rippleTop}>
                    <Ionicons
                      name={
                        portfolioShock.affectedHoldings.length > 0
                          ? 'shield-half-outline'
                          : 'shield-checkmark-outline'
                      }
                      size={17}
                      color={
                        portfolioShock.affectedHoldings.length > 0
                          ? colors.warning
                          : colors.positive
                      }
                    />
                    <Text style={[type.labelLarge, { flex: 1 }]}>
                      Your Portfolio Exposure to {stock.ticker}
                    </Text>
                    <View
                      style={[
                        styles.roleBadge,
                        {
                          backgroundColor:
                            portfolioShock.affectedHoldings.length > 0
                              ? 'rgba(217, 119, 6, 0.14)'
                              : 'rgba(5, 150, 105, 0.14)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.labelSmall,
                          {
                            color:
                              portfolioShock.affectedHoldings.length > 0
                                ? colors.warning
                                : colors.positive,
                          },
                        ]}
                      >
                        {portfolioShock.affectedHoldings.length > 0
                          ? `${portfolioShock.totalPortfolioWeightExposedPct}% Exposed`
                          : 'Insulated'}
                      </Text>
                    </View>
                  </View>

                  {portfolioShock.affectedHoldings.length === 0 ? (
                    <Text
                      style={[
                        type.bodySmall,
                        { color: colors.textSecondary, marginTop: 6 },
                      ]}
                    >
                      None of your {holdings.length} portfolio holdings show a Tier-1 or Tier-2 supply-chain dependency on {stock.ticker}.
                    </Text>
                  ) : (
                    <View style={{ gap: 8, marginTop: 10 }}>
                      {portfolioShock.affectedHoldings.map((item) => (
                        <Pressable
                          key={`port-${item.holdingTicker}`}
                          onPress={() => setInspectedTicker(item.holdingTicker)}
                          style={[
                            styles.smallChip,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                              paddingVertical: 8,
                            },
                          ]}
                        >
                          <Text style={type.labelMedium}>
                            {item.holdingTicker} ({item.holdingWeightPct}% of portfolio) · {item.pathLabel}
                          </Text>
                          <Text
                            style={[
                              type.bodySmall,
                              { color: colors.textSecondary, marginTop: 2 },
                            ]}
                          >
                            {item.impactNote}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              )}

              <Text style={[type.sectionHeader, { marginTop: 16, marginBottom: 10 }]}>
                Propagated Ripple Exposure ({rippleItems.length})
              </Text>
              <View style={styles.tableGap}>
                {rippleItems.map((item) => {
                  const sevColor = severityColor(item.severity);
                  return (
                    <Pressable
                      key={`${item.tier}-${item.ticker}`}
                      onPress={() => setInspectedTicker(item.ticker)}
                      style={[
                        styles.inspectorCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor:
                            inspectedStock?.ticker === item.ticker
                              ? sevColor
                              : colors.border,
                        },
                      ]}
                    >
                      <View style={styles.rippleTop}>
                        <StockLogo ticker={item.ticker} size={24} />
                        <View
                          style={[
                            styles.roleBadge,
                            { backgroundColor: colors.accentMuted },
                          ]}
                        >
                          <Text
                            style={[
                              type.labelSmall,
                              { color: colors.accent, fontSize: 10.5 },
                            ]}
                          >
                            Tier {item.tier}
                            {item.viaTicker ? ` via ${item.viaTicker}` : ''}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.roleBadge,
                            { backgroundColor: `${sevColor}22` },
                          ]}
                        >
                          <Text
                            style={[
                              type.labelSmall,
                              { color: sevColor, fontSize: 10.5 },
                            ]}
                          >
                            {item.severity} · {item.impactScore}/100
                          </Text>
                        </View>
                        <View style={{ flex: 1 }} />
                        <Text
                          style={[
                            type.labelSmall,
                            { color: roleColor(item.role), fontSize: 11 },
                          ]}
                        >
                          {item.role}
                        </Text>
                      </View>
                      <Text style={[type.labelLarge, { marginTop: 8 }]}>
                        {item.ticker} · {item.name}
                      </Text>
                      <Text
                        style={[
                          type.bodySmall,
                          { color: colors.textSecondary, marginTop: 4 },
                        ]}
                      >
                        {item.note}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
            </View>

            {/* Right-Side Selected Stock Inspector Panel */}
            {inspectedStock && (
              <View style={isDesktop ? styles.rightPane : styles.stackedRightPane}>
                <View
                  style={[
                    styles.inspectorCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.rightStockHeader}>
                    <StockLogo ticker={inspectedStock.ticker} size={40} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={type.headlineSmall} numberOfLines={1}>
                        {inspectedStock.name}
                      </Text>
                      <Text style={type.bodySmall} numberOfLines={1}>
                        {inspectedStock.ticker} · {inspectedStock.exchange} ·{' '}
                        {inspectedStock.sector}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setInspectedTicker(null);
                        setSelectedNodeTicker(null);
                      }}
                      accessibilityLabel="Close stock profile"
                      style={[
                        styles.closePanelBtn,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Ionicons name="close" size={18} color={colors.textPrimary} />
                    </Pressable>
                  </View>

                  <View style={styles.rightBadgeRow}>
                    <View
                      style={[
                        styles.roleBadge,
                        {
                          backgroundColor: inspectedLinkNode
                            ? `${roleColor(inspectedLinkNode.role)}22`
                            : colors.accentMuted,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.labelSmall,
                          {
                            color: inspectedLinkNode
                              ? roleColor(inspectedLinkNode.role)
                              : colors.accent,
                          },
                        ]}
                      >
                        {inspectedLinkNode
                          ? `${inspectedLinkNode.role} · ${Math.round(
                              inspectedLinkNode.weight * 100,
                            )}% tie`
                          : 'Focal Company'}
                      </Text>
                    </View>
                    <Text style={[type.bodySmall, { color: colors.textMuted }]}>
                      {inspectedStock.isin}
                    </Text>
                  </View>

                  {inspectedLinkNode && (
                    <View style={{ marginTop: 8 }}>
                      <Text style={[type.bodySmall, { color: colors.textSecondary }]}>
                        {inspectedLinkNode.relationshipDetail}
                      </Text>
                      <EdgeTrustBadgeRow
                        focalTicker={stock.ticker}
                        node={inspectedLinkNode}
                        flagSummary={edgeFlags[inspectedLinkNode.ticker]}
                        compact
                        onFlagSubmitted={(nodeTk, reason) =>
                          setEdgeFlags((prev) => ({
                            ...prev,
                            [nodeTk]: {
                              count: (prev[nodeTk]?.count ?? 0) + 1,
                              latestReason: reason,
                              flaggedByUser: true,
                            },
                          }))
                        }
                      />
                    </View>
                  )}

                  <View style={{ marginTop: 12 }}>
                    <TradingViewSymbolOverview
                      ticker={inspectedStock.ticker}
                      name={inspectedStock.name}
                      height={320}
                    />
                  </View>

                  <View
                    style={[
                      styles.geminiBox,
                      {
                        backgroundColor: isDark
                          ? colors.surfaceElevated
                          : colors.accentMuted,
                        borderColor: colors.borderHighlight,
                      },
                    ]}
                  >
                    <View style={styles.geminiHeader}>
                      <Ionicons
                        name="sparkles"
                        size={14}
                        color={colors.accent}
                      />
                      <Text style={[type.labelMedium, { flex: 1 }]}>
                        {inspectedStock.researchFocus}
                      </Text>
                    </View>
                    <View style={{ marginTop: 6 }}>
                      {currentPanelAi?.ok ? (
                        <FormattedAiText text={currentPanelAi.text} />
                      ) : (
                        <Text style={type.bodySmall}>
                          {inspectedStock.aiBrief}
                        </Text>
                      )}
                    </View>
                    <View style={styles.panelAiBtnsRow}>
                      <Pressable
                        onPress={handleRunPanelAi}
                        disabled={panelAiLoading}
                        style={[
                          styles.panelAiBtn,
                          {
                            backgroundColor: colors.buttonSecondaryBg,
                            borderWidth: 0,
                            opacity: panelAiLoading ? 0.7 : 1,
                          },
                        ]}
                      >
                        {panelAiLoading ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.buttonSecondaryText}
                          />
                        ) : (
                          <Ionicons
                            name="sparkles"
                            size={13}
                            color={colors.buttonSecondaryText}
                          />
                        )}
                        <Text
                          style={[
                            type.labelSmall,
                            { color: colors.buttonSecondaryText },
                          ]}
                        >
                          {panelAiLoading
                            ? 'Analyzing...'
                            : currentPanelAi?.ok
                            ? 'Refresh AI'
                            : 'Analyze with Missing Link AI'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setPanelChatOpen(true)}
                        style={[
                          styles.panelAiBtn,
                          {
                            backgroundColor: colors.accent,
                            borderColor: colors.accent,
                          },
                        ]}
                      >
                        <Ionicons
                          name="chatbubble-ellipses-outline"
                          size={13}
                          color={activeBtnText}
                        />
                        <Text style={[type.labelSmall, { color: activeBtnText }]}>
                          Ask AI
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.rightActionsRow}>
                    {inspectedStock.ticker !== stock.ticker && (
                      <Pressable
                        onPress={() => focusStock(inspectedStock.ticker, true)}
                        style={[
                          styles.secondaryBtn,
                          {
                            backgroundColor: colors.buttonSecondaryBg,
                            borderWidth: 0,
                          },
                        ]}
                      >
                        <Ionicons
                          name="locate-outline"
                          size={15}
                          color={colors.buttonSecondaryText}
                        />
                        <Text
                          style={[
                            type.labelSmall,
                            { color: colors.buttonSecondaryText },
                          ]}
                        >
                          Focus Graph
                        </Text>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() =>
                        router.push(`/stock/${inspectedStock.ticker}`)
                      }
                      style={[
                        styles.secondaryBtn,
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
                        Full Stock
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setTradeSheetOpen(true)}
                      style={[
                        styles.primaryBtn,
                        { backgroundColor: colors.accent },
                      ]}
                    >
                      <Text style={[type.labelSmall, { color: activeBtnText }]}>
                        {preferredBroker
                          ? `Trade · ${BROKER_LABELS[preferredBroker]}`
                          : 'Buy / Sell'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>

      <BrokerTradeSheet
        visible={tradeSheetOpen}
        stock={inspectedStock ?? stock}
        onClose={() => setTradeSheetOpen(false)}
      />

      <StockAiChatModal
        visible={panelChatOpen}
        stock={inspectedStock ?? stock}
        onClose={() => setPanelChatOpen(false)}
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
    paddingVertical: 11,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  quickFilterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickFilterInput: {
    flex: 1,
    paddingVertical: 0,
  },
  companyRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 8,
  },
  companyPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  trailRow: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 6,
  },
  trailChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  modeWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  summaryPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
  },
  roleRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  padH: {
    paddingHorizontal: 16,
  },
  graphCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 8,
  },
  hintText: {
    textAlign: 'center',
    fontSize: 11,
    paddingBottom: 4,
    paddingTop: 4,
  },
  inspectorWrap: {
    marginTop: 14,
  },
  inspectorCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  inspectorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  roleBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  weightTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  weightFill: {
    height: '100%',
    borderRadius: 3,
  },
  inspectorTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inspectorActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  primaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  tableGap: {
    gap: 8,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  tableRight: {
    alignItems: 'flex-end',
    width: 58,
    gap: 4,
  },
  miniBarTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  miniBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  pathHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  swapBtn: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  pickerRow: {
    gap: 6,
  },
  smallChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  pathStepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  pathStepTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  pathStepActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  scenarioRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  scenarioBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  geminiBox: {
    marginTop: 14,
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
  },
  geminiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  geminiBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  rippleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  spotlightTabsRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 10,
  },
  spotlightTabPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  spotlightCard: {
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  spotlightStripe: {
    width: 4,
  },
  spotlightBody: {
    flex: 1,
    padding: 15,
  },
  spotlightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  spotlightBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spotlightPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  spotlightOutlineBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  spotlightBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
  },
  spotlightPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  miniNodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingRight: 16,
  },
  leftPane: {
    flex: 1.35,
    minWidth: 0,
  },
  rightPane: {
    width: 420,
  },
  closePanelBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackedRightPane: {
    paddingHorizontal: 16,
    marginTop: 18,
  },
  rightStockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rightBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  panelAiBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  panelAiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  refreshPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  splcLoadingBox: {
    paddingVertical: 48,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourcesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 220,
  },
  rightActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
});

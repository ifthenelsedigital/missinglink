// app/stock/[ticker].tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BROKER_LABELS, BrokerTradeSheet } from '../../src/components/BrokerTradeSheet';
import { EdgeTrustBadgeRow } from '../../src/components/EdgeTrustBadgeRow';
import { FormattedAiText } from '../../src/components/FormattedAiText';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { StockAiChatModal } from '../../src/components/StockAiChatModal';
import { StockFundamentalsCard } from '../../src/components/StockFundamentalsCard';
import { StockLogo } from '../../src/components/StockLogo';
import { SupplyChainGraph } from '../../src/components/SupplyChainGraph';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import {
  TradingViewFinancials,
  TradingViewSymbolOverview,
} from '../../src/components/TradingViewWidget';
import { usePortfolio } from '../../src/context/PortfolioContext';
import { useStockDirectory } from '../../src/context/StockDirectoryContext';
import { useWatchlist } from '../../src/context/WatchlistContext';
import { SupplyChainNode } from '../../src/data/indianStocks';
import {
  fetchDynamicSupplyChain,
  isSplcCacheFresh,
  WebSourceLink,
} from '../../src/services/dynamicSupplyChain';
import {
  GeminiResearchResult,
  generateStockResearchBrief,
} from '../../src/services/geminiResearch';
import {
  EdgeFlagSummary,
  fetchEdgeFlagsForStock,
} from '../../src/services/splcTrustService';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../../src/theme/typography';

export default function StockDetailScreen() {
  const router = useRouter();
  const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const { colors, isDark } = useTheme();
  const type = useMemo(() => createTypography(colors), [colors]);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const { isWatchlisted, toggle } = useWatchlist();
  const { preferredBroker } = usePortfolio();
  const { getStock, setStockSupplyChain, supplyChainMeta } = useStockDirectory();

  const stock = getStock(typeof ticker === 'string' ? ticker : 'RELIANCE');
  const saved = isWatchlisted(stock.ticker);

  const [sectionTab, setSectionTab] = useState<'overview' | 'links' | 'financials'>('overview');
  const [aiExpanded, setAiExpanded] = useState(false);
  const [tradeSheetOpen, setTradeSheetOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [splcRefreshing, setSplcRefreshing] = useState(false);
  const [splcErrorsByTicker, setSplcErrorsByTicker] = useState<
    Record<string, string | null>
  >({});
  const [splcSourcesByTicker, setSplcSourcesByTicker] = useState<
    Record<string, WebSourceLink[]>
  >({});
  const [geminiByTicker, setGeminiByTicker] = useState<
    Record<string, GeminiResearchResult>
  >({});
  const [selectedNode, setSelectedNode] = useState<SupplyChainNode | null>(null);
  const [tradeStockTicker, setTradeStockTicker] = useState<string | null>(null);
  const [edgeFlags, setEdgeFlags] = useState<Record<string, EdgeFlagSummary>>({});

  const currentGemini = geminiByTicker[stock.ticker] ?? null;
  const currentSplcError = splcErrorsByTicker[stock.ticker] ?? null;
  const currentSplcSources = splcSourcesByTicker[stock.ticker] ?? [];
  const currentSplcMeta = supplyChainMeta[stock.ticker];
  const isSplcHydrated =
    currentSplcMeta?.source === 'live_web' ||
    currentSplcMeta?.source === 'firestore_cache';
  const isAutoFetchingSplc =
    sectionTab === 'links' && !isSplcHydrated && !currentSplcError;

  const {
    ticker: stockTicker,
    name: stockName,
    sector: stockSector,
    industry: stockIndustry,
  } = stock;

  useEffect(() => {
    if (sectionTab !== 'links') return;
    let cancelled = false;
    fetchEdgeFlagsForStock(stockTicker).then((flags) => {
      if (!cancelled) setEdgeFlags(flags);
    });
    return () => {
      cancelled = true;
    };
  }, [sectionTab, stockTicker]);

  useEffect(() => {
    if (sectionTab !== 'links') return;
    if (isSplcHydrated && isSplcCacheFresh(currentSplcMeta?.fetchedAtMs)) {
      return;
    }

    let cancelled = false;
    (async () => {
      const res = await fetchDynamicSupplyChain(
        {
          ticker: stockTicker,
          name: stockName,
          sector: stockSector,
          industry: stockIndustry,
        },
        false,
      );
      if (cancelled) return;
      if (res.ok && res.nodes.length > 0) {
        setStockSupplyChain(stockTicker, res.nodes, {
          source: res.source === 'fallback' ? 'curated' : res.source,
          fetchedAtMs: res.fetchedAtMs,
        });
        if (res.sources) {
          setSplcSourcesByTicker((prev) => ({
            ...prev,
            [stockTicker]: res.sources ?? [],
          }));
        }
        setSplcErrorsByTicker((prev) => ({ ...prev, [stockTicker]: null }));
      } else if (res.error) {
        setSplcErrorsByTicker((prev) => ({
          ...prev,
          [stockTicker]: res.error ?? 'Could not load supply chain.',
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    sectionTab,
    stockTicker,
    stockName,
    stockSector,
    stockIndustry,
    isSplcHydrated,
    currentSplcMeta?.fetchedAtMs,
    setStockSupplyChain,
  ]);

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

  const handleAnalyzeGemini = async () => {
    setGeminiLoading(true);
    const res = await generateStockResearchBrief(stock);
    setGeminiByTicker((prev) => ({ ...prev, [stock.ticker]: res }));
    setGeminiLoading(false);
  };

  const activeNode =
    selectedNode && stock.supplyChain.some((n) => n.ticker === selectedNode.ticker)
      ? selectedNode
      : null;
  const inspectedPeerStock = activeNode ? getStock(activeNode.ticker) : null;
  const tradeSheetStock = tradeStockTicker ? getStock(tradeStockTicker) : stock;
  const peerRoleColor = (role: SupplyChainNode['role']) => {
    if (role === 'Supplier') return colors.nodeSupplier;
    if (role === 'Customer') return colors.nodeCustomer;
    return colors.nodeCompetitor;
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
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
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons
                name="chevron-back"
                size={22}
                color={colors.textPrimary}
              />
            </Pressable>
            <StockLogo ticker={stock.ticker} name={stock.name} size={34} />
            <View style={styles.headerMeta}>
              <Text style={type.headlineSmall} numberOfLines={1}>
                {stock.name}
              </Text>
              <Text style={type.bodySmall}>
                {stock.ticker} · {stock.exchange}
              </Text>
            </View>
            <Pressable
              onPress={() => toggle(stock.ticker)}
              style={styles.bookmarkBtn}
            >
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={21}
                color={saved ? colors.accent : colors.textSecondary}
              />
            </Pressable>
            <ThemeToggleButton compact />
          </View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer
          maxWidth={sectionTab === 'links' && inspectedPeerStock ? 1320 : 960}
        >
          {/* Stock Meta + Live TradingView Symbol Overview */}
          <View style={styles.heroPad}>
            <View style={styles.badgeRow}>
              <Text style={[type.labelSmall, { color: colors.accent }]}>
                {stock.exchange} · {stock.sector}
              </Text>
              <Text style={[type.bodySmall, { flex: 1 }]} numberOfLines={1}>
                {stock.isin}
              </Text>
              <Pressable
                onPress={() => router.push(`/chart/${stock.ticker}`)}
                style={[
                  styles.candleBtn,
                  {
                    backgroundColor: colors.buttonNeutralBg,
                    borderWidth: 0,
                  },
                ]}
              >
                <Ionicons
                  name="stats-chart"
                  size={13}
                  color={colors.buttonNeutralText}
                />
                <Text
                  style={[type.labelSmall, { color: colors.buttonNeutralText }]}
                >
                  Full Candlestick
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.padH}>
            <TradingViewSymbolOverview
              ticker={stock.ticker}
              name={stock.name}
              height={360}
            />
          </View>

          {/* Segmented Switcher */}
          <View style={[styles.padH, { marginTop: 16 }]}>
            <View
              style={[
                styles.segmentWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                onPress={() => setSectionTab('overview')}
                style={[
                  styles.segmentBtn,
                  sectionTab === 'overview' && {
                    backgroundColor: colors.accent,
                  },
                ]}
              >
                <Text
                  style={[
                    type.labelMedium,
                    {
                      color:
                        sectionTab === 'overview'
                          ? isDark
                            ? '#041918'
                            : '#FFFFFF'
                          : colors.textSecondary,
                      fontFamily: FontFamily.bold,
                    },
                  ]}
                >
                  Overview
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSectionTab('links')}
                style={[
                  styles.segmentBtn,
                  sectionTab === 'links' && {
                    backgroundColor: colors.accent,
                  },
                ]}
              >
                <Text
                  style={[
                    type.labelMedium,
                    {
                      color:
                        sectionTab === 'links'
                          ? isDark
                            ? '#041918'
                            : '#FFFFFF'
                          : colors.textSecondary,
                      fontFamily: FontFamily.bold,
                    },
                  ]}
                >
                  Supply Links
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSectionTab('financials')}
                style={[
                  styles.segmentBtn,
                  sectionTab === 'financials' && {
                    backgroundColor: colors.accent,
                  },
                ]}
              >
                <Text
                  style={[
                    type.labelMedium,
                    {
                      color:
                        sectionTab === 'financials'
                          ? isDark
                            ? '#041918'
                            : '#FFFFFF'
                          : colors.textSecondary,
                      fontFamily: FontFamily.bold,
                    },
                  ]}
                >
                  Financials
                </Text>
              </Pressable>
            </View>
          </View>

          {sectionTab === 'overview' ? (
            <>
              {/* AI Insights */}
              <Text style={[type.sectionHeader, styles.sectionTitle]}>
                AI Insights
              </Text>
              <View style={styles.padH}>
                <View
                  style={[
                    styles.aiCard,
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
                      styles.aiStripe,
                      { backgroundColor: colors.accent },
                    ]}
                  />
                  <View style={styles.aiBody}>
                    <View style={styles.aiTopRow}>
                      <Ionicons
                        name="sparkles"
                        size={15}
                        color={colors.accent}
                      />
                      <Text style={type.labelLarge}>Research Summary</Text>
                      <View style={{ flex: 1 }} />
                      <View
                        style={[
                          styles.consensusBadge,
                          { backgroundColor: colors.accentMuted },
                        ]}
                      >
                        <Text
                          style={[
                            type.labelSmall,
                            { color: colors.accent, fontSize: 10 },
                          ]}
                        >
                          {stock.researchFocus}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => setAiExpanded((e) => !e)}
                        style={{ paddingLeft: 4 }}
                      >
                        <Ionicons
                          name={aiExpanded ? 'chevron-up' : 'chevron-down'}
                          size={19}
                          color={colors.textSecondary}
                        />
                      </Pressable>
                    </View>

                    <Text
                      style={[type.bodyMedium, { marginTop: 10 }]}
                      numberOfLines={aiExpanded ? undefined : 3}
                    >
                      {stock.aiBrief}
                    </Text>

                    {aiExpanded && (
                      <View
                        style={[
                          styles.aiExpanded,
                          { borderTopColor: colors.border },
                        ]}
                      >
                        <Text style={type.bodySmall}>{stock.aiRisks}</Text>
                        <Text
                          style={[
                            type.bodySmall,
                            {
                              color: colors.textMuted,
                              fontSize: 11,
                              marginTop: 8,
                            },
                          ]}
                        >
                          For informational &amp; research purposes only. Not SEBI-registered investment advice.
                        </Text>
                      </View>
                    )}

                    {/* Live Gemini AI Brief */}
                    {currentGemini && (
                      <View
                        style={[
                          styles.aiExpanded,
                          { borderTopColor: colors.border },
                        ]}
                      >
                        {currentGemini.ok ? (
                          <>
                            <Text style={[type.labelSmall, { color: colors.accent, marginBottom: 6 }]}>
                              Missing Link AI Analysis
                            </Text>
                            <FormattedAiText text={currentGemini.text} />
                            <Text
                              style={[
                                type.bodySmall,
                                {
                                  color: colors.textMuted,
                                  fontSize: 10.5,
                                  marginTop: 6,
                                },
                              ]}
                            >
                              For informational &amp; research purposes only. Not SEBI-registered investment advice.
                            </Text>
                          </>
                        ) : (
                          <Text style={[type.bodySmall, { color: colors.champagne }]}>
                            {currentGemini.error}
                          </Text>
                        )}
                      </View>
                    )}

                    <View style={styles.aiBtnsRow}>
                      <Pressable
                        onPress={handleAnalyzeGemini}
                        disabled={geminiLoading}
                        style={[
                          styles.candleBtn,
                          {
                            backgroundColor: colors.buttonSecondaryBg,
                            borderWidth: 0,
                            opacity: geminiLoading ? 0.7 : 1,
                          },
                        ]}
                      >
                        {geminiLoading ? (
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
                          {geminiLoading
                            ? 'Analyzing with Missing Link AI...'
                            : currentGemini?.ok
                            ? 'Refresh Missing Link AI'
                            : 'Analyze with Missing Link AI'}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setChatOpen(true)}
                        style={[
                          styles.candleBtn,
                          {
                            backgroundColor: colors.accent,
                            borderColor: colors.accent,
                          },
                        ]}
                      >
                        <Ionicons
                          name="chatbubble-ellipses-outline"
                          size={13}
                          color={isDark ? '#041918' : '#FFFFFF'}
                        />
                        <Text
                          style={[
                            type.labelSmall,
                            { color: isDark ? '#041918' : '#FFFFFF' },
                          ]}
                        >
                          Ask AI
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>

              {/* Key Live Fundamentals */}
              <Text style={[type.sectionHeader, styles.sectionTitle]}>
                Fundamentals
              </Text>
              <View style={styles.padH}>
                <StockFundamentalsCard
                  ticker={stock.ticker}
                  tvSymbol={stock.tvSymbol}
                  onOpenStatements={() => setSectionTab('financials')}
                />
              </View>

              {/* Company Profile */}
              <Text style={[type.sectionHeader, styles.sectionTitle]}>
                Company Profile
              </Text>
              <View style={styles.padH}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={type.labelLarge}>{stock.industry}</Text>
                  <Text
                    style={[
                      type.bodyMedium,
                      { color: colors.textSecondary, marginTop: 8 },
                    ]}
                  >
                    {stock.about}
                  </Text>
                  <View
                    style={[styles.divider, { backgroundColor: colors.border }]}
                  />
                  {[
                    ['CEO / MD', stock.ceo],
                    ['Founded', stock.founded],
                    ['Employees', stock.employees],
                    ['Headquarters', stock.headquarters],
                    ['Exchanges', 'NSE / BSE'],
                    ['ISIN', stock.isin],
                  ].map(([k, v]) => (
                    <View key={k} style={styles.infoRow}>
                      <Text style={[type.bodySmall, { width: 112 }]}>{k}</Text>
                      <Text
                        style={[
                          type.bodySmall,
                          {
                            color: colors.textPrimary,
                            fontFamily: FontFamily.medium,
                            flex: 1,
                          },
                        ]}
                      >
                        {v}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          ) : sectionTab === 'links' ? (
            <>
              <View style={styles.linksHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={type.sectionHeader}>Supply Chain Nodes</Text>
                  <Text style={[type.bodySmall, { fontSize: 11 }]}>
                    {currentSplcMeta?.source === 'live_web'
                      ? 'Fetched live from web'
                      : currentSplcMeta?.source === 'firestore_cache'
                      ? 'Synced live supply chain'
                      : 'Fetching live supply chain...'}
                  </Text>
                </View>
                <View style={styles.linksActionsRow}>
                  <Pressable
                    onPress={handleRefreshLiveSplc}
                    disabled={splcRefreshing}
                    style={[
                      styles.candleBtn,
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
                      {splcRefreshing ? 'Fetching...' : 'Live Web SPLC'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push(`/links?ticker=${stock.ticker}`)}
                  >
                    <Text
                      style={[
                        type.labelMedium,
                        { color: colors.accent, fontFamily: FontFamily.bold },
                      ]}
                    >
                      Explorer
                    </Text>
                  </Pressable>
                </View>
              </View>

              {isSplcHydrated && currentSplcError && (
                <View style={[styles.padH, { marginBottom: 10 }]}>
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.champagne,
                        paddingVertical: 10,
                        paddingHorizontal: 14,
                      },
                    ]}
                  >
                    <Text style={[type.bodySmall, { color: colors.champagne }]}>
                      Refresh warning: {currentSplcError}
                    </Text>
                  </View>
                </View>
              )}

              <View
                style={
                  isDesktop && inspectedPeerStock
                    ? styles.splcSplitRow
                    : undefined
                }
              >
                <View
                  style={
                    isDesktop && inspectedPeerStock
                      ? styles.splcLeftPane
                      : undefined
                  }
                >
                  <View style={styles.padH}>
                    <View
                      style={[
                        styles.card,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          padding: 10,
                        },
                      ]}
                    >
                      {isAutoFetchingSplc || splcRefreshing ? (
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
                              styles.candleBtn,
                              {
                                marginTop: 12,
                                backgroundColor: colors.buttonSecondaryBg,
                                borderWidth: 0,
                              },
                            ]}
                          >
                            <Ionicons
                              name="refresh"
                              size={13}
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
                        <SupplyChainGraph
                          stock={stock}
                          selectedTicker={activeNode?.ticker}
                          onNodeTap={setSelectedNode}
                          height={310}
                        />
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
                </View>

                {activeNode && inspectedPeerStock && (
                  <View
                    style={
                      isDesktop
                        ? styles.splcRightPane
                        : styles.splcStackedRightPane
                    }
                  >
                    <View
                      style={[
                        styles.card,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.peerHeader}>
                        <StockLogo
                          ticker={inspectedPeerStock.ticker}
                          name={inspectedPeerStock.name}
                          size={38}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={type.headlineSmall} numberOfLines={1}>
                            {inspectedPeerStock.name}
                          </Text>
                          <Text style={type.bodySmall} numberOfLines={1}>
                            {inspectedPeerStock.ticker} ·{' '}
                            {inspectedPeerStock.exchange} ·{' '}
                            {inspectedPeerStock.sector}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => setSelectedNode(null)}
                          accessibilityLabel="Close stock profile"
                          style={[
                            styles.closeBtn,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Ionicons
                            name="close"
                            size={18}
                            color={colors.textPrimary}
                          />
                        </Pressable>
                      </View>

                      <View style={styles.peerBadgeRow}>
                        <View
                          style={[
                            styles.roleBadge,
                            {
                              backgroundColor: `${peerRoleColor(activeNode.role)}22`,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              type.labelSmall,
                              { color: peerRoleColor(activeNode.role) },
                            ]}
                          >
                            {activeNode.role} ·{' '}
                            {Math.round(activeNode.weight * 100)}% tie
                          </Text>
                        </View>
                        <Text
                          style={[type.bodySmall, { color: colors.textMuted }]}
                          numberOfLines={1}
                        >
                          {inspectedPeerStock.isin}
                        </Text>
                      </View>

                      <EdgeTrustBadgeRow
                        focalTicker={stock.ticker}
                        node={activeNode}
                        flagSummary={edgeFlags[activeNode.ticker]}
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

                      <Text
                        style={[
                          type.bodySmall,
                          { color: colors.textSecondary, marginTop: 8 },
                        ]}
                      >
                        {activeNode.relationshipDetail}
                      </Text>

                      <View style={{ marginTop: 12 }}>
                        <TradingViewSymbolOverview
                          ticker={inspectedPeerStock.ticker}
                          name={inspectedPeerStock.name}
                          height={320}
                        />
                      </View>

                      <View style={styles.peerActionsRow}>
                        <Pressable
                          onPress={() =>
                            router.push(`/stock/${inspectedPeerStock.ticker}`)
                          }
                          style={[
                            styles.peerOutlineBtn,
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
                          onPress={() =>
                            router.push(`/chart/${inspectedPeerStock.ticker}`)
                          }
                          style={[
                            styles.peerOutlineBtn,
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
                            Candlestick
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            setTradeStockTicker(inspectedPeerStock.ticker);
                            setTradeSheetOpen(true);
                          }}
                          style={[
                            styles.peerPrimaryBtn,
                            { backgroundColor: colors.accent },
                          ]}
                        >
                          <Text
                            style={[
                              type.labelSmall,
                              { color: isDark ? '#041918' : '#FFFFFF' },
                            ]}
                          >
                            Buy / Sell
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            </>
          ) : (
            <>
              <View style={styles.linksHeader}>
                <Text style={type.sectionHeader}>Financials &amp; Valuation</Text>
                <Text style={[type.labelSmall, { color: colors.accent }]}>
                  TradingView
                </Text>
              </View>
              <View style={[styles.padH, { marginBottom: 14 }]}>
                <StockFundamentalsCard
                  ticker={stock.ticker}
                  tvSymbol={stock.tvSymbol}
                  compact
                />
              </View>
              <View style={styles.padH}>
                <TradingViewFinancials ticker={stock.ticker} height={540} />
              </View>
            </>
          )}
        </ResponsiveContainer>
      </ScrollView>

      {/* Sticky Bottom CTA Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
        ]}
      >
        <ResponsiveContainer>
          <View style={styles.bottomRow}>
            <Pressable
              onPress={() => router.push(`/links?ticker=${stock.ticker}`)}
              style={[
                styles.bottomSecondary,
                {
                  borderWidth: 0,
                  backgroundColor: colors.buttonSecondaryBg,
                },
              ]}
            >
              <Ionicons
                name="git-network-outline"
                size={18}
                color={colors.buttonSecondaryText}
              />
              <Text
                style={[type.labelLarge, { color: colors.buttonSecondaryText }]}
              >
                Supply Links
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setTradeStockTicker(null);
                setTradeSheetOpen(true);
              }}
              style={[
                styles.bottomPrimary,
                { backgroundColor: colors.accent },
              ]}
            >
              <Ionicons
                name="swap-horizontal"
                size={18}
                color={isDark ? '#041918' : '#FFFFFF'}
              />
              <Text
                style={[
                  type.labelLarge,
                  { color: isDark ? '#041918' : '#FFFFFF' },
                ]}
              >
                {preferredBroker
                  ? `Trade · ${BROKER_LABELS[preferredBroker]}`
                  : 'Buy / Sell'}
              </Text>
            </Pressable>
          </View>
        </ResponsiveContainer>
      </View>

      <BrokerTradeSheet
        visible={tradeSheetOpen}
        stock={tradeSheetStock}
        onClose={() => {
          setTradeSheetOpen(false);
          setTradeStockTicker(null);
        }}
      />

      <StockAiChatModal
        visible={chatOpen}
        stock={stock}
        onClose={() => setChatOpen(false)}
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
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    padding: 4,
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  bookmarkBtn: {
    padding: 6,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  heroPad: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectorChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  pctPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  padH: {
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  tfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  tfPills: {
    flexDirection: 'row',
    gap: 4,
  },
  tfBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  candleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  aiBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  linksActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  sectionTitle: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },
  aiCard: {
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  aiStripe: {
    width: 4,
  },
  aiBody: {
    flex: 1,
    padding: 16,
  },
  aiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  consensusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  aiExpanded: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: 'row',
    paddingVertical: 5,
  },
  linksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },
  splcSplitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingRight: 16,
  },
  splcLeftPane: {
    flex: 1.35,
    minWidth: 0,
  },
  splcRightPane: {
    width: 420,
  },
  splcStackedRightPane: {
    paddingHorizontal: 16,
    marginTop: 14,
  },
  peerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  roleBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  peerActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  peerOutlineBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  peerPrimaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 12,
  },
  bottomSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  bottomPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 14,
  },
});

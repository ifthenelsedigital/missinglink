// app/(tabs)/links.tsx
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { FormattedAiText } from '../../src/components/FormattedAiText';
import { MissingLinkLogo } from '../../src/components/MissingLinkLogo';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { RoleFilter, SupplyChainGraph } from '../../src/components/SupplyChainGraph';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import {
  getStockByTicker,
  hasStock,
  INDIAN_STOCKS,
  SupplyChainNode,
} from '../../src/data/indianStocks';
import {
  GeminiResearchResult,
  generateSupplyChainImpactAnalysis,
} from '../../src/services/geminiResearch';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../../src/theme/typography';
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

  const initialTicker =
    typeof params.ticker === 'string' && hasStock(params.ticker)
      ? params.ticker.toUpperCase()
      : 'TATAMOTORS';

  const activeMode: SplcMode =
    params.mode === 'path' || params.mode === 'ripple' ? params.mode : 'graph';

  const [companyQuery, setCompanyQuery] = useState('');
  const [spotlightTicker, setSpotlightTicker] = useState<string>('TATAMOTORS');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [selectedNodeTicker, setSelectedNodeTicker] = useState<string | null>(null);
  const [trail, setTrail] = useState<string[]>([initialTicker]);

  // Path Finder state
  const [pathSourceOverride, setPathSourceOverride] = useState<string | null>(null);
  const [pathTarget, setPathTarget] = useState<string>('ZOMATO');

  // Ripple AI state
  const [scenario, setScenario] = useState<'disruption' | 'boom'>('disruption');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiResults, setGeminiResults] = useState<
    Record<string, GeminiResearchResult>
  >({});

  const stock = getStockByTicker(initialTicker);
  const summary = useMemo(() => getSupplyChainSummary(stock), [stock]);
  const spotlightStock = getStockByTicker(spotlightTicker);
  const spotlightSummary = useMemo(
    () => getSupplyChainSummary(spotlightStock),
    [spotlightStock],
  );

  const filteredCompanies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    if (!q) return INDIAN_STOCKS;
    return INDIAN_STOCKS.filter(
      (s) =>
        s.ticker.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q),
    );
  }, [companyQuery]);

  const selectedNode =
    stock.supplyChain.find((n) => n.ticker === selectedNodeTicker) ??
    stock.supplyChain[0] ??
    null;

  const rankedNodes = useMemo(() => {
    const base =
      roleFilter === 'All'
        ? stock.supplyChain
        : stock.supplyChain.filter((n) => n.role === roleFilter);
    return [...base].sort((a, b) => b.weight - a.weight);
  }, [stock.supplyChain, roleFilter]);

  const effectiveSource = pathSourceOverride ?? stock.ticker;
  const effectiveTarget =
    pathTarget === effectiveSource
      ? effectiveSource === 'ZOMATO'
        ? 'RELIANCE'
        : 'ZOMATO'
      : pathTarget;

  const shortestPath = useMemo(
    () => findMissingLinkPath(effectiveSource, effectiveTarget),
    [effectiveSource, effectiveTarget],
  );

  const rippleItems = useMemo(
    () => simulateShockPropagation(stock.ticker, scenario),
    [stock.ticker, scenario],
  );

  const geminiKey = `${stock.ticker}:${scenario}`;
  const currentGemini = geminiResults[geminiKey] ?? null;

  const focusStock = (ticker: string, pushTrail = true) => {
    const next = getStockByTicker(ticker);
    setRoleFilter('All');
    setSelectedNodeTicker(next.supplyChain[0]?.ticker ?? null);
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

  const setSplcMode = (nextMode: SplcMode) => {
    router.setParams({ mode: nextMode });
  };

  const handleSwapPathEnds = () => {
    const nextSource = effectiveTarget;
    const nextTarget = effectiveSource;
    setPathSourceOverride(nextSource);
    setPathTarget(nextTarget);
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
        <ResponsiveContainer>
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
                          backgroundColor: colors.surface,
                          borderColor: colors.borderHighlight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.spotlightBtnText,
                          { color: colors.accent },
                        ]}
                      >
                        Find Link
                      </Text>
                    </Pressable>
                  </View>
                </View>
                <View style={styles.spotlightPillsWrap}>
                  {spotlightStock.supplyChain.slice(0, 5).map((node) => (
                    <Pressable
                      key={`spnode-${node.ticker}`}
                      onPress={() => router.push(`/stock/${node.ticker}`)}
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
                  ))}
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
                placeholder="Jump to company (e.g. HAL, BEL, RELIANCE)..."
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
                            ? colors.accentMuted
                            : colors.surface,
                          borderColor: active ? dotColor : colors.border,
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
                              ? colors.textPrimary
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
                  <SupplyChainGraph
                    stock={stock}
                    roleFilter={roleFilter}
                    selectedTicker={selectedNode?.ticker}
                    onNodeTap={(node) => setSelectedNodeTicker(node.ticker)}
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
                    Tap any node to inspect supply dependency · Use +/- to zoom
                  </Text>
                </View>
              </View>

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

                    <View style={styles.inspectorActions}>
                      {hasStock(selectedNode.ticker) && (
                        <Pressable
                          onPress={() => focusStock(selectedNode.ticker, true)}
                          style={[
                            styles.secondaryBtn,
                            { borderColor: colors.borderHighlight },
                          ]}
                        >
                          <Ionicons
                            name="locate-outline"
                            size={16}
                            color={colors.accent}
                          />
                          <Text
                            style={[
                              type.labelMedium,
                              {
                                color: colors.accent,
                                fontFamily: FontFamily.bold,
                              },
                            ]}
                          >
                            Focus Graph Here
                          </Text>
                        </Pressable>
                      )}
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
                    const selected = selectedNode?.ticker === node.ticker;
                    const color = roleColor(node.role);
                    const pct = Math.round(node.weight * 100);
                    return (
                      <Pressable
                        key={`${node.ticker}-${idx}`}
                        onPress={() => setSelectedNodeTicker(node.ticker)}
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
                        <View
                          style={[styles.dot, { backgroundColor: color }]}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={type.labelLarge} numberOfLines={1}>
                            {node.ticker} · {node.name}
                          </Text>
                          <Text style={type.bodySmall} numberOfLines={1}>
                            {node.role} · {node.exposure}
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
                  {INDIAN_STOCKS.map((s) => {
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
                  {INDIAN_STOCKS.map((s) => {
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
                        <View
                          key={`${step.fromTicker}-${step.toTicker}-${idx}`}
                          style={[
                            styles.inspectorCard,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.pathStepTop}>
                            <Text style={[type.labelLarge, { color: colors.accent }]}>
                              Hop {idx + 1}: {step.fromTicker} → {step.toTicker}
                            </Text>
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
                                  backgroundColor: colors.surfaceElevated,
                                  borderColor: colors.borderHighlight,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.accent },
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
                                  backgroundColor: colors.accentMuted,
                                  borderColor: colors.accent,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  type.labelSmall,
                                  { color: colors.accent },
                                ]}
                              >
                                Open Stock →
                              </Text>
                            </Pressable>
                          </View>
                        </View>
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

              <Text style={[type.sectionHeader, { marginTop: 16, marginBottom: 10 }]}>
                Propagated Ripple Exposure ({rippleItems.length})
              </Text>
              <View style={styles.tableGap}>
                {rippleItems.map((item) => {
                  const sevColor = severityColor(item.severity);
                  return (
                    <Pressable
                      key={`${item.tier}-${item.ticker}`}
                      onPress={() => router.push(`/stock/${item.ticker}`)}
                      style={[
                        styles.inspectorCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.rippleTop}>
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
        </ResponsiveContainer>
      </ScrollView>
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
});

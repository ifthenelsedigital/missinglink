// app/(tabs)/search.tsx
import React, { ComponentRef, useCallback, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { StockLogo } from '../../src/components/StockLogo';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import { TradingViewScreener } from '../../src/components/TradingViewWidget';
import { useStockDirectory } from '../../src/context/StockDirectoryContext';
import { IndianStock } from '../../src/data/indianStocks';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography } from '../../src/theme/typography';

const RECENT_TICKERS = ['RELIANCE', 'TCS', 'TATAMOTORS', 'HAL', 'ZOMATO'];

export default function SearchScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { stocks, sectors, getStock, hasStockInDirectory } = useStockDirectory();
  const type = useMemo(() => createTypography(colors), [colors]);
  const [query, setQuery] = useState('');
  const [browseTab, setBrowseTab] = useState<'directory' | 'screener'>('directory');
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }, []),
  );

  const trimmed = query.trim().toLowerCase();
  const exactUpperTicker = query
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9&-]/g, '');

  const matchedStocks = useMemo(() => {
    if (!trimmed) return [];
    return stocks
      .filter(
        (s) =>
          s.ticker.toLowerCase().includes(trimmed) ||
          s.name.toLowerCase().includes(trimmed) ||
          s.sector.toLowerCase().includes(trimmed) ||
          s.industry.toLowerCase().includes(trimmed) ||
          s.isin.toLowerCase().includes(trimmed) ||
          s.supplyChain.some(
            (n) =>
              n.ticker.toLowerCase().includes(trimmed) ||
              n.name.toLowerCase().includes(trimmed),
          ),
      )
      .slice(0, 45);
  }, [trimmed, stocks]);

  const recentStocks = useMemo(
    () => RECENT_TICKERS.map(getStock),
    [getStock],
  );

  const activeBtnText = isDark ? '#041918' : '#FFFFFF';
  const showDirectOpen =
    exactUpperTicker.length >= 2 && !hasStockInDirectory(exactUpperTicker);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {/* Search Bar Header */}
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
            <Pressable
              onPress={() => inputRef.current?.focus()}
              style={[
                styles.inputWrap,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={setQuery}
                placeholder={`Search ${stocks.length} NSE stocks, partners, sectors...`}
                placeholderTextColor={colors.textMuted}
                style={[type.bodyMedium, styles.input]}
                autoFocus
                autoCorrect={false}
                autoCapitalize="characters"
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons
                    name="close"
                    size={18}
                    color={colors.textSecondary}
                  />
                </Pressable>
              )}
            </Pressable>
            <ThemeToggleButton compact />
          </View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer maxWidth={880}>
          {trimmed === '' ? (
            <View style={styles.bodyPad}>
              {/* Mode Pill Switcher */}
              <View
                style={[
                  styles.modeBar,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => setBrowseTab('directory')}
                  style={[
                    styles.modeBtn,
                    browseTab === 'directory' && {
                      backgroundColor: colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.labelSmall,
                      {
                        color:
                          browseTab === 'directory'
                            ? activeBtnText
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    Directory
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setBrowseTab('screener')}
                  style={[
                    styles.modeBtn,
                    browseTab === 'screener' && {
                      backgroundColor: colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.labelSmall,
                      {
                        color:
                          browseTab === 'screener'
                            ? activeBtnText
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    India Screener (TradingView)
                  </Text>
                </Pressable>
              </View>

              {browseTab === 'directory' ? (
                <>
                  <Text style={[type.sectionHeader, styles.sectionTitle]}>
                    Recent Searches
                  </Text>
                  <View style={styles.gap8}>
                    {recentStocks.map((stock) => (
                      <SearchStockRow
                        key={stock.ticker}
                        stock={stock}
                        onPress={() => router.push(`/stock/${stock.ticker}`)}
                      />
                    ))}
                  </View>

                  <Text style={[type.sectionHeader, styles.sectionTitleTop]}>
                    Browse by Sector
                  </Text>
                  <View style={styles.sectorWrap}>
                    {sectors
                      .filter((s) => s !== 'All')
                      .map((sector) => (
                        <Pressable
                          key={sector}
                          onPress={() => setQuery(sector)}
                          style={[
                            styles.sectorPill,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              type.labelMedium,
                              { color: colors.textPrimary },
                            ]}
                          >
                            {sector}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                </>
              ) : (
                <View style={{ marginTop: 12 }}>
                  <TradingViewScreener height={480} />
                </View>
              )}
            </View>
          ) : matchedStocks.length === 0 ? (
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
                  name="search-outline"
                  size={34}
                  color={colors.textMuted}
                />
                <Text style={[type.headlineSmall, { marginTop: 12 }]}>
                  No match in Nifty 500 directory
                </Text>
                <Text
                  style={[
                    type.bodySmall,
                    { textAlign: 'center', marginTop: 6 },
                  ]}
                >
                  Open any listed BSE/NSE symbol directly with live TradingView charts and AI research.
                </Text>
                {showDirectOpen && (
                  <Pressable
                    onPress={() => router.push(`/stock/${exactUpperTicker}`)}
                    style={[
                      styles.directBtn,
                      { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text style={[type.labelLarge, { color: activeBtnText }]}>
                      Open {exactUpperTicker} →
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          ) : (
            <View style={styles.bodyPad}>
              {showDirectOpen && (
                <Pressable
                  onPress={() => router.push(`/stock/${exactUpperTicker}`)}
                  style={[
                    styles.rowCard,
                    {
                      backgroundColor: colors.accentMuted,
                      borderColor: colors.borderHighlight,
                      marginBottom: 12,
                    },
                  ]}
                >
                  <StockLogo ticker={exactUpperTicker} size={36} />
                  <View style={styles.meta}>
                    <Text style={type.labelLarge}>
                      Open ticker &quot;{exactUpperTicker}&quot; directly
                    </Text>
                    <Text style={type.bodySmall}>
                      Load live TradingView chart, AI chat &amp; web SPLC
                    </Text>
                  </View>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={colors.accent}
                  />
                </Pressable>
              )}

              <Text style={[type.sectionHeader, styles.sectionTitle]}>
                Stocks &amp; Supply Chain Matches ({matchedStocks.length})
              </Text>
              <View style={styles.gap8}>
                {matchedStocks.map((stock) => (
                  <SearchStockRow
                    key={stock.ticker}
                    stock={stock}
                    onPress={() => router.push(`/stock/${stock.ticker}`)}
                  />
                ))}
              </View>
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

function SearchStockRow({
  stock,
  onPress,
}: {
  stock: IndianStock;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const type = createTypography(colors);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.rowCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <StockLogo ticker={stock.ticker} name={stock.name} size={40} />
      <View style={styles.meta}>
        <Text style={type.labelLarge} numberOfLines={1}>
          {stock.name}
        </Text>
        <Text style={type.bodySmall} numberOfLines={1}>
          {stock.ticker} · {stock.exchange} · {stock.sector}
        </Text>
      </View>
      <View style={styles.priceCol}>
        <Text style={[type.labelSmall, { color: colors.accent }]}>
          SPLC
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 42,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  bodyPad: {
    padding: 16,
  },
  modeBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  sectionTitle: {
    marginBottom: 10,
  },
  sectionTitleTop: {
    marginTop: 22,
    marginBottom: 10,
  },
  gap8: {
    gap: 8,
  },
  sectorWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectorPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  priceCol: {
    alignItems: 'flex-end',
  },
  emptyWrap: {
    padding: 32,
    alignItems: 'center',
  },
  emptyCard: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  directBtn: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
});

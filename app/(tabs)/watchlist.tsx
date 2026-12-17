// app/(tabs)/watchlist.tsx
import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { StockLogo } from '../../src/components/StockLogo';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import { useAuth } from '../../src/context/AuthContext';
import { useStockDirectory } from '../../src/context/StockDirectoryContext';
import { useWatchlist } from '../../src/context/WatchlistContext';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../../src/theme/typography';

export default function WatchlistScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const type = useMemo(() => createTypography(colors), [colors]);
  const { tickers, remove } = useWatchlist();
  const { getStock } = useStockDirectory();

  const stocks = useMemo(() => tickers.map(getStock), [tickers, getStock]);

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
            <Text style={type.headlineMedium}>Watchlist</Text>
            <ThemeToggleButton compact />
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
                  ? 'Synced with Cloud Firestore'
                  : 'Guest watchlist · Sign in to sync across devices'}
              </Text>
              {!user && (
                <Text style={[type.labelSmall, { color: colors.accent }]}>
                  Sign in →
                </Text>
              )}
            </Pressable>

            {stocks.length === 0 ? (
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
                    Bookmark any NSE/BSE stock to open its live chart and supply
                    chain links quickly from here.
                  </Text>
                  <Pressable
                    onPress={() => router.push('/')}
                    style={[
                      styles.browseBtn,
                      { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text
                      style={[
                        type.labelLarge,
                        { color: isDark ? '#041918' : '#FFFFFF' },
                      ]}
                    >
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
                    {stocks.length} saved stocks
                  </Text>
                  <Text style={[type.bodySmall, { color: colors.textMuted }]}>
                    Tap any row for live TradingView price &amp; chart
                  </Text>
                </View>

                <View style={styles.rowsGap}>
                  {stocks.map((stock) => (
                    <Pressable
                      key={stock.ticker}
                      onPress={() => router.push(`/stock/${stock.ticker}`)}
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
                            {stock.ticker} · {stock.sector} ·{' '}
                            {stock.supplyChain.length > 0
                              ? `${stock.supplyChain.length} links`
                              : 'Live SPLC'}
                          </Text>
                          <Text
                            style={[
                              type.bodySmall,
                              { color: colors.textMuted, fontSize: 11 },
                            ]}
                            numberOfLines={1}
                          >
                            {stock.researchFocus}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => router.push(`/chart/${stock.ticker}`)}
                          style={[
                            styles.quickPill,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Ionicons
                            name="stats-chart"
                            size={14}
                            color={colors.accent}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            router.push(`/links?ticker=${stock.ticker}`)
                          }
                          style={[
                            styles.quickPill,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Ionicons
                            name="git-network-outline"
                            size={15}
                            color={colors.accent}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() => remove(stock.ticker)}
                          style={styles.iconAction}
                        >
                          <Ionicons
                            name="close"
                            size={18}
                            color={colors.textMuted}
                          />
                        </Pressable>
                      </Pressable>
                    ))}
                </View>
              </>
            )}
          </View>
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
    paddingVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    marginBottom: 14,
  },
  emptyWrap: {
    paddingTop: 40,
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
    marginBottom: 12,
  },
  rowsGap: {
    gap: 10,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.numBold,
    fontSize: 10,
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
});

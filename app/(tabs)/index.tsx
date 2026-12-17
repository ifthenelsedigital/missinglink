// app/(tabs)/index.tsx
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MissingLinkLogo } from '../../src/components/MissingLinkLogo';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { StockRowCard } from '../../src/components/StockRowCard';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import { TradingViewIndianIndices } from '../../src/components/TradingViewWidget';
import { useAuth } from '../../src/context/AuthContext';
import { INDIAN_STOCKS, SECTORS } from '../../src/data/indianStocks';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../../src/theme/typography';

const QUICK_FILTERS = ['All'] as const;

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const type = useMemo(() => createTypography(colors), [colors]);
  const { width } = useWindowDimensions();
  const [selectedFilter, setSelectedFilter] = useState<string>('All');

  const isWide = width >= 760;

  const filteredStocks = useMemo(() => {
    const base = [...INDIAN_STOCKS];
    if (selectedFilter === 'All') return base;
    return base.filter((s) => s.sector === selectedFilter);
  }, [selectedFilter]);

  const filterOptions = [
    ...QUICK_FILTERS,
    ...SECTORS.filter((s) => s !== 'All'),
  ];

  const primaryBtnText = isDark ? '#041918' : '#FFFFFF';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {/* Clean Solid Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <ResponsiveContainer style={styles.headerInnerWrap}>
          <View style={styles.headerRow}>
            <View style={styles.brandRow}>
              <MissingLinkLogo size={30} />
              <Text style={type.headlineMedium}>Missing Link</Text>
            </View>
            <View style={styles.headerActions}>
              <ThemeToggleButton compact />
              <Pressable
                onPress={() => router.push('/auth')}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    position: 'relative',
                  },
                ]}
              >
                <Ionicons
                  name={user ? 'person' : 'person-outline'}
                  size={18}
                  color={user ? colors.accent : colors.textPrimary}
                />
                {user && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 5,
                      right: 5,
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: colors.positive,
                    }}
                  />
                )}
              </Pressable>
            </View>
          </View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer>
          {/* Search Trigger + NSE/BSE Index Points */}
          <View style={styles.topPad}>
            <Pressable
              onPress={() => router.push('/search')}
              style={[
                styles.searchTrigger,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <Text
                style={[
                  type.bodyMedium,
                  { color: colors.textMuted, flex: 1 },
                ]}
                numberOfLines={1}
              >
                Search NSE &amp; BSE stocks, suppliers, sectors...
              </Text>
            </Pressable>

            <View style={{ marginTop: 12 }}>
              <TradingViewIndianIndices height={104} />
            </View>
          </View>

          {/* Stocks Section + Filter Pills */}
          <View style={styles.stocksHeaderRow}>
            <Text style={type.sectionHeader}>
              Research &amp; Supply Chain Directory
            </Text>
            <Text
              style={[
                type.labelSmall,
                { color: colors.accent, fontSize: 12 },
              ]}
            >
              {filteredStocks.length} stocks
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {filterOptions.map((opt) => {
              const active = opt === selectedFilter;
              return (
                <Pressable
                  key={opt}
                  onPress={() => setSelectedFilter(opt)}
                  style={[
                    styles.filterChip,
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
                        color: active ? primaryBtnText : colors.textSecondary,
                        fontFamily: active
                          ? FontFamily.bold
                          : FontFamily.medium,
                      },
                    ]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Responsive Stocks Grid / List */}
          <View
            style={[
              styles.stocksList,
              isWide && styles.stocksGrid,
            ]}
          >
            {filteredStocks.map((stock) => (
              <View
                key={stock.ticker}
                style={isWide ? styles.gridItem : styles.listItem}
              >
                <StockRowCard
                  stock={stock}
                  onPress={() => router.push(`/stock/${stock.ticker}`)}
                />
              </View>
            ))}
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
    paddingVertical: 11,
  },
  headerInnerWrap: {
    width: '100%',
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    padding: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  topPad: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
  },
  stocksHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  stocksList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  stocksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  listItem: {
    width: '100%',
  },
  gridItem: {
    width: '49%',
  },
});

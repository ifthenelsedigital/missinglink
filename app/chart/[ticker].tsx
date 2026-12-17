// app/chart/[ticker].tsx
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ResponsiveContainer } from '../../src/components/ResponsiveContainer';
import { ThemeToggleButton } from '../../src/components/ThemeToggleButton';
import { TradingViewChart } from '../../src/components/TradingViewWidget';
import { useStockDirectory } from '../../src/context/StockDirectoryContext';
import { useTheme } from '../../src/theme/ThemeContext';
import { createTypography } from '../../src/theme/typography';

export default function FullChartScreen() {
  const router = useRouter();
  const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const { colors } = useTheme();
  const type = useMemo(() => createTypography(colors), [colors]);
  const { getStock } = useStockDirectory();

  const stock = getStock(typeof ticker === 'string' ? ticker : 'RELIANCE');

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
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={type.headlineSmall}>{stock.ticker}</Text>
                <Text style={[type.labelSmall, { color: colors.accent }]}>
                  {stock.exchange}
                </Text>
              </View>
              <Text style={type.bodySmall} numberOfLines={1}>
                {stock.name} · {stock.sector}
              </Text>
            </View>
            <ThemeToggleButton compact />
          </View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer maxWidth={1120}>
          <View style={styles.tvContainer}>
            <TradingViewChart ticker={stock.ticker} height={560} />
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  tvContainer: {
    paddingHorizontal: 12,
    paddingTop: 14,
  },
});

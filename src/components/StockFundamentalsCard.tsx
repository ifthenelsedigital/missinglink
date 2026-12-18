// src/components/StockFundamentalsCard.tsx
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  fetchStockFundamentals,
  formatMarketCapCr,
  formatPriceInr,
  formatRatio,
  formatSignedPct,
  StockFundamentals,
} from '../services/fundamentalsService';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

interface StockFundamentalsCardProps {
  ticker: string;
  tvSymbol?: string;
  onOpenStatements?: () => void;
  compact?: boolean;
}

export function StockFundamentalsCard({
  ticker,
  tvSymbol,
  onOpenStatements,
  compact = false,
}: StockFundamentalsCardProps) {
  const { colors } = useTheme();
  const [loadedState, setLoadedState] = useState<{
    ticker: string;
    res: StockFundamentals | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStockFundamentals(ticker, tvSymbol).then((res) => {
      if (!cancelled) {
        setLoadedState({ ticker, res });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ticker, tvSymbol]);

  const loading = loadedState?.ticker !== ticker;
  const data = loadedState?.ticker === ticker ? loadedState.res : null;

  const revGrowth = data?.revenueYoyGrowth ?? null;
  const revTrendUp = (revGrowth ?? 0) >= 0;

  const tiles: { label: string; value: string; tone?: string }[] = data
    ? [
        {
          label: 'Market Cap',
          value: formatMarketCapCr(data.marketCap),
        },
        {
          label: 'P/E (TTM)',
          value: formatRatio(data.peRatio, 'x'),
        },
        {
          label: 'ROE',
          value:
            data.roe !== null ? `${data.roe.toFixed(2)}%` : 'N/A',
          tone:
            data.roe === null
              ? undefined
              : data.roe >= 15
              ? colors.positive
              : data.roe < 5
              ? colors.warning
              : undefined,
        },
        {
          label: 'Debt / Equity',
          value: formatRatio(data.debtToEquity),
          tone:
            data.debtToEquity === null
              ? undefined
              : data.debtToEquity <= 0.5
              ? colors.positive
              : data.debtToEquity > 1.5
              ? colors.warning
              : undefined,
        },
        {
          label: 'Revenue (TTM)',
          value: formatMarketCapCr(data.revenueTtm),
        },
        {
          label: 'Net Profit YoY',
          value: formatSignedPct(data.netIncomeYoyGrowth),
          tone:
            data.netIncomeYoyGrowth === null
              ? undefined
              : data.netIncomeYoyGrowth >= 0
              ? colors.positive
              : colors.negative,
        },
        {
          label: 'Operating Margin',
          value:
            data.operatingMargin !== null
              ? `${data.operatingMargin.toFixed(2)}%`
              : 'N/A',
        },
        {
          label: 'Net Margin',
          value:
            data.netMargin !== null
              ? `${data.netMargin.toFixed(2)}%`
              : 'N/A',
        },
        ...(!compact
          ? [
              {
                label: 'P/B Ratio',
                value: formatRatio(data.pbRatio, 'x'),
              },
              {
                label: 'EPS (TTM)',
                value: formatPriceInr(data.epsTtm),
              },
              {
                label: 'Dividend Yield',
                value:
                  data.dividendYield !== null
                    ? `${data.dividendYield.toFixed(2)}%`
                    : 'N/A',
              },
              {
                label: '1Y Return',
                value: formatSignedPct(data.perf1Y),
                tone:
                  data.perf1Y === null
                    ? undefined
                    : data.perf1Y >= 0
                    ? colors.positive
                    : colors.negative,
              },
            ]
          : []),
      ]
    : [];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Key Fundamentals
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Valuation, profitability &amp; leverage snapshot
          </Text>
        </View>

        {revGrowth !== null && (
          <View
            style={[
              styles.trendPill,
              {
                backgroundColor: revTrendUp
                  ? 'rgba(5, 150, 105, 0.12)'
                  : 'rgba(220, 38, 38, 0.12)',
                borderColor: revTrendUp ? colors.positive : colors.negative,
              },
            ]}
          >
            <Ionicons
              name={revTrendUp ? 'trending-up' : 'trending-down'}
              size={12}
              color={revTrendUp ? colors.positive : colors.negative}
            />
            <Text
              style={[
                styles.trendText,
                { color: revTrendUp ? colors.positive : colors.negative },
              ]}
            >
              Rev {formatSignedPct(revGrowth)} YoY
            </Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Loading live financial ratios for {ticker}...
          </Text>
        </View>
      ) : data ? (
        <View style={styles.grid}>
          {tiles.map((item) => (
            <View
              key={item.label}
              style={[
                styles.tile,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.tileLabel, { color: colors.textMuted }]}>
                {item.label}
              </Text>
              <Text
                style={[
                  styles.tileValue,
                  { color: item.tone ?? colors.textPrimary },
                ]}
                numberOfLines={1}
              >
                {item.value}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Live ratio snapshot unavailable for {ticker} right now.
        </Text>
      )}

      {onOpenStatements && (
        <Pressable
          onPress={onOpenStatements}
          style={[
            styles.ctaRow,
            {
              backgroundColor: colors.buttonSecondaryBg,
              borderWidth: 0,
            },
          ]}
        >
          <Text style={[styles.ctaText, { color: colors.buttonSecondaryText }]}>
            Open Full Financial Statements
          </Text>
          <Ionicons
            name="chevron-forward"
            size={15}
            color={colors.buttonSecondaryText}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 11.5,
    marginTop: 2,
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  trendText: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    width: '31%',
    minWidth: 104,
    flexGrow: 1,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 3,
  },
  tileLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 10.5,
  },
  tileValue: {
    fontFamily: FontFamily.numBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  ctaText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12.5,
  },
});

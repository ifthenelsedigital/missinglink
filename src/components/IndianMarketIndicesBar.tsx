// src/components/IndianMarketIndicesBar.tsx
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SvgUri } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

const SCANNER_URL = 'https://scanner.tradingview.com/india/scan';
const POLL_INTERVAL_MS = 60_000;

interface IndexSpec {
  symbol: string;
  label: string;
  exchange: string;
  badge: string;
  fallbackLogoUrl: string;
}

const INDEX_SPECS: IndexSpec[] = [
  {
    symbol: 'BSE:SENSEX',
    label: 'SENSEX',
    exchange: 'BSE',
    badge: '30',
    fallbackLogoUrl:
      'https://s3-symbol-logo.tradingview.com/indices/bse-sensex--big.svg',
  },
  {
    symbol: 'NSE:NIFTY',
    label: 'NIFTY 50',
    exchange: 'NSE',
    badge: '50',
    fallbackLogoUrl:
      'https://s3-symbol-logo.tradingview.com/indices/nifty-50--big.svg',
  },
  {
    symbol: 'NSE:BANKNIFTY',
    label: 'NIFTY BANK',
    exchange: 'NSE',
    badge: 'BK',
    fallbackLogoUrl:
      'https://s3-symbol-logo.tradingview.com/indices/nifty-bank-index--big.svg',
  },
];

interface IndexQuote {
  symbol: string;
  close: number | null;
  change: number | null;
  changeAbs: number | null;
  logoUrl: string;
}

interface ScannerRow {
  s?: string;
  d?: (string | number | null)[];
}

function IndexLogo({
  uri,
  badge,
}: {
  uri: string;
  badge: string;
}) {
  const { colors } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (!uri || failedUri === uri) {
    return (
      <View
        style={[
          styles.logoFallback,
          { backgroundColor: colors.accentMuted, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.logoFallbackText, { color: colors.accent }]}>
          {badge}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.logoWrap, { borderColor: colors.border }]}>
      {Platform.OS === 'web' ? (
        <Image
          source={{ uri }}
          style={styles.logoImg}
          resizeMode="cover"
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <SvgUri
          uri={uri}
          width={22}
          height={22}
          onError={() => setFailedUri(uri)}
        />
      )}
    </View>
  );
}

export function IndianMarketIndicesBar() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 560;

  const [quotesBySymbol, setQuotesBySymbol] = useState<
    Record<string, IndexQuote>
  >({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadIndices = async () => {
      try {
        const res = await fetch(SCANNER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({
            symbols: {
              tickers: INDEX_SPECS.map((s) => s.symbol),
              query: { types: [] },
            },
            columns: ['name', 'close', 'change', 'change_abs', 'logoid'],
          }),
        });

        if (!res.ok) return;
        const payload = (await res.json()) as { data?: ScannerRow[] };
        if (cancelled || !Array.isArray(payload.data)) return;

        const next: Record<string, IndexQuote> = {};
        for (const row of payload.data) {
          const sym = typeof row.s === 'string' ? row.s : '';
          const spec = INDEX_SPECS.find((s) => s.symbol === sym);
          if (!spec || !Array.isArray(row.d)) continue;

          const close = typeof row.d[1] === 'number' ? row.d[1] : null;
          const change = typeof row.d[2] === 'number' ? row.d[2] : null;
          const changeAbs = typeof row.d[3] === 'number' ? row.d[3] : null;
          const logoid = typeof row.d[4] === 'string' ? row.d[4].trim() : '';

          next[sym] = {
            symbol: sym,
            close,
            change,
            changeAbs,
            logoUrl: logoid
              ? `https://s3-symbol-logo.tradingview.com/${logoid}--big.svg`
              : spec.fallbackLogoUrl,
          };
        }

        setQuotesBySymbol(next);
      } catch {
        // Keep previously loaded values on transient network issues
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadIndices();
    const timer = setInterval(() => {
      void loadIndices();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const renderTile = (spec: IndexSpec, index: number) => {
    const quote = quotesBySymbol[spec.symbol];
    const close = quote?.close ?? null;
    const change = quote?.change ?? null;
    const changeAbs = quote?.changeAbs ?? null;
    const logoUrl = quote?.logoUrl ?? spec.fallbackLogoUrl;
    const hasNumbers = close !== null && change !== null && changeAbs !== null;
    const isUp = (change ?? 0) >= 0;
    const trendColor = isUp ? colors.positive : colors.negative;
    const sign = isUp ? '+' : '';
    const showDivider = index < INDEX_SPECS.length - 1;

    return (
      <View
        key={spec.symbol}
        style={[
          styles.tile,
          isWide ? styles.tileWide : styles.tileCompact,
          showDivider && {
            borderRightWidth: 1,
            borderRightColor: colors.border,
          },
        ]}
      >
        <View style={styles.tileHeader}>
          <IndexLogo uri={logoUrl} badge={spec.badge} />
          <View style={styles.labelRow}>
            <Text
              style={[styles.labelText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {spec.label}
            </Text>
            <Text style={[styles.exchangeText, { color: colors.textMuted }]}>
              {spec.exchange}
            </Text>
          </View>
        </View>

        {hasNumbers ? (
          <View style={styles.metricsWrap}>
            <Text
              style={[styles.pointsText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {close.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <View style={styles.changeRow}>
              <Ionicons
                name={isUp ? 'caret-up' : 'caret-down'}
                size={12}
                color={trendColor}
              />
              <Text
                style={[styles.changeText, { color: trendColor }]}
                numberOfLines={1}
              >
                {`${sign}${change.toFixed(2)}% (${sign}${changeAbs.toFixed(2)})`}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.loadingRow}>
            {loading ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Text style={[styles.unavailableText, { color: colors.textMuted }]}>
                Quote unavailable
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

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
      {isWide ? (
        <View style={styles.rowWide}>
          {INDEX_SPECS.map((spec, idx) => renderTile(spec, idx))}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rowScroll}
        >
          {INDEX_SPECS.map((spec, idx) => renderTile(spec, idx))}
        </ScrollView>
      )}

      <View
        style={[
          styles.footer,
          { borderTopColor: colors.border },
        ]}
      >
        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          Data by TradingView
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  rowWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  rowScroll: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  tile: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: 'space-between',
    gap: 6,
  },
  tileWide: {
    flex: 1,
  },
  tileCompact: {
    minWidth: 168,
  },
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: 22,
    height: 22,
  },
  logoFallback: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFallbackText: {
    fontFamily: FontFamily.numBold,
    fontSize: 9,
  },
  labelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    minWidth: 0,
  },
  labelText: {
    fontFamily: FontFamily.bold,
    fontSize: 12.5,
  },
  exchangeText: {
    fontFamily: FontFamily.medium,
    fontSize: 10.5,
  },
  metricsWrap: {
    gap: 2,
  },
  pointsText: {
    fontFamily: FontFamily.numBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  changeText: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  loadingRow: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  unavailableText: {
    fontFamily: FontFamily.regular,
    fontSize: 11.5,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'flex-end',
  },
  footerText: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
  },
});

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useStockDirectory } from '../context/StockDirectoryContext';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

export function toTradingViewSymbol(ticker: string, tvSymbol?: string): string {
  if (tvSymbol && (tvSymbol.startsWith('BSE:') || tvSymbol.startsWith('NSE:'))) {
    return tvSymbol;
  }
  const clean = ticker.trim().toUpperCase();
  if (clean === 'M&M') {
    return 'BSE:M_M';
  }
  if (clean === 'ZOMATO') {
    return 'BSE:ETERNAL';
  }
  if (clean === 'TATAMOTORS') {
    return 'BSE:TMPV';
  }
  return `BSE:${clean.replace(/[&-]/g, '_')}`;
}

interface TradingViewWidgetProps {
  ticker: string;
  height?: number;
}

function wrapWidgetHtml(
  scriptSrc: string,
  config: Record<string, unknown>,
  linkHref: string,
  isDark: boolean,
  bgHex: string,
): string {
  const linkColor = isDark ? '#2DD4BF' : '#0D9488';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';
  const configJson = JSON.stringify(config);

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 100%;
        height: 100%;
        background: ${bgHex};
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .tradingview-widget-container {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
      }
      .tradingview-widget-container__widget {
        flex: 1;
        width: 100%;
        min-height: 0;
      }
      .tradingview-widget-copyright {
        height: auto !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 3px 10px !important;
        font-size: 10px !important;
        line-height: 14px !important;
        text-align: right !important;
        flex-shrink: 0 !important;
        color: ${mutedColor} !important;
        background: ${bgHex} !important;
      }
      .tradingview-widget-copyright a {
        color: ${linkColor};
        text-decoration: none;
        font-weight: 500;
      }
    </style>
  </head>
  <body>
    <div class="tradingview-widget-container">
      <div class="tradingview-widget-container__widget"></div>
      <div class="tradingview-widget-copyright">
        <a href="${linkHref}" rel="noopener nofollow" target="_blank">
          <span>Data by TradingView</span>
        </a>
      </div>
      <script type="text/javascript" src="${scriptSrc}" async>
${configJson}
      </script>
    </div>
  </body>
</html>`;
}

function TradingViewEmbedFrame({
  html,
  height,
  title,
}: {
  html: string;
  height: number;
  title: string;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.wrapper,
        {
          height,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.frameArea}>
        {Platform.OS === 'web' ? (
          React.createElement('iframe', {
            srcDoc: html,
            title,
            style: {
              width: '100%',
              height: '100%',
              border: 'none',
              backgroundColor: colors.surface,
            },
            sandbox: 'allow-scripts allow-same-origin allow-popups',
          })
        ) : (
          <WebView
            source={{ html }}
            style={[styles.webview, { backgroundColor: colors.surface }]}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
          />
        )}
      </View>
    </View>
  );
}

export function TradingViewIndianIndices({
  height = 104,
}: {
  height?: number;
}) {
  const { isDark, colors } = useTheme();
  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-tickers.js',
        {
          symbols: [
            { proName: 'BSE:SENSEX', description: 'SENSEX' },
            { proName: 'BSE:BSE500', description: 'BSE 500' },
          ],
          colorTheme: isDark ? 'dark' : 'light',
          isTransparent: true,
          showSymbolLogo: true,
          locale: 'en',
        },
        'https://www.tradingview.com/markets/indices/',
        isDark,
        colors.surface,
      ),
    [isDark, colors.surface],
  );

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title="Indian Market Indices"
    />
  );
}

export function TradingViewTickerTape({ height = 74 }: { height?: number }) {
  const { isDark, colors } = useTheme();
  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js',
        {
          symbols: [
            { proName: 'BSE:SENSEX', title: 'SENSEX' },
            { proName: 'BSE:BSE500', title: 'BSE 500' },
            { proName: 'BSE:RELIANCE', title: 'RELIANCE' },
            { proName: 'BSE:TCS', title: 'TCS' },
            { proName: 'BSE:HDFCBANK', title: 'HDFC BANK' },
            { proName: 'BSE:INFY', title: 'INFOSYS' },
            { proName: 'BSE:ICICIBANK', title: 'ICICI BANK' },
            { proName: 'BSE:BHARTIARTL', title: 'AIRTEL' },
            { proName: 'BSE:TMPV', title: 'TATA MOTORS' },
            { proName: 'BSE:HAL', title: 'HAL' },
          ],
          showSymbolLogo: true,
          isTransparent: false,
          displayMode: 'regular',
          colorTheme: isDark ? 'dark' : 'light',
          locale: 'en',
        },
        'https://www.tradingview.com/markets/stocks-india/',
        isDark,
        colors.surface,
      ),
    [isDark, colors.surface],
  );

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title="Indian Market Ticker Tape"
    />
  );
}

interface ScannerQuote {
  close: number | null;
  change: number | null;
  changeAbs: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  high52W: number | null;
  low52W: number | null;
  marketCap: number | null;
  peRatio: number | null;
  perfW: number | null;
  perf1M: number | null;
  perf6M: number | null;
  perfY: number | null;
}

function formatInr(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `₹${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMarketCapCr(val: number | null): string {
  if (val === null || !Number.isFinite(val) || val <= 0) return 'N/A';
  const cr = val / 1e7;
  if (cr >= 100000) return `₹${(cr / 100000).toFixed(2)}L Cr`;
  return `₹${cr.toLocaleString('en-IN', { maximumFractionDigits: 0 })} Cr`;
}

function formatPerf(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${val >= 0 ? '+' : ''}${val.toFixed(2)}%`;
}

function NseOnlyMarketCard({
  tvSymbol,
  name,
  mode,
  height,
}: {
  tvSymbol: string;
  name: string;
  mode: 'overview' | 'chart' | 'financials';
  height: number;
}) {
  const { colors, isDark } = useTheme();
  const [quote, setQuote] = useState<ScannerQuote | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch('https://scanner.tradingview.com/india/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({
            symbols: { tickers: [tvSymbol], query: { types: [] } },
            columns: [
              'name',
              'description',
              'close',
              'change',
              'change_abs',
              'open',
              'high',
              'low',
              'volume',
              'price_52_week_high',
              'price_52_week_low',
              'market_cap_basic',
              'price_earnings_ttm',
              'Perf.W',
              'Perf.1M',
              'Perf.6M',
              'Perf.Y',
            ],
          }),
        });
        if (!res.ok) return;
        const payload = (await res.json()) as {
          data?: { d?: (string | number | null)[] }[];
        };
        const d = payload.data?.[0]?.d;
        if (!cancelled && Array.isArray(d)) {
          const num = (idx: number) =>
            typeof d[idx] === 'number' ? (d[idx] as number) : null;
          setQuote({
            close: num(2),
            change: num(3),
            changeAbs: num(4),
            open: num(5),
            high: num(6),
            low: num(7),
            volume: num(8),
            high52W: num(9),
            low52W: num(10),
            marketCap: num(11),
            peRatio: num(12),
            perfW: num(13),
            perf1M: num(14),
            perf6M: num(15),
            perfY: num(16),
          });
        }
      } catch {
        // Keep card readable with external link if scanner request fails
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [tvSymbol]);

  const isUp = (quote?.change ?? 0) >= 0;
  const trendColor = isUp ? colors.positive : colors.negative;
  const sign = isUp ? '+' : '';
  const tvUrl = `https://www.tradingview.com/symbols/${tvSymbol.replace(':', '-')}/`;

  return (
    <View
      style={[
        styles.wrapper,
        styles.nseCard,
        {
          minHeight: Math.min(height, 340),
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.nseTopRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={[styles.nseName, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text style={[styles.nseSub, { color: colors.textMuted }]}>
            {tvSymbol} · NSE-Only Listing
          </Text>
        </View>
        <View
          style={[
            styles.nseBadge,
            { backgroundColor: colors.accentMuted, borderColor: colors.borderHighlight },
          ]}
        >
          <Text style={[styles.nseBadgeText, { color: colors.accent }]}>
            {mode === 'financials' ? 'Fundamentals' : 'Live Quote'}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.nseCenterBox}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.nseSub, { color: colors.textSecondary, marginTop: 8 }]}>
            Fetching live NSE data for {tvSymbol}...
          </Text>
        </View>
      ) : quote && quote.close !== null ? (
        <View style={styles.nseBody}>
          <View style={styles.nsePriceRow}>
            <Text style={[styles.nsePrice, { color: colors.textPrimary }]}>
              {formatInr(quote.close)}
            </Text>
            {quote.change !== null && quote.changeAbs !== null && (
              <View style={styles.nseChangeWrap}>
                <Ionicons
                  name={isUp ? 'caret-up' : 'caret-down'}
                  size={13}
                  color={trendColor}
                />
                <Text style={[styles.nseChange, { color: trendColor }]}>
                  {`${sign}${quote.change.toFixed(2)}% (${sign}${quote.changeAbs.toFixed(2)})`}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.nseMetricsGrid}>
            {[
              ['Market Cap', formatMarketCapCr(quote.marketCap)],
              [
                'P/E (TTM)',
                quote.peRatio !== null ? quote.peRatio.toFixed(2) : 'N/A',
              ],
              ['Day Range', `${formatInr(quote.low)} - ${formatInr(quote.high)}`],
              [
                '52W Range',
                `${formatInr(quote.low52W)} - ${formatInr(quote.high52W)}`,
              ],
              [
                'Volume',
                quote.volume !== null
                  ? quote.volume.toLocaleString('en-IN')
                  : 'N/A',
              ],
              ['Open', formatInr(quote.open)],
            ].map(([label, value]) => (
              <View
                key={label}
                style={[
                  styles.nseMetricTile,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.nseMetricLabel, { color: colors.textMuted }]}>
                  {label}
                </Text>
                <Text
                  style={[styles.nseMetricVal, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {value}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.nsePerfRow}>
            {(
              [
                ['1W', quote.perfW],
                ['1M', quote.perf1M],
                ['6M', quote.perf6M],
                ['1Y', quote.perfY],
              ] as const
            ).map(([period, val]) => {
              const pColor =
                val === null
                  ? colors.textMuted
                  : val >= 0
                  ? colors.positive
                  : colors.negative;
              return (
                <View
                  key={period}
                  style={[
                    styles.nsePerfPill,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.nseMetricLabel, { color: colors.textMuted }]}>
                    {period}
                  </Text>
                  <Text style={[styles.nsePerfVal, { color: pColor }]}>
                    {formatPerf(val)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={styles.nseCenterBox}>
          <Text style={[styles.nseSub, { color: colors.textSecondary, textAlign: 'center' }]}>
            Live quote preview unavailable for {tvSymbol}. Open on TradingView directly below.
          </Text>
        </View>
      )}

      <View style={styles.nseFooterRow}>
        <Pressable
          onPress={() => Linking.openURL(tvUrl)}
          style={[styles.nseCtaBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons
            name="open-outline"
            size={14}
            color={isDark ? '#041918' : '#FFFFFF'}
          />
          <Text
            style={[
              styles.nseCtaText,
              { color: isDark ? '#041918' : '#FFFFFF' },
            ]}
          >
            Open Interactive Chart on TradingView
          </Text>
        </Pressable>
        <Text style={[styles.nseAttrText, { color: colors.textMuted }]}>
          Data by TradingView
        </Text>
      </View>
    </View>
  );
}

export function TradingViewSymbolOverview({
  ticker,
  name,
  height = 380,
}: {
  ticker: string;
  name: string;
  height?: number;
}) {
  const { isDark, colors } = useTheme();
  const { getStock, hasStockInDirectory } = useStockDirectory();
  const clean = ticker.trim().toUpperCase();
  const dirStock = hasStockInDirectory(clean) ? getStock(clean) : null;
  const tvSymbol = useMemo(
    () => toTradingViewSymbol(ticker, dirStock?.tvSymbol),
    [ticker, dirStock?.tvSymbol],
  );
  const resolvedName = name || dirStock?.name || ticker;

  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js',
        {
          symbols: [[resolvedName, `${tvSymbol}|1M`]],
          chartOnly: false,
          width: '100%',
          height: '100%',
          locale: 'en',
          colorTheme: isDark ? 'dark' : 'light',
          autosize: true,
          showVolume: false,
          showMA: false,
          hideDateRanges: false,
          hideMarketStatus: false,
          hideSymbolLogo: false,
          scalePosition: 'right',
          scaleMode: 'Normal',
          fontFamily:
            '-apple-system, BlinkMacSystemFont, Trebuchet MS, Roboto, Ubuntu, sans-serif',
          fontSize: '11',
          noTimeScale: false,
          valuesTracking: '1',
          changeMode: 'price-and-percent',
          chartType: 'area',
          lineColor: colors.accent,
          topColor: isDark
            ? 'rgba(20, 184, 166, 0.28)'
            : 'rgba(13, 148, 136, 0.20)',
          bottomColor: 'rgba(20, 184, 166, 0.0)',
          backgroundColor: colors.surface,
          gridLineColor: isDark
            ? 'rgba(20, 184, 166, 0.08)'
            : 'rgba(13, 148, 136, 0.08)',
          watchlistTabs: [],
        },
        `https://www.tradingview.com/symbols/${encodeURIComponent(tvSymbol)}/`,
        isDark,
        colors.surface,
      ),
    [tvSymbol, resolvedName, isDark, colors.accent, colors.surface],
  );

  if (tvSymbol.startsWith('NSE:')) {
    return (
      <NseOnlyMarketCard
        tvSymbol={tvSymbol}
        name={resolvedName}
        mode="overview"
        height={height}
      />
    );
  }

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title={`${tvSymbol} Overview`}
    />
  );
}

const DEFAULT_QUOTE_GROUPS = [
  {
    name: 'Indices & Leaders',
    symbols: [
      { name: 'BSE:SENSEX', displayName: 'S&P BSE SENSEX' },
      { name: 'BSE:BSE500', displayName: 'S&P BSE 500' },
      { name: 'BSE:RELIANCE', displayName: 'Reliance Industries' },
      { name: 'BSE:BHARTIARTL', displayName: 'Bharti Airtel' },
      { name: 'BSE:LT', displayName: 'Larsen & Toubro' },
    ],
  },
  {
    name: 'IT & Digital',
    symbols: [
      { name: 'BSE:TCS', displayName: 'Tata Consultancy Services' },
      { name: 'BSE:INFY', displayName: 'Infosys' },
      { name: 'BSE:ETERNAL', displayName: 'Eternal Ltd.' },
    ],
  },
  {
    name: 'Banking & Finance',
    symbols: [
      { name: 'BSE:HDFCBANK', displayName: 'HDFC Bank' },
      { name: 'BSE:ICICIBANK', displayName: 'ICICI Bank' },
      { name: 'BSE:BAJFINANCE', displayName: 'Bajaj Finance' },
    ],
  },
  {
    name: 'Auto, Defence & Pharma',
    symbols: [
      { name: 'BSE:TMPV', displayName: 'Tata Motors PV' },
      { name: 'BSE:M_M', displayName: 'Mahindra & Mahindra' },
      { name: 'BSE:MARUTI', displayName: 'Maruti Suzuki' },
      { name: 'BSE:HAL', displayName: 'Hindustan Aeronautics' },
      { name: 'BSE:BEL', displayName: 'Bharat Electronics' },
      { name: 'BSE:TATASTEEL', displayName: 'Tata Steel' },
      { name: 'BSE:SUNPHARMA', displayName: 'Sun Pharma' },
    ],
  },
];

export function TradingViewMarketQuotes({
  tickers,
  height = 420,
}: {
  tickers?: string[];
  height?: number;
}) {
  const { isDark, colors } = useTheme();
  const tickersKey = tickers ? tickers.join(',') : '';

  const html = useMemo(() => {
    const groups = tickersKey
      ? [
          {
            name: 'My Watchlist',
            symbols: tickersKey.split(',').map((t) => ({
              name: toTradingViewSymbol(t),
              displayName: t,
            })),
          },
        ]
      : DEFAULT_QUOTE_GROUPS;

    return wrapWidgetHtml(
      'https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js',
      {
        width: '100%',
        height: '100%',
        symbolsGroups: groups,
        showSymbolLogo: true,
        isTransparent: false,
        colorTheme: isDark ? 'dark' : 'light',
        locale: 'en',
        backgroundColor: colors.surface,
      },
      'https://www.tradingview.com/markets/stocks-india/',
      isDark,
      colors.surface,
    );
  }, [tickersKey, isDark, colors.surface]);

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title="Indian Market Quotes"
    />
  );
}

export function TradingViewScreener({ height = 460 }: { height?: number }) {
  const { isDark, colors } = useTheme();

  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-screener.js',
        {
          width: '100%',
          height: '100%',
          defaultColumn: 'overview',
          defaultScreen: 'most_capitalized',
          market: 'india',
          showToolbar: true,
          colorTheme: isDark ? 'dark' : 'light',
          locale: 'en',
        },
        'https://www.tradingview.com/screener/',
        isDark,
        colors.surface,
      ),
    [isDark, colors.surface],
  );

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title="India Stock Screener"
    />
  );
}

export function TradingViewChart({
  ticker,
  height = 460,
}: TradingViewWidgetProps) {
  const { isDark, colors } = useTheme();
  const { getStock, hasStockInDirectory } = useStockDirectory();
  const clean = ticker.trim().toUpperCase();
  const dirStock = hasStockInDirectory(clean) ? getStock(clean) : null;
  const tvSymbol = useMemo(
    () => toTradingViewSymbol(ticker, dirStock?.tvSymbol),
    [ticker, dirStock?.tvSymbol],
  );
  const resolvedName = dirStock?.name ?? ticker;

  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js',
        {
          autosize: true,
          symbol: tvSymbol,
          interval: 'D',
          timezone: 'Asia/Kolkata',
          theme: isDark ? 'dark' : 'light',
          style: '1',
          locale: 'en',
          backgroundColor: colors.surface,
          gridColor: isDark
            ? 'rgba(20, 184, 166, 0.08)'
            : 'rgba(13, 148, 136, 0.08)',
          hide_top_toolbar: false,
          hide_legend: false,
          hide_side_toolbar: false,
          allow_symbol_change: false,
          save_image: false,
          calendar: false,
          support_host: 'https://www.tradingview.com',
        },
        `https://www.tradingview.com/symbols/${encodeURIComponent(tvSymbol)}/`,
        isDark,
        colors.surface,
      ),
    [tvSymbol, isDark, colors.surface],
  );

  if (tvSymbol.startsWith('NSE:')) {
    return (
      <NseOnlyMarketCard
        tvSymbol={tvSymbol}
        name={resolvedName}
        mode="chart"
        height={height}
      />
    );
  }

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title={`${tvSymbol} Chart`}
    />
  );
}

export function TradingViewFinancials({
  ticker,
  height = 520,
}: TradingViewWidgetProps) {
  const { isDark, colors } = useTheme();
  const { getStock, hasStockInDirectory } = useStockDirectory();
  const clean = ticker.trim().toUpperCase();
  const dirStock = hasStockInDirectory(clean) ? getStock(clean) : null;
  const tvSymbol = useMemo(
    () => toTradingViewSymbol(ticker, dirStock?.tvSymbol),
    [ticker, dirStock?.tvSymbol],
  );
  const resolvedName = dirStock?.name ?? ticker;

  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-financials.js',
        {
          isTransparent: false,
          largeChartUrl: '',
          displayMode: 'regular',
          width: '100%',
          height: '100%',
          colorTheme: isDark ? 'dark' : 'light',
          symbol: tvSymbol,
          locale: 'en',
        },
        `https://www.tradingview.com/symbols/${encodeURIComponent(tvSymbol)}/financials-overview/`,
        isDark,
        colors.surface,
      ),
    [tvSymbol, isDark, colors.surface],
  );

  if (tvSymbol.startsWith('NSE:')) {
    return (
      <NseOnlyMarketCard
        tvSymbol={tvSymbol}
        name={resolvedName}
        mode="financials"
        height={height}
      />
    );
  }

  return (
    <TradingViewEmbedFrame
      html={html}
      height={height}
      title={`${tvSymbol} Financials`}
    />
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  frameArea: {
    flex: 1,
    width: '100%',
  },
  webview: {
    flex: 1,
  },
  nseCard: {
    padding: 16,
    justifyContent: 'space-between',
    gap: 14,
  },
  nseTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nseName: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
  },
  nseSub: {
    fontFamily: FontFamily.regular,
    fontSize: 11.5,
    marginTop: 2,
  },
  nseBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  nseBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  nseCenterBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nseBody: {
    gap: 12,
  },
  nsePriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 10,
  },
  nsePrice: {
    fontFamily: FontFamily.numBold,
    fontSize: 26,
    fontVariant: ['tabular-nums'],
  },
  nseChangeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nseChange: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  nseMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nseMetricTile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  nseMetricLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 10.5,
  },
  nseMetricVal: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  nsePerfRow: {
    flexDirection: 'row',
    gap: 8,
  },
  nsePerfPill: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  nsePerfVal: {
    fontFamily: FontFamily.numBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  nseFooterRow: {
    gap: 6,
  },
  nseCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 11,
  },
  nseCtaText: {
    fontFamily: FontFamily.bold,
    fontSize: 12.5,
  },
  nseAttrText: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
    textAlign: 'right',
  },
});

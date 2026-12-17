import React, { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../theme/ThemeContext';

export function toTradingViewSymbol(ticker: string): string {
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
  return `BSE:${clean.replace(/&/g, '_')}`;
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
            { proName: 'BSE:BANKEX', description: 'BSE BANKEX' },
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
            { proName: 'BSE:BANKEX', title: 'BANKEX' },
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
  const tvSymbol = useMemo(() => toTradingViewSymbol(ticker), [ticker]);

  const html = useMemo(
    () =>
      wrapWidgetHtml(
        'https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js',
        {
          symbols: [[name, `${tvSymbol}|1M`]],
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
    [tvSymbol, name, isDark, colors.accent, colors.surface],
  );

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
      { name: 'BSE:BANKEX', displayName: 'BSE BANKEX' },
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
      { name: 'BSE:ETERNAL', displayName: 'Eternal (Zomato)' },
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
  const tvSymbol = useMemo(() => toTradingViewSymbol(ticker), [ticker]);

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
  const tvSymbol = useMemo(() => toTradingViewSymbol(ticker), [ticker]);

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
});

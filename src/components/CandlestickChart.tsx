// src/components/CandlestickChart.tsx
import React, { useCallback, useId, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import {
  computeEma,
  computeSma,
  formatInr,
  OhlcvBar,
} from '../data/indianStocks';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

export type ChartMode = 'Candle' | 'Line' | 'Area';

export function CandlestickChart({
  bars,
  mode,
  showSma20,
  showSma50,
  showEma20,
  height = 360,
}: {
  bars: OhlcvBar[];
  mode: ChartMode;
  showSma20: boolean;
  showSma50: boolean;
  showEma20: boolean;
  height?: number;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(340);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const areaGradId = useId().replace(/:/g, '_');

  const padLeft = 10;
  const padRight = 64;
  const padTop = 16;
  const priceHeight = Math.max(180, height * 0.72);
  const volTop = padTop + priceHeight + 14;
  const volHeight = Math.max(46, height * 0.16);
  const plotWidth = Math.max(120, width - padLeft - padRight);

  const closes = useMemo(() => bars.map((b) => b.close), [bars]);
  const sma20 = useMemo(() => computeSma(closes, 20), [closes]);
  const sma50 = useMemo(() => computeSma(closes, 50), [closes]);
  const ema20 = useMemo(() => computeEma(closes, 20), [closes]);

  const { minPrice, maxPrice, maxVol } = useMemo(() => {
    if (bars.length === 0) {
      return { minPrice: 0, maxPrice: 100, maxVol: 1 };
    }
    let lo = Infinity;
    let hi = -Infinity;
    let mv = 1;
    for (const b of bars) {
      if (b.low < lo) lo = b.low;
      if (b.high > hi) hi = b.high;
      if (b.volume > mv) mv = b.volume;
    }
    const pad = (hi - lo) * 0.08 || 1;
    return { minPrice: lo - pad, maxPrice: hi + pad, maxVol: mv };
  }, [bars]);

  const xAt = useCallback(
    (idx: number) => {
      if (bars.length <= 1) return padLeft + plotWidth * 0.5;
      return padLeft + ((idx + 0.5) / bars.length) * plotWidth;
    },
    [bars.length, plotWidth]
  );

  const yAt = useCallback(
    (price: number) => {
      const span = maxPrice - minPrice || 1;
      return padTop + priceHeight * (1 - (price - minPrice) / span);
    },
    [maxPrice, minPrice, priceHeight]
  );

  const updateScrub = useCallback(
    (locationX: number) => {
      if (bars.length === 0) return;
      const rel = (locationX - padLeft) / plotWidth;
      const idx = Math.min(
        bars.length - 1,
        Math.max(0, Math.floor(rel * bars.length))
      );
      setActiveIndex(idx);
    },
    [bars.length, plotWidth]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => updateScrub(e.nativeEvent.locationX),
        onPanResponderMove: (e) => updateScrub(e.nativeEvent.locationX),
        onPanResponderRelease: () => {},
      }),
    [updateScrub]
  );

  const linePath = useMemo(() => {
    if (bars.length === 0) return '';
    return bars
      .map(
        (b, i) =>
          `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(2)} ${yAt(b.close).toFixed(2)}`
      )
      .join(' ');
  }, [bars, xAt, yAt]);

  const areaPath = useMemo(() => {
    if (bars.length === 0) return '';
    const lastX = xAt(bars.length - 1).toFixed(2);
    const firstX = xAt(0).toFixed(2);
    const bottomY = (padTop + priceHeight).toFixed(2);
    return `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }, [linePath, bars.length, priceHeight, xAt]);

  const buildOverlayPath = useCallback(
    (series: (number | null)[]) => {
      let path = '';
      let started = false;
      series.forEach((val, idx) => {
        if (val === null || Number.isNaN(val)) return;
        const x = xAt(idx).toFixed(2);
        const y = yAt(val).toFixed(2);
        if (!started) {
          path += `M ${x} ${y}`;
          started = true;
        } else {
          path += ` L ${x} ${y}`;
        }
      });
      return path;
    },
    [xAt, yAt]
  );

  const sma20Path = useMemo(
    () => (showSma20 ? buildOverlayPath(sma20) : ''),
    [showSma20, sma20, buildOverlayPath]
  );
  const sma50Path = useMemo(
    () => (showSma50 ? buildOverlayPath(sma50) : ''),
    [showSma50, sma50, buildOverlayPath]
  );
  const ema20Path = useMemo(
    () => (showEma20 ? buildOverlayPath(ema20) : ''),
    [showEma20, ema20, buildOverlayPath]
  );

  const candleW = Math.max(2, Math.min(10, (plotWidth / Math.max(bars.length, 1)) * 0.64));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (r) => minPrice + (maxPrice - minPrice) * r
  );

  const activeBar =
    activeIndex !== null && bars[activeIndex]
      ? bars[activeIndex]
      : bars[bars.length - 1];

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - width) > 2) setWidth(w);
  };

  return (
    <View style={styles.container} onLayout={onLayout}>
      {/* Interactive Scrub HUD */}
      {activeBar && (
        <View
          style={[
            styles.hudRow,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.hudDate, { color: colors.textSecondary }]}>
            {activeBar.label}
          </Text>
          <Text style={[styles.hudItem, { color: colors.textPrimary }]}>
            O {formatInr(activeBar.open, 0)}
          </Text>
          <Text style={[styles.hudItem, { color: colors.positive }]}>
            H {formatInr(activeBar.high, 0)}
          </Text>
          <Text style={[styles.hudItem, { color: colors.negative }]}>
            L {formatInr(activeBar.low, 0)}
          </Text>
          <Text style={[styles.hudItem, { color: colors.accent }]}>
            C {formatInr(activeBar.close)}
          </Text>
        </View>
      )}

      <View
        style={{ width: '100%', height }}
        {...panResponder.panHandlers}
      >
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity="0.22" />
              <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Horizontal Y gridlines & ₹ axis labels */}
          {yTicks.map((tick, i) => {
            const y = yAt(tick);
            return (
              <React.Fragment key={`grid-${i}`}>
                <Line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotWidth}
                  y2={y}
                  stroke={colors.gridLine}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
                <SvgText
                  x={padLeft + plotWidth + 6}
                  y={y + 4}
                  fill={colors.textMuted}
                  fontSize={10}
                  fontFamily={FontFamily.numMedium}
                >
                  ₹{Math.round(tick).toLocaleString('en-IN')}
                </SvgText>
              </React.Fragment>
            );
          })}

          {/* Price Series */}
          {mode === 'Candle' &&
            bars.map((b, i) => {
              const x = xAt(i);
              const isBull = b.close >= b.open;
              const color = isBull ? colors.positive : colors.negative;
              const yOpen = yAt(b.open);
              const yClose = yAt(b.close);
              const bodyTop = Math.min(yOpen, yClose);
              const bodyH = Math.max(1.8, Math.abs(yClose - yOpen));

              return (
                <React.Fragment key={`c-${i}`}>
                  <Line
                    x1={x}
                    y1={yAt(b.high)}
                    x2={x}
                    y2={yAt(b.low)}
                    stroke={color}
                    strokeWidth={1.1}
                  />
                  <Rect
                    x={x - candleW * 0.5}
                    y={bodyTop}
                    width={candleW}
                    height={bodyH}
                    rx={1}
                    fill={color}
                  />
                </React.Fragment>
              );
            })}

          {mode === 'Area' && areaPath !== '' && (
            <Path d={areaPath} fill={`url(#${areaGradId})`} />
          )}

          {(mode === 'Line' || mode === 'Area') && linePath !== '' && (
            <Path
              d={linePath}
              stroke={colors.accent}
              strokeWidth={2.2}
              fill="none"
              strokeLinecap="round"
            />
          )}

          {/* Moving Average Overlays */}
          {sma20Path !== '' && (
            <Path
              d={sma20Path}
              stroke={colors.chartSma20}
              strokeWidth={1.4}
              fill="none"
            />
          )}
          {sma50Path !== '' && (
            <Path
              d={sma50Path}
              stroke={colors.chartSma50}
              strokeWidth={1.4}
              fill="none"
            />
          )}
          {ema20Path !== '' && (
            <Path
              d={ema20Path}
              stroke={colors.chartEma20}
              strokeWidth={1.4}
              strokeDasharray="4 3"
              fill="none"
            />
          )}

          {/* Volume Histogram */}
          {bars.map((b, i) => {
            const x = xAt(i);
            const isBull = b.close >= b.open;
            const barH = Math.max(2, (b.volume / maxVol) * volHeight);
            return (
              <Rect
                key={`v-${i}`}
                x={x - candleW * 0.45}
                y={volTop + volHeight - barH}
                width={Math.max(1.5, candleW * 0.9)}
                height={barH}
                fill={isBull ? colors.positive : colors.negative}
                fillOpacity={0.36}
              />
            );
          })}

          {/* Crosshair */}
          {activeIndex !== null && bars[activeIndex] && (
            <>
              <Line
                x1={xAt(activeIndex)}
                y1={padTop}
                x2={xAt(activeIndex)}
                y2={volTop + volHeight}
                stroke={colors.borderHighlight}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <Line
                x1={padLeft}
                y1={yAt(bars[activeIndex].close)}
                x2={padLeft + plotWidth}
                y2={yAt(bars[activeIndex].close)}
                stroke={colors.borderHighlight}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            </>
          )}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  hudRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  hudDate: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  hudItem: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});

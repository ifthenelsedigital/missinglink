// src/components/SparklineChart.tsx
import React, { useId, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

export function SparklineChart({
  points,
  color,
  height = 44,
  strokeWidth = 2,
  showTerminalDot = true,
  showBaseline = false,
}: {
  points: number[];
  color?: string;
  height?: number;
  strokeWidth?: number;
  showTerminalDot?: boolean;
  showBaseline?: boolean;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(140);
  const gradId = useId().replace(/:/g, '_');
  const strokeColor = color ?? colors.accent;

  const { linePath, areaPath, lastPt } = useMemo(() => {
    if (points.length < 2 || width <= 0) {
      return { linePath: '', areaPath: '', lastPt: { x: 0, y: 0 } };
    }
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = Math.abs(max - min) < 1e-6 ? 1 : max - min;
    const topPad = height * 0.12;
    const usableH = height * 0.76;

    const coords = points.map((v, idx) => ({
      x: (idx / (points.length - 1)) * width,
      y: topPad + usableH * (1 - (v - min) / range),
    }));

    let line = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cx = ((prev.x + curr.x) * 0.5).toFixed(2);
      line += ` C ${cx} ${prev.y.toFixed(2)}, ${cx} ${curr.y.toFixed(2)}, ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
    }
    const last = coords[coords.length - 1];
    const area = `${line} L ${last.x.toFixed(2)} ${height} L 0 ${height} Z`;

    return { linePath: line, areaPath: area, lastPt: last };
  }, [points, width, height]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - width) > 1) setWidth(w);
  };

  return (
    <View style={[styles.wrap, { height }]} onLayout={onLayout}>
      {width > 0 && linePath !== '' && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={strokeColor} stopOpacity="0.22" />
              <Stop offset="1" stopColor={strokeColor} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {showBaseline && (
            <Line
              x1={0}
              y1={height * 0.5}
              x2={width}
              y2={height * 0.5}
              stroke={colors.border}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          )}

          <Path d={areaPath} fill={`url(#${gradId})`} />
          <Path
            d={linePath}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
          />

          {showTerminalDot && (
            <>
              <Circle
                cx={lastPt.x}
                cy={lastPt.y}
                r={4.5}
                fill={strokeColor}
                fillOpacity={0.22}
              />
              <Circle cx={lastPt.x} cy={lastPt.y} r={2.5} fill={strokeColor} />
            </>
          )}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
  },
});

// src/components/RangeBar.tsx
import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { formatInr } from '../data/indianStocks';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

export function RangeBar({
  low,
  high,
  current,
  lowLabel = '52W Low',
  highLabel = '52W High',
}: {
  low: number;
  high: number;
  current: number;
  lowLabel?: string;
  highLabel?: string;
}) {
  const { colors } = useTheme();
  const [trackWidth, setTrackWidth] = useState(260);

  const span = Math.abs(high - low) < 1e-6 ? 1 : high - low;
  const ratio = Math.min(1, Math.max(0, (current - low) / span));
  const markerLeft = Math.max(0, (trackWidth - 14) * ratio);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setTrackWidth(w);
  };

  return (
    <View>
      <View style={styles.labelsRow}>
        <View>
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            {lowLabel}
          </Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatInr(low)}
          </Text>
        </View>
        <View style={styles.rightCol}>
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            {highLabel}
          </Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatInr(high)}
          </Text>
        </View>
      </View>

      <View style={styles.trackWrap} onLayout={onLayout}>
        <View
          style={[
            styles.trackBg,
            { backgroundColor: colors.surfaceElevated },
          ]}
        />
        <View
          style={[
            styles.trackFill,
            {
              width: Math.max(8, trackWidth * ratio),
              backgroundColor: colors.accent,
            },
          ]}
        />
        <View
          style={[
            styles.marker,
            {
              left: markerLeft,
              backgroundColor: colors.surface,
              borderColor: colors.accent,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  caption: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    marginBottom: 3,
  },
  value: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  trackWrap: {
    height: 18,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 5,
    width: '100%',
    borderRadius: 3,
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    height: 5,
    borderRadius: 3,
  },
  marker: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
  },
});

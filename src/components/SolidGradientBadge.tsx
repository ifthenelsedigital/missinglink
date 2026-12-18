// src/components/SolidGradientBadge.tsx
import React, { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FontFamily } from '../theme/typography';

export type BadgeSeverityVariant = 'High' | 'Moderate' | 'Low';

const GRADIENT_STOPS: Record<
  BadgeSeverityVariant,
  { start: string; end: string; text: string }
> = {
  High: { start: '#EF4444', end: '#B91C1C', text: '#FFFFFF' },
  Moderate: { start: '#F59E0B', end: '#B45309', text: '#FFFFFF' },
  Low: { start: '#10B981', end: '#0B7A75', text: '#FFFFFF' },
};

export function SolidGradientBadge({
  label,
  variant,
}: {
  label: string;
  variant: BadgeSeverityVariant;
}) {
  const gradId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const palette = GRADIENT_STOPS[variant];

  return (
    <View style={styles.badge}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 30"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={palette.start} stopOpacity="1" />
            <Stop offset="100%" stopColor={palette.end} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="30" fill={`url(#${gradId})`} />
      </Svg>
      <Text style={[styles.label, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
});

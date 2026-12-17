// src/components/ResponsiveContainer.tsx
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

export function ResponsiveContainer({
  children,
  maxWidth = 1120,
  style,
}: {
  children: React.ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.outer, style]}>
      <View style={[styles.inner, { maxWidth }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
  },
  inner: {
    width: '100%',
  },
});

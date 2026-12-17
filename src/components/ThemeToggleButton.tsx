// src/components/ThemeToggleButton.tsx
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

export function ThemeToggleButton({ compact = false }: { compact?: boolean }) {
  const { isDark, colors, toggleTheme } = useTheme();

  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
          paddingHorizontal: compact ? 9 : 12,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Ionicons
        name={isDark ? 'sunny-outline' : 'moon-outline'}
        size={16}
        color={colors.accent}
      />
      {!compact && (
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          {isDark ? 'Light' : 'Dark'}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  label: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
});

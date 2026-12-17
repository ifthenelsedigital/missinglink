// src/components/StockRowCard.tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IndianStock } from '../data/indianStocks';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';
import { StockLogo } from './StockLogo';

export function StockRowCard({
  stock,
  onPress,
}: {
  stock: IndianStock;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      <StockLogo ticker={stock.ticker} name={stock.name} size={42} />

      <View style={styles.meta}>
        <Text
          style={[styles.name, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {stock.name}
        </Text>
        <Text
          style={[styles.sub, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {stock.ticker} · {stock.sector}
        </Text>
        <Text
          style={[styles.focusTag, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {stock.researchFocus}
        </Text>
      </View>

      <View style={styles.rightCol}>
        <View
          style={[
            styles.linksPill,
            { backgroundColor: colors.accentMuted },
          ]}
        >
          <Text style={[styles.linksText, { color: colors.accent }]}>
            {stock.supplyChain.length > 0
              ? `${stock.supplyChain.length} links`
              : 'Live SPLC'}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.textMuted}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.numBold,
    fontSize: 11,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    marginBottom: 2,
  },
  sub: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
  },
  focusTag: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    marginTop: 2,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linksPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
  },
  linksText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11.5,
  },
});

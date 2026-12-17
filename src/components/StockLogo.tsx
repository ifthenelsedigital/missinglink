// src/components/StockLogo.tsx
import React, { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { SvgUri } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

const LOGO_URL_MAP: Record<string, string> = {
  RELIANCE: 'https://s3-symbol-logo.tradingview.com/reliance--big.svg',
  TATAMOTORS: 'https://s3-symbol-logo.tradingview.com/tata-motors--big.svg',
  TCS: 'https://s3-symbol-logo.tradingview.com/tata--big.svg',
  HDFCBANK: 'https://s3-symbol-logo.tradingview.com/hdfc-bank--big.svg',
  INFY: 'https://s3-symbol-logo.tradingview.com/infosys--big.svg',
  BHARTIARTL: 'https://s3-symbol-logo.tradingview.com/airtel--big.svg',
  BAJFINANCE: 'https://s3-symbol-logo.tradingview.com/bajaj-finance--big.svg',
  SUNPHARMA: 'https://s3-symbol-logo.tradingview.com/sun-pharmaceutical--big.svg',
  LT: 'https://s3-symbol-logo.tradingview.com/larsen-and-toubro--big.svg',
  ZOMATO: 'https://s3-symbol-logo.tradingview.com/zomato--big.svg',
  ICICIBANK: 'https://s3-symbol-logo.tradingview.com/icici-bank--big.svg',
  HAL: 'https://s3-symbol-logo.tradingview.com/hindustan-aeronautics--big.svg',
  TATASTEEL: 'https://s3-symbol-logo.tradingview.com/tata-steel--big.svg',
  'M&M': 'https://s3-symbol-logo.tradingview.com/mahindra-and-mahindra--big.svg',
  MARUTI: 'https://s3-symbol-logo.tradingview.com/maruti-suzuki-india--big.svg',
  BEL: 'https://s3-symbol-logo.tradingview.com/bharat-electronics--big.svg',
};

function deriveTradingViewLogoUrl(name?: string): string | null {
  if (!name) return null;
  const cleaned = name
    .replace(/\b(Limited|Ltd\.?|India|Corporation|Corp\.?|Pvt\.?|Private)\b/gi, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');

  if (!cleaned || cleaned.length < 2) return null;
  return `https://s3-symbol-logo.tradingview.com/${cleaned}--big.svg`;
}

export function StockLogo({
  ticker,
  name,
  size = 40,
}: {
  ticker: string;
  name?: string;
  size?: number;
}) {
  const { colors } = useTheme();
  const cleanTicker = ticker.trim().toUpperCase();
  const uri = LOGO_URL_MAP[cleanTicker] ?? deriveTradingViewLogoUrl(name);
  const [failedTicker, setFailedTicker] = useState<string | null>(null);

  const badgeText =
    cleanTicker.length > 3 ? cleanTicker.slice(0, 3) : cleanTicker;
  const radius = size / 2;

  if (!uri || failedTicker === cleanTicker) {
    return (
      <View
        style={[
          styles.fallbackCircle,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.accentMuted,
          },
        ]}
      >
        <Text
          style={[
            styles.fallbackText,
            {
              color: colors.accent,
              fontSize: Math.max(9, Math.round(size * 0.26)),
            },
          ]}
        >
          {badgeText}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.logoCircle,
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderColor: colors.border,
        },
      ]}
    >
      {Platform.OS === 'web' ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
          onError={() => setFailedTicker(cleanTicker)}
        />
      ) : (
        <SvgUri
          uri={uri}
          width={size}
          height={size}
          onError={() => setFailedTicker(cleanTicker)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  logoCircle: {
    overflow: 'hidden',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontFamily: FontFamily.numBold,
  },
});

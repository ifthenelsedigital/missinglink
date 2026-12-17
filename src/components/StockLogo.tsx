// src/components/StockLogo.tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

function renderBrandSvg(ticker: string): React.ReactNode | null {
  switch (ticker) {
    case 'RELIANCE':
      // Navy & gold flame-diamond emblem
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#0B2252" />
          <Path
            d="M20 8 C26 14 29 19 26 26 C24 30 20 32 20 32 C20 32 16 30 14 26 C11 19 14 14 20 8 Z"
            fill="#E0A100"
          />
          <Circle cx="20" cy="22" r="4" fill="#0B2252" />
        </Svg>
      );

    case 'HDFCBANK':
      // Signature red & navy geometric cross square
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#FFFFFF" />
          <Rect x="8" y="8" width="24" height="24" rx="3" fill="#ED232A" />
          <Rect x="13" y="13" width="14" height="14" fill="#FFFFFF" />
          <Rect x="8" y="18" width="5" height="4" fill="#FFFFFF" />
          <Rect x="27" y="18" width="5" height="4" fill="#FFFFFF" />
          <Rect x="18" y="8" width="4" height="5" fill="#FFFFFF" />
          <Rect x="18" y="27" width="4" height="5" fill="#FFFFFF" />
          <Rect x="16" y="16" width="8" height="8" fill="#004C8F" />
        </Svg>
      );

    case 'TATAMOTORS':
      // Tata blue mobility curve mark
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#0D47A1" />
          <Path
            d="M8 15 Q20 11 32 15"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M20 15 L20 30"
            stroke="#FFFFFF"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <Circle cx="20" cy="14" r="2.5" fill="#64B5F6" />
        </Svg>
      );

    case 'TCS':
      // Deep indigo & coral-teal digital wave mark
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#181236" />
          <Circle cx="15" cy="20" r="6" fill="#FF2E63" />
          <Circle cx="25" cy="20" r="6" fill="#08D9D6" fillOpacity="0.88" />
          <SvgText
            x="20"
            y="23.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="700"
          >
            TCS
          </SvgText>
        </Svg>
      );

    case 'INFY':
      // Infosys cobalt monogram
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#007CC3" />
          <SvgText
            x="20"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12"
            fontWeight="700"
          >
            Infy
          </SvgText>
        </Svg>
      );

    case 'BHARTIARTL':
      // Airtel crimson curved signal mark
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#E40000" />
          <Path
            d="M12 27 C12 16 20 11 27 14 C30 15.5 29 21 24 22 C19 23 18 26 23 28"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx="26.5" cy="14.5" r="2.2" fill="#FFFFFF" />
        </Svg>
      );

    case 'BAJFINANCE':
      // Bajaj royal blue hexagon badge
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#0055A5" />
          <Polygon
            points="20,9 29,14.5 29,25.5 20,31 11,25.5 11,14.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
          />
          <SvgText
            x="20"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="13"
            fontWeight="700"
          >
            B
          </SvgText>
        </Svg>
      );

    case 'SUNPHARMA':
      // Sun Pharma golden sunburst
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#F57C00" />
          <Circle cx="20" cy="20" r="6.5" fill="#FFF8E1" />
          <Line x1="20" y1="7" x2="20" y2="11" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="20" y1="29" x2="20" y2="33" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="7" y1="20" x2="11" y2="20" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="29" y1="20" x2="33" y2="20" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="11" y1="11" x2="13.8" y2="13.8" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="26.2" y1="26.2" x2="29" y2="29" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="29" y1="11" x2="26.2" y2="13.8" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="13.8" y1="26.2" x2="11" y2="29" stroke="#FFF8E1" strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );

    case 'LT':
      // L&T deep navy & amber ring mark
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#0F2D59" />
          <Circle
            cx="20"
            cy="20"
            r="12"
            fill="none"
            stroke="#F5A623"
            strokeWidth="2.4"
          />
          <SvgText
            x="20"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="11.5"
            fontWeight="700"
          >
            L&amp;T
          </SvgText>
        </Svg>
      );

    case 'ZOMATO':
      // Eternal / Zomato crimson geometric emblem
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#E23744" />
          <Path
            d="M12 14 H28 L13 26 H28"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      );

    case 'ICICIBANK':
      // ICICI maroon & saffron emblem
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#9E1B32" />
          <Circle cx="20" cy="20" r="11" fill="#F37021" />
          <SvgText
            x="20"
            y="24.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="15"
            fontWeight="700"
          >
            i
          </SvgText>
        </Svg>
      );

    case 'HAL':
      // Hindustan Aeronautics aerospace delta wing
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#0B3B66" />
          <Polygon points="20,8 30,27 20,23 10,27" fill="#FFFFFF" />
          <Polygon points="20,15 24,25 20,23 16,25" fill="#F59E0B" />
        </Svg>
      );

    case 'TATASTEEL':
      // Tata Steel slate & steel beam emblem
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#1E3A8A" />
          <Path
            d="M11 14 H29 M11 26 H29 M20 14 V26"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <Path
            d="M11 20 H29"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'M&M':
      // Mahindra crimson twin-peak M
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#C8102E" />
          <Path
            d="M9 27 L14 13 L20 22 L26 13 L31 27"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      );

    case 'MARUTI':
      // Maruti Suzuki cobalt faceted S
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#1A428A" />
          <Polygon
            points="20,9 28,15 22,19 28,25 20,31 12,25 18,21 12,15"
            fill="#E31837"
          />
        </Svg>
      );

    case 'BEL':
      // Bharat Electronics radar wave mark
      return (
        <Svg width="100%" height="100%" viewBox="0 0 40 40">
          <Rect width="40" height="40" rx="20" fill="#0F4C81" />
          <Circle cx="16" cy="24" r="3.2" fill="#38BDF8" />
          <Path
            d="M16 17 A7 7 0 0 1 23 24"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M16 12 A12 12 0 0 1 28 24"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      );

    default:
      return null;
  }
}

export function StockLogo({
  ticker,
  size = 40,
}: {
  ticker: string;
  size?: number;
}) {
  const { colors } = useTheme();
  const cleanTicker = ticker.trim().toUpperCase();
  const svgIcon = renderBrandSvg(cleanTicker);
  const badgeText =
    cleanTicker.length > 3 ? cleanTicker.slice(0, 3) : cleanTicker;
  const radius = size / 2;

  if (!svgIcon) {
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
        },
      ]}
    >
      {svgIcon}
    </View>
  );
}

const styles = StyleSheet.create({
  logoCircle: {
    overflow: 'hidden',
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

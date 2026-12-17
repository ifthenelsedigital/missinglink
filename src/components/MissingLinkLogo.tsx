// src/components/MissingLinkLogo.tsx
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

export function MissingLinkLogo({ size = 30 }: { size?: number }) {
  const { colors, isDark } = useTheme();
  const fg = isDark ? '#041918' : '#FFFFFF';

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: colors.accent,
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path
          d="M9.5 21 C14 11.5, 18 20.5, 22.5 11"
          stroke={fg}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
          opacity={0.92}
        />
        <Circle cx={9.5} cy={21} r={3.4} fill={fg} />
        <Circle cx={22.5} cy={11} r={3.4} fill={fg} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

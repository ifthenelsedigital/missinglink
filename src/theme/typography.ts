// src/theme/typography.ts
import { TextStyle } from 'react-native';
import { MLPalette } from './colors';

export const FontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  numMedium: 'DMSans_500Medium',
  numSemiBold: 'DMSans_600SemiBold',
  numBold: 'DMSans_700Bold',
} as const;

export const createTypography = (colors: MLPalette) => ({
  displayLarge: {
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: colors.textPrimary,
  } satisfies TextStyle,

  headlineLarge: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: colors.textPrimary,
  } satisfies TextStyle,

  headlineMedium: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
    color: colors.textPrimary,
  } satisfies TextStyle,

  headlineSmall: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    color: colors.textPrimary,
  } satisfies TextStyle,

  sectionHeader: {
    fontFamily: FontFamily.bold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: colors.textPrimary,
  } satisfies TextStyle,

  bodyLarge: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 23,
    color: colors.textPrimary,
  } satisfies TextStyle,

  bodyMedium: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textPrimary,
  } satisfies TextStyle,

  bodySmall: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  } satisfies TextStyle,

  labelLarge: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 19,
    letterSpacing: -0.1,
    color: colors.textPrimary,
  } satisfies TextStyle,

  labelMedium: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  } satisfies TextStyle,

  labelSmall: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 11,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
    color: colors.textSecondary,
  } satisfies TextStyle,

  priceXL: {
    fontFamily: FontFamily.numBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  } satisfies TextStyle,

  priceLarge: {
    fontFamily: FontFamily.numBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  } satisfies TextStyle,

  priceMedium: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  } satisfies TextStyle,

  priceSmall: {
    fontFamily: FontFamily.numMedium,
    fontSize: 13,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  } satisfies TextStyle,

  ticker: {
    fontFamily: FontFamily.numBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.2,
    color: colors.textPrimary,
  } satisfies TextStyle,
});

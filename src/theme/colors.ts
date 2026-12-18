// src/theme/colors.ts

export interface MLPalette {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderHighlight: string;
  gridLine: string;

  accent: string;
  accentBright: string;
  accentDeep: string;
  accentMuted: string;
  champagne: string;

  positive: string;
  negative: string;
  warning: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  nodeCenter: string;
  nodeSupplier: string;
  nodeCustomer: string;
  nodeCompetitor: string;

  chartSma20: string;
  chartSma50: string;
  chartEma20: string;

  buttonSecondaryBg: string;
  buttonSecondaryText: string;
  buttonNeutralBg: string;
  buttonNeutralText: string;
}

/** Midnight Luxury Teal (Dark Mode) */
export const darkPalette: MLPalette = {
  background: '#080D0E',
  backgroundSecondary: '#0C1416',
  surface: '#101A1C',
  surfaceElevated: '#162326',
  border: '#1C2C30',
  borderHighlight: '#284247',
  gridLine: '#142226',

  accent: '#12B8A6',
  accentBright: '#2DD4BF',
  accentDeep: '#0D8A7E',
  accentMuted: '#112C2A',
  champagne: '#D6B980',

  positive: '#00C896',
  negative: '#F05252',
  warning: '#F59E0B',

  textPrimary: '#F3F7F7',
  textSecondary: '#8FA6A8',
  textMuted: '#5A7275',

  nodeCenter: '#12B8A6',
  nodeSupplier: '#38BDF8',
  nodeCustomer: '#10B981',
  nodeCompetitor: '#F59E0B',

  chartSma20: '#2DD4BF',
  chartSma50: '#F59E0B',
  chartEma20: '#38BDF8',

  buttonSecondaryBg: '#1D3A3E',
  buttonSecondaryText: '#ECFDFB',
  buttonNeutralBg: '#192B2E',
  buttonNeutralText: '#E6F2F2',
};

/** Crisp Alabaster & Deep Luxury Teal (Light Mode) */
export const lightPalette: MLPalette = {
  background: '#F5F8F8',
  backgroundSecondary: '#ECF2F2',
  surface: '#FFFFFF',
  surfaceElevated: '#EDF4F4',
  border: '#E1EBEB',
  borderHighlight: '#BDD5D5',
  gridLine: '#E6EFEF',

  accent: '#0B7A75',
  accentBright: '#0E948D',
  accentDeep: '#075E5A',
  accentMuted: '#E2F3F2',
  champagne: '#A68240',

  positive: '#059669',
  negative: '#DC2626',
  warning: '#D97706',

  textPrimary: '#0D1B1E',
  textSecondary: '#52686B',
  textMuted: '#849B9E',

  nodeCenter: '#0B7A75',
  nodeSupplier: '#0284C7',
  nodeCustomer: '#059669',
  nodeCompetitor: '#D97706',

  chartSma20: '#0E948D',
  chartSma50: '#D97706',
  chartEma20: '#0284C7',

  buttonSecondaryBg: '#142E32',
  buttonSecondaryText: '#FFFFFF',
  buttonNeutralBg: '#DFEBEB',
  buttonNeutralText: '#0D1B1E',
};

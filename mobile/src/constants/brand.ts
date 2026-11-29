import { Platform } from 'react-native';

/**
 * FelonzoBuy visual tokens.
 * Graphite surfaces, one ember accent from the hearth, prices set like shop tags.
 */

export const color = {
  bg: '#fafafa',
  card: '#ffffff',
  raised: '#f4f4f5',
  hairline: 'rgba(23, 23, 23, 0.08)',
  ink: '#171717',
  secondary: '#525252',
  muted: '#737373',
  accent: '#9a3412',
  onAccent: '#ffffff',
  positive: '#16a34a',
  negative: '#dc2626',
} as const;

export const font = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  display: 'Newsreader_500Medium',
  mono: Platform.select({
    ios: 'ui-monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    default: 'monospace',
  }) as string,
};

export const radius = {
  control: 8,
  card: 12,
  panel: 16,
} as const;

export const space = {
  page: 24,
  section: 32,
} as const;

export function formatRand(value: number | string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 'R\u00a00';
  const rounded = Math.round(amount);
  const grouped = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const sign = rounded < 0 ? '−' : '';
  return `${sign}R\u00a0${grouped}`;
}

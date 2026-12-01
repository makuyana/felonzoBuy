import { StyleSheet, Text, type TextProps } from 'react-native';

import { font } from '@/constants/brand';
import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'linkPrimary' && styles.linkPrimary,
        type === 'code' && styles.code,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  smallBold: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  default: {
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    fontWeight: '500',
    lineHeight: 32,
  },
  subtitle: {
    fontFamily: font.display,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '500',
  },
  link: {
    fontFamily: font.regular,
    lineHeight: 20,
    fontSize: 14,
  },
  linkPrimary: {
    fontFamily: font.medium,
    lineHeight: 20,
    fontSize: 14,
    color: '#9a3412',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: '500',
    fontSize: 12,
  },
});

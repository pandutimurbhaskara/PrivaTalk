import { StyleSheet, Text, type TextProps } from 'react-native';
import type { TOptions } from 'i18next';
import { useTranslation } from 'react-i18next';

import { useThemeColor } from '@/hooks/use-theme-color';
import type { TxKeyPath } from '@/app/i18n';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
  tx?: TxKeyPath;
  txOptions?: TOptions;
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  tx,
  txOptions,
  children,
  ...rest
}: ThemedTextProps) {
  const { t } = useTranslation();
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const content = tx ? t(tx, txOptions) : children;

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}>
      {content}
    </Text>
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    color: '#0a7ea4',
  },
});

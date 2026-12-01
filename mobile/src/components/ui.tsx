import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { color, font, formatRand, radius } from '@/constants/brand';

export function Screen({
  children,
  style,
}: {
  children?: ReactNode;
  style?: ViewStyle;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top }, style]}>{children}</View>
  );
}

export function BrandLockup() {
  return (
    <View style={styles.lockup}>
      <BrandMark size={22} />
      <Text style={styles.wordmark}>FelonzoBuy</Text>
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  onClear,
}: {
  value?: string;
  onChangeText?: (text: string) => void;
  onClear?: () => void;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.search, focused && styles.fieldFocused]}>
      <Ionicons name="search-outline" size={18} color={color.muted} />
      <TextInput
        style={styles.searchInput}
        placeholder="Search"
        placeholderTextColor={color.muted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {onClear && value ? (
        <Pressable onPress={onClear} hitSlop={8} accessibilityLabel="Clear search">
          <Ionicons name="close" size={18} color={color.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Price({
  value,
  unit,
  size = 22,
}: {
  value: number | string;
  unit?: string | null;
  size?: number;
}) {
  const amount = formatRand(value);
  const label = unit === 'from' ? `From ${amount}` : unit === 'hour' ? `${amount} / hour` : amount;
  return (
    <View>
      <Text
        style={[
          styles.price,
          { fontSize: size, lineHeight: size + 4 },
        ]}
      >
        {label}
      </Text>
      <View style={styles.stitch} />
    </View>
  );
}

export function Field({
  label,
  prefix,
  multiline,
  style,
  ...input
}: TextInputProps & { label: string; prefix?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, multiline && styles.area, focused && styles.fieldFocused]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          {...input}
          multiline={multiline}
          placeholderTextColor={color.muted}
          onFocus={(event) => {
            setFocused(true);
            input.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            input.onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.areaInput, style]}
        />
      </View>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
    >
      <Text style={styles.secondaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function BackLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.back} hitSlop={8} accessibilityRole="button">
      <Ionicons name="chevron-back" size={18} color={color.ink} />
      <Text style={styles.backLabel}>Back</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.bg,
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    fontFamily: font.display,
    fontSize: 18,
    lineHeight: 28,
    color: color.ink,
    fontWeight: '500',
  },
  search: {
    height: 44,
    borderRadius: radius.control,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 20,
    color: color.ink,
    padding: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  price: {
    fontFamily: font.display,
    fontWeight: '500',
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  stitch: {
    width: 16,
    height: 2,
    backgroundColor: color.accent,
    marginTop: 6,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontFamily: font.medium,
    fontSize: 13,
    lineHeight: 18,
    color: color.ink,
    fontWeight: '500',
    marginBottom: 8,
  },
  inputRow: {
    minHeight: 44,
    borderRadius: radius.control,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  area: {
    alignItems: 'stretch',
    minHeight: 96,
    paddingTop: 8,
    paddingBottom: 8,
  },
  prefix: {
    fontFamily: font.medium,
    fontSize: 15,
    color: color.muted,
    fontWeight: '500',
  },
  input: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 20,
    color: color.ink,
    padding: 0,
    height: 44,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  areaInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  fieldFocused: {
    borderColor: 'rgba(23, 23, 23, 0.36)',
  },
  primary: {
    height: 48,
    borderRadius: radius.control,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryLabel: {
    fontFamily: font.medium,
    fontSize: 15,
    lineHeight: 20,
    color: color.onAccent,
    fontWeight: '500',
  },
  secondary: {
    height: 48,
    borderRadius: radius.control,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryLabel: {
    fontFamily: font.medium,
    fontSize: 15,
    lineHeight: 20,
    color: color.ink,
    fontWeight: '500',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  disabled: {
    opacity: 0.5,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    alignSelf: 'flex-start',
  },
  backLabel: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.ink,
  },
});

import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { ITEM_CATEGORIES, SERVICE_CATEGORIES } from '@/constants/catalog';
import { color, font } from '@/constants/brand';

export function KindFilters({
  kind,
  category,
  onKind,
  onCategory,
}: {
  kind: 'all' | 'item' | 'service';
  category: string;
  onKind: (kind: 'all' | 'item' | 'service') => void;
  onCategory: (category: string) => void;
}) {
  const subs = kind === 'item' ? ITEM_CATEGORIES : kind === 'service' ? SERVICE_CATEGORIES : null;

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {(['all', 'item', 'service'] as const).map((value) => {
          const label = value === 'all' ? 'All' : value === 'item' ? 'Items' : 'Services';
          const active = kind === value;
          return (
            <Pressable
              key={value}
              onPress={() => onKind(value)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {subs ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subrow}>
          {subs.map((name) => {
            const active = category === name;
            return (
              <Pressable
                key={name}
                onPress={() => onCategory(active ? 'All' : name)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.text, active && styles.textActive]}>{name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingRight: 8,
  },
  subrow: {
    gap: 8,
    paddingRight: 8,
    marginTop: 8,
  },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: color.accent,
    borderColor: color.accent,
  },
  text: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.secondary,
    fontWeight: '500',
  },
  textActive: {
    color: color.onAccent,
  },
});

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { API_URL } from '@/constants/api';
import { ITEM_CATEGORIES, SERVICE_CATEGORIES } from '@/constants/catalog';
import { Screen, SearchField } from '@/components/ui';
import { color, font } from '@/constants/brand';

type Listing = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
  listing_kind?: string;
  price_unit?: string | null;
  images?: { url: string }[];
};

export default function BrowseScreen() {
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [kind, setKind] = useState<'all' | 'item' | 'service'>('all');
  const [category, setCategory] = useState('All');

  const fetchListings = async () => {
    try {
      const response = await fetch(`${API_URL}/listings`);

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data: Listing[] = await response.json();
      setListings(data);
    } catch (error) {
      console.error('Error fetching listings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, []);

  const filteredListings = listings.filter((item) => {
    const itemKind = item.listing_kind || 'item';
    if (kind !== 'all' && itemKind !== kind) return false;
    if (category !== 'All' && item.category !== category) return false;
    const query = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query)
    );
  });

  const categoryNames = ['All', ...(kind === 'service' ? SERVICE_CATEGORIES : ITEM_CATEGORIES)];

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Text style={styles.title}>Browse</Text>
          <Text style={styles.count}>{listings.length} listed</Text>
        </View>

        <SearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => setSearchQuery('')}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {(['all', 'item', 'service'] as const).map((value) => {
            const label = value === 'all' ? 'All' : value === 'item' ? 'Items' : 'Services';
            const active = kind === value;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  setKind(value);
                  setCategory('All');
                }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {categoryNames.map((name) => {
            const active = category === name;
            return (
              <Pressable key={name} onPress={() => setCategory(name)} style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <Text style={styles.status}>Loading listings</Text>
        ) : filteredListings.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No items found</Text>
            <Text style={styles.emptyBody}>Try another word or place</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredListings.map((item) => (
              <ListingCard
                key={item.id}
                item={item}
                onPress={() => router.push(`/listing/${item.id}`)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
  },
  count: {
    fontFamily: font.mono,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
    fontVariant: ['tabular-nums'],
  },
  status: {
    marginTop: 16,
    textAlign: 'center',
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
  },
  empty: {
    marginTop: 24,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontFamily: font.medium,
    fontSize: 15,
    lineHeight: 20,
    color: color.ink,
    fontWeight: '500',
  },
  emptyBody: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  filters: {
    gap: 8,
    paddingRight: 8,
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
  chipText: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.secondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: color.onAccent,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});

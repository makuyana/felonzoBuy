import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { Screen, SearchField } from '@/components/ui';
import { color, font } from '@/constants/brand';

type Listing = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
};

export default function BrowseScreen() {
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const API_URL = Platform.OS === 'web'
    ? 'http://localhost:3000'
    : 'http://192.168.43.173:3000';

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
    const query = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query)
    );
  });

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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});

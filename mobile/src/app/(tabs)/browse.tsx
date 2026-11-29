import { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';

import { useRouter } from 'expo-router';

import { ThemedView } from '@/components/themed-view';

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

  // Filter by title or location, same idea as the search on Home
  const filteredListings = listings.filter((item) => {
    const query = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query)
    );
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* HEADER */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>Explore Marketplace</Text>

          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {listings.length} items live
            </Text>
          </View>
        </View>

        {/* SEARCH */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search cars, phones, gear..."
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* GRID */}
        {loading ? (
          <Text style={styles.loadingText}>Loading listings...</Text>
        ) : filteredListings.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyTitle}>No items found</Text>
            <Text style={styles.emptySubtitle}>
              Try searching for something else
            </Text>
          </View>
        ) : (
          <View style={styles.listingsGrid}>
            {filteredListings.map((item) => (
              <Pressable
                key={item.id}
                style={styles.listingCard}
                onPress={() => router.push(`/listing/${item.id}`)}
              >
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.imageIcon}>📦</Text>
                </View>

                <View style={styles.listingInfo}>
                  <Text style={styles.price}>
                    R{Number(item.price).toLocaleString()}
                  </Text>

                  <Text style={styles.listingTitle} numberOfLines={1}>
                    {item.title}
                  </Text>

                  <Text style={styles.location} numberOfLines={1}>
                    📍 {item.location}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}

      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 55,
    paddingBottom: 30,
  },

  /* HEADER */

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },

  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111111',
  },

  countBadge: {
    backgroundColor: '#eef6ee',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },

  countBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3f9642',
  },

  /* SEARCH */

  searchContainer: {
    height: 48,
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 20,
  },

  searchIcon: {
    fontSize: 22,
    color: '#888',
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#222',
  },

  clearIcon: {
    fontSize: 15,
    color: '#888',
    paddingLeft: 8,
  },

  /* EMPTY STATE */

  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    backgroundColor: '#fafafa',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#e5e5e5',
  },

  emptyIcon: {
    fontSize: 36,
    marginBottom: 10,
    opacity: 0.5,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
  },

  emptySubtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },

  loadingText: {
    textAlign: 'center',
    marginTop: 30,
    color: '#777777',
    fontSize: 14,
  },

  /* GRID */

  listingsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  listingCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eeeeee',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },

  imagePlaceholder: {
    height: 135,
    backgroundColor: '#eeeeee',
    justifyContent: 'center',
    alignItems: 'center',
  },

  imageIcon: {
    fontSize: 36,
  },

  listingInfo: {
    padding: 10,
  },

  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111111',
  },

  listingTitle: {
    fontSize: 12,
    color: '#444444',
    marginTop: 2,
  },

  location: {
    fontSize: 10,
    color: '#999999',
    marginTop: 4,
  },
});
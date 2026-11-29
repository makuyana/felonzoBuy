import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { BrandLockup, Screen, SearchField } from '@/components/ui';
import { color, font } from '@/constants/brand';

const CATEGORIES = [
  { name: 'All', icon: 'grid-outline' },
  { name: 'Cars', icon: 'car-outline' },
  { name: 'Tech', icon: 'phone-portrait-outline' },
  { name: 'Home', icon: 'home-outline' },
  { name: 'Fashion', icon: 'shirt-outline' },
  { name: 'Sports', icon: 'football-outline' },
  { name: 'Books', icon: 'book-outline' },
] as const;

type Listing = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
};

export default function HomeScreen() {
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const API_URL = Platform.OS === 'web'
    ? 'http://localhost:3000'
    : 'http://192.168.1.105:3000';

  const fetchListings = async () => {
    try {
      const response = await fetch(`${API_URL}/listings`);

      if (!response.ok) {
        throw new Error(
          `Server error: ${response.status}`
        );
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

  return (
    <Screen>
      <View style={styles.header}>
        <BrandLockup />
        <Pressable
          accessibilityLabel="You"
          onPress={() => router.push('/profile')}
          style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
        >
          <Ionicons name="person-outline" size={18} color={color.secondary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <SearchField />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryBleed}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.map((category) => {
              const active = category.name === 'All';
              return (
                <View
                  key={category.name}
                  style={[styles.category, active && styles.categoryActive]}
                >
                  <Ionicons
                    name={category.icon}
                    size={18}
                    color={active ? color.onAccent : color.muted}
                  />
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                    {category.name}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.listingHeader}>
          <Text style={styles.sectionTitle}>Recently listed</Text>
          <Pressable onPress={() => router.push('/browse')} hitSlop={8}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {loading ? (
          <Text style={styles.status}>Loading listings</Text>
        ) : listings.length === 0 ? (
          <Text style={styles.status}>No listings yet</Text>
        ) : (
          <View style={styles.grid}>
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                item={item}
                showNew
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.hairline,
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  section: {
    marginTop: 32,
  },
  sectionTitle: {
    fontFamily: font.medium,
    fontSize: 18,
    lineHeight: 24,
    color: color.ink,
    fontWeight: '500',
    marginBottom: 8,
  },
  categoryBleed: {
    marginHorizontal: -24,
  },
  categoryScroll: {
    paddingHorizontal: 24,
    gap: 8,
  },
  category: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: color.hairline,
    backgroundColor: color.raised,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryActive: {
    backgroundColor: color.accent,
    borderColor: color.accent,
  },
  categoryText: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.secondary,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: color.onAccent,
  },
  listingHeader: {
    marginTop: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAll: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
    fontWeight: '500',
    marginBottom: 8,
  },
  status: {
    marginTop: 24,
    textAlign: 'center',
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});

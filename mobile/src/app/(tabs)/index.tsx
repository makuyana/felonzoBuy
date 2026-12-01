import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { ListingCard } from '@/components/listing-card';
import { API_URL } from '@/constants/api';
import { ITEM_CATEGORIES, SERVICE_CATEGORIES } from '@/constants/catalog';
import { BrandLockup, Screen, SearchField } from '@/components/ui';
import { color, font } from '@/constants/brand';

const ICONS: Record<string, 'grid-outline' | 'car-outline' | 'phone-portrait-outline' | 'home-outline' | 'shirt-outline' | 'football-outline' | 'book-outline' | 'construct-outline' | 'flash-outline' | 'water-outline' | 'school-outline' | 'sparkles-outline' | 'hammer-outline' | 'bus-outline'> = {
  All: 'grid-outline',
  Cars: 'car-outline',
  Tech: 'phone-portrait-outline',
  Home: 'home-outline',
  Fashion: 'shirt-outline',
  Sports: 'football-outline',
  Books: 'book-outline',
  Plumbing: 'water-outline',
  Electrical: 'flash-outline',
  Cleaning: 'home-outline',
  Tutoring: 'school-outline',
  Beauty: 'sparkles-outline',
  Repairs: 'hammer-outline',
  Transport: 'bus-outline',
};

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

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [kind, setKind] = useState<'all' | 'item' | 'service'>('all');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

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

  const visible = listings.filter((item) => {
    const itemKind = item.listing_kind || 'item';
    if (kind !== 'all' && itemKind !== kind) return false;
    if (category !== 'All' && item.category !== category) return false;
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return item.title.toLowerCase().includes(needle) || item.location.toLowerCase().includes(needle);
  });

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <BrandLockup />
          {user ? <Text style={styles.hello}>Hi, {user.first_name}</Text> : null}
        </View>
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
        <SearchField value={query} onChangeText={setQuery} onClear={() => setQuery('')} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryBleed} contentContainerStyle={styles.categoryScroll}>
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
                  style={[styles.category, active && styles.categoryActive]}
                >
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.categoryBleed, { marginTop: 8 }]} contentContainerStyle={styles.categoryScroll}>
            {['All', ...(kind === 'service' ? SERVICE_CATEGORIES : ITEM_CATEGORIES)].map((name) => {
              const active = category === name;
              const icon = ICONS[name] ?? 'grid-outline';
              return (
                <Pressable key={name} onPress={() => setCategory(name)} style={[styles.category, active && styles.categoryActive]}>
                  <Ionicons name={icon} size={18} color={active ? color.onAccent : color.muted} />
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{name}</Text>
                </Pressable>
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
        ) : visible.length === 0 ? (
          <Text style={styles.status}>No listings yet</Text>
        ) : (
          <View style={styles.grid}>
            {visible.map((item) => (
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
  hello: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
    marginTop: 2,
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

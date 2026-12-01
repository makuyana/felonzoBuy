import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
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
import { KindFilters } from '@/components/kind-filters';
import { ListingCard } from '@/components/listing-card';
import { API_URL, authHeaders, mediaUrl } from '@/constants/api';
import { BrandLockup, Screen, SearchField } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';

type Listing = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
  listing_kind?: string;
  price_unit?: string | null;
  cover?: string | null;
  images?: { url: string }[];
  score?: number;
  created_at?: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [listings, setListings] = useState<Listing[]>([]);
  const [unread, setUnread] = useState(0);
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

  useEffect(() => {
    if (!token) {
      setUnread(0);
      return;
    }
    fetch(`${API_URL}/notifications`, { headers: authHeaders(token) })
      .then((response) => response.json())
      .then((data) => setUnread(Number(data.unread) || 0))
      .catch(() => {});
  }, [token]);

  const visible = listings.filter((item) => {
    const itemKind = item.listing_kind || 'item';
    if (kind !== 'all' && itemKind !== kind) return false;
    if (category !== 'All' && item.category !== category) return false;
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return item.title.toLowerCase().includes(needle) || item.location.toLowerCase().includes(needle);
  });
  const recommended = [...visible].sort((a, b) => (b.score || 0) - (a.score || 0));
  const recent = [...visible].sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime(),
  );
  const featured = recommended.slice(0, 6);

  return (
    <Screen>
      <View style={styles.header}>
        <BrandLockup />
        <View style={styles.searchSlot}>
          <SearchField value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
        </View>
        <Pressable
          accessibilityLabel="Notifications"
          onPress={() => router.push(token ? '/notifications' : '/login')}
          style={styles.bell}
        >
          <Ionicons name="notifications-outline" size={18} color={color.ink} />
          {unread > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.kicker}>Buyer protection</Text>
          <Text style={styles.heroTitle}>Held until it arrives</Text>
          <Text style={styles.heroBody}>
            Pay FelonzoBuy. The seller is paid when you confirm delivery.
          </Text>
          <View style={styles.stitch} />
        </View>

        {featured.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featureRow}>
            {featured.map((item) => {
              const uri = mediaUrl(item.cover || item.images?.[0]?.url);
              return (
                <Pressable key={`feature-${item.id}`} onPress={() => router.push(`/listing/${item.id}`)} style={styles.feature}>
                  {uri ? <Image source={{ uri }} style={styles.featurePhoto} contentFit="cover" /> : <View style={styles.featurePhoto} />}
                  <Text style={styles.featureTitle} numberOfLines={1}>{item.title}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <KindFilters
            kind={kind}
            category={category}
            onKind={(value) => {
              setKind(value);
              setCategory('All');
            }}
            onCategory={setCategory}
          />
        </View>

        <View style={styles.listingHeader}>
          <Text style={styles.sectionTitle}>Recommended</Text>
          <Pressable onPress={() => router.push('/browse')} hitSlop={8}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        {loading ? (
          <Text style={styles.status}>Loading listings</Text>
        ) : recommended.length === 0 ? (
          <Text style={styles.status}>No listings yet</Text>
        ) : (
          <View style={styles.grid}>
            {recommended.map((item) => (
              <ListingCard key={`rec-${item.id}`} item={item} onPress={() => router.push(`/listing/${item.id}`)} />
            ))}
          </View>
        )}

        <View style={styles.listingHeader}>
          <Text style={styles.sectionTitle}>Recently listed</Text>
        </View>
        {recent.length > 0 ? (
          <View style={styles.grid}>
            {recent.map((item) => (
              <ListingCard key={`new-${item.id}`} item={item} showNew onPress={() => router.push(`/listing/${item.id}`)} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  searchSlot: { flex: 1 },
  bell: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontFamily: font.medium, fontSize: 10, color: color.onAccent, fontWeight: '500' },
  hero: {
    marginTop: 8,
    padding: 16,
    borderRadius: radius.panel,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
    gap: 4,
  },
  kicker: { fontFamily: font.medium, fontSize: 12, color: color.accent, fontWeight: '500' },
  heroTitle: { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: color.ink, fontWeight: '500' },
  heroBody: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.secondary },
  stitch: { width: 28, height: 2, backgroundColor: color.accent, marginTop: 8 },
  featureRow: { gap: 12, paddingTop: 16 },
  feature: { width: 148, gap: 8 },
  featurePhoto: { width: 148, height: 96, borderRadius: radius.card, backgroundColor: color.raised },
  featureTitle: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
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

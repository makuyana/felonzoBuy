import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { EmptyPanel } from '@/components/sign-in-gate';
import { CardSkeleton } from '@/components/skeleton';
import { KindFilters } from '@/components/kind-filters';
import { ListingCard } from '@/components/listing-card';
import { ListingPhoto } from '@/components/listing-photo';
import { API_URL, authHeaders } from '@/constants/api';
import { BrandLockup, Screen } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';
import { isFresh, readCache, writeCache } from '@/lib/cache';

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

  const [kind, setKind] = useState<'all' | 'item' | 'service'>('all');
  const [category, setCategory] = useState('All');
  const cacheKey = `home:${kind}:${category}`;
  const cached = readCache<Listing[]>(cacheKey);
  const [listings, setListings] = useState<Listing[]>(cached || []);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState<boolean>(!cached);
  const [error, setError] = useState('');
  const { width } = useWindowDimensions();

  const fetchListings = useCallback(async (force = false) => {
    const key = `home:${kind}:${category}`;
    if (!force && isFresh(key, 20000)) {
      const stored = readCache<Listing[]>(key);
      if (stored) setListings(stored);
      setLoading(false);
      return;
    }
    try {
      setError('');
      const params = new URLSearchParams({ limit: '24' });
      if (kind !== 'all') params.set('kind', kind);
      if (category !== 'All') params.set('category', category);
      const response = await fetch(`${API_URL}/listings?${params.toString()}`);
      if (!response.ok) throw new Error('Could not load listings');
      const data: Listing[] = await response.json();
      const rows = Array.isArray(data) ? data : [];
      writeCache(key, rows);
      setListings(rows);
    } catch {
      setError('Could not load listings. Check the connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [kind, category]);

  useFocusEffect(useCallback(() => {
    fetchListings(false);
    if (!token || isFresh('unread', 20000)) return;
    fetch(`${API_URL}/notifications`, { headers: authHeaders(token) })
      .then((response) => response.json())
      .then((data) => {
        writeCache('unread', data);
        setUnread(Number(data.unread) || 0);
      })
      .catch(() => {});
  }, [fetchListings, token]));

  const visible = listings.filter((item) => {
    const itemKind = item.listing_kind || 'item';
    if (kind !== 'all' && itemKind !== kind) return false;
    if (category !== 'All' && item.category !== category) return false;
    return true;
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
        <View style={styles.headerSpacer} />
        <Pressable
          accessibilityLabel="Search"
          onPress={() => router.push('/search')}
          style={styles.bell}
        >
          <Ionicons name="search-outline" size={22} color={color.ink} />
        </Pressable>
        <Pressable
          accessibilityLabel="Notifications"
          onPress={() => router.push(token ? '/notifications' : '/login')}
          style={styles.bell}
        >
          <Ionicons name="notifications-outline" size={22} color={color.ink} />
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
            {featured.map((item) => (
              <Pressable key={`feature-${item.id}`} onPress={() => router.push(`/listing/${item.id}`)} style={styles.feature}>
                <ListingPhoto
                  url={item.cover || item.images?.[0]?.url}
                  category={item.category}
                  style={styles.featurePhoto}
                />
                <Text style={styles.featureTitle} numberOfLines={1}>{item.title}</Text>
              </Pressable>
            ))}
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
        {loading && listings.length === 0 ? (
          <View style={styles.grid}>
            <CardSkeleton width={(width - 60) / 2} />
            <CardSkeleton width={(width - 60) / 2} />
          </View>
        ) : error && listings.length === 0 ? (
          <View style={styles.emptyBlock}>
            <EmptyPanel title="Listings did not load" body={error} />
            <Pressable onPress={() => { setLoading(true); fetchListings(true); }} hitSlop={8}>
              <Text style={styles.retry}>Try again</Text>
            </Pressable>
          </View>
        ) : recommended.length === 0 ? (
          <EmptyPanel title="No listings yet" body="The stall is empty. Publish an item or a service from Sell." />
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
  headerSpacer: { flex: 1 },
  bell: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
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
  featurePhoto: { width: 148, height: 96, borderRadius: radius.card },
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
  emptyBlock: { gap: 12 },
  retry: { fontFamily: font.medium, fontSize: 15, color: color.accent, fontWeight: '500' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});

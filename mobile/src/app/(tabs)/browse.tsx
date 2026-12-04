import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyPanel } from '@/components/sign-in-gate';
import { CardSkeleton } from '@/components/skeleton';
import { KindFilters } from '@/components/kind-filters';
import { ListingCard } from '@/components/listing-card';
import { API_URL } from '@/constants/api';
import { Screen, SearchField } from '@/components/ui';
import { color, font } from '@/constants/brand';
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

export default function BrowseScreen() {
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [kind, setKind] = useState<'all' | 'item' | 'service'>('all');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<'recommended' | 'recent'>('recommended');
  const cacheKey = `browse:${kind}:${category}:${sort}`;
  const cached = readCache<Listing[]>(cacheKey);
  const [listings, setListings] = useState<Listing[]>(cached || []);
  const [loading, setLoading] = useState<boolean>(!cached);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(cached?.length || 0);
  const [hasMore, setHasMore] = useState(true);
  const { width } = useWindowDimensions();

  const fetchListings = useCallback(async (force = false, nextOffset = 0) => {
    const key = `browse:${kind}:${category}:${sort}`;
    if (!force && nextOffset === 0 && isFresh(key, 20000)) {
      const stored = readCache<Listing[]>(key);
      if (stored) {
        setListings(stored);
        setOffset(stored.length);
        setLoading(false);
        return;
      }
    }
    try {
      setError('');
      const params = new URLSearchParams({
        limit: '24',
        offset: String(nextOffset),
        sort: sort === 'recommended' ? 'recommended' : 'recent',
      });
      if (kind !== 'all') params.set('kind', kind);
      if (category !== 'All') params.set('category', category);
      const response = await fetch(`${API_URL}/listings?${params.toString()}`);
      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data: Listing[] = await response.json();
      const rows = Array.isArray(data) ? data : [];
      setHasMore(rows.length === 24);
      setListings((current) => {
        const next = nextOffset === 0 ? rows : [...current, ...rows];
        if (nextOffset === 0) writeCache(key, next);
        return next;
      });
      setOffset(nextOffset + rows.length);
    } catch {
      setError('Could not load listings. Check the connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [kind, category, sort]);

  useFocusEffect(useCallback(() => {
    fetchListings(false, 0);
  }, [fetchListings]));

  const filteredListings = listings.filter((item) => {
    const itemKind = item.listing_kind || 'item';
    if (kind !== 'all' && itemKind !== kind) return false;
    if (category !== 'All' && item.category !== category) return false;
    const query = searchQuery.toLowerCase();
    return (
      (item.title || '').toLowerCase().includes(query) ||
      (item.location || '').toLowerCase().includes(query)
    );
  });
  const ordered = [...filteredListings].sort((a, b) => {
    if (sort === 'recent') {
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    }
    return (b.score || 0) - (a.score || 0);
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

        <View style={styles.sortRow}>
          <Pressable onPress={() => setSort('recommended')}>
            <Text style={[styles.sort, sort === 'recommended' && styles.sortOn]}>Recommended</Text>
          </Pressable>
          <Pressable onPress={() => setSort('recent')}>
            <Text style={[styles.sort, sort === 'recent' && styles.sortOn]}>Recently listed</Text>
          </Pressable>
        </View>

        <KindFilters
          kind={kind}
          category={category}
          onKind={(value) => {
            setKind(value);
            setCategory('All');
          }}
          onCategory={setCategory}
        />

        {loading && listings.length === 0 ? (
          <View style={styles.grid}>
            <CardSkeleton width={(width - 60) / 2} />
            <CardSkeleton width={(width - 60) / 2} />
          </View>
        ) : error && listings.length === 0 ? (
          <View style={styles.empty}>
            <EmptyPanel title="Listings did not load" body={error} />
            <Pressable onPress={() => { setLoading(true); fetchListings(true, 0); }} hitSlop={8}>
              <Text style={styles.sortOn}>Try again</Text>
            </Pressable>
          </View>
        ) : ordered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{searchQuery.trim() ? 'No items found' : 'Nothing listed'}</Text>
            <Text style={styles.emptyBody}>
              {searchQuery.trim() ? 'Try another word or place' : 'Publish from Sell, or clear the filters.'}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {ordered.map((item) => (
              <ListingCard
                key={item.id}
                item={item}
                onPress={() => router.push(`/listing/${item.id}`)}
              />
            ))}
          </View>
        )}
        {hasMore && listings.length > 0 ? (
          <Pressable onPress={() => fetchListings(true, offset)} style={styles.more}>
            <Text style={styles.sortOn}>More</Text>
          </Pressable>
        ) : null}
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
  sortRow: { flexDirection: 'row', gap: 16 },
  sort: { fontFamily: font.medium, fontSize: 14, color: color.muted, fontWeight: '500' },
  sortOn: { color: color.ink },
  more: { alignItems: 'center', paddingVertical: 16 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});

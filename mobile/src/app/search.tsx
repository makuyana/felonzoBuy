import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { Skeleton } from '@/components/skeleton';
import { Screen } from '@/components/ui';
import { API_URL } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Listing = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
  price_unit?: string | null;
  cover?: string | null;
  images?: { url: string }[];
};

export default function SearchScreen() {
  const router = useRouter();
  const input = useRef<TextInput>(null);
  const [query, setQuery] = useState('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    fetch(`${API_URL}/listings`)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load listings');
        return response.json();
      })
      .then((data) => setListings(Array.isArray(data) ? data : []))
      .catch(() => setError('Could not load listings'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    input.current?.focus();
    load();
  }, []);

  const needle = query.trim().toLowerCase();
  const results = needle
    ? listings.filter((item) =>
        (item.title || '').toLowerCase().includes(needle) ||
        (item.location || '').toLowerCase().includes(needle) ||
        (item.category || '').toLowerCase().includes(needle),
      )
    : [];

  return (
    <Screen>
      <View style={styles.bar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={8} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={22} color={color.ink} />
        </Pressable>
        <TextInput
          ref={input}
          value={query}
          onChangeText={setQuery}
          placeholder="Search listings"
          placeholderTextColor={color.muted}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear">
            <Ionicons name="close" size={18} color={color.muted} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {loading ? <Skeleton style={{ width: '100%', height: 168, borderRadius: 12 }} /> : null}
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.empty}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {!loading && !error && needle && results.length === 0 ? <Text style={styles.empty}>No listings for that</Text> : null}
        <View style={styles.grid}>
          {results.map((item) => (
            <ListingCard key={item.id} item={item} onPress={() => router.push(`/listing/${item.id}`)} />
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 8,
    height: 48,
    paddingHorizontal: 12,
    borderRadius: radius.control,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
  },
  input: { flex: 1, fontFamily: font.regular, fontSize: 16, color: color.ink, padding: 0 },
  body: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  empty: { fontFamily: font.regular, fontSize: 14, color: color.secondary, textAlign: 'center', marginTop: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

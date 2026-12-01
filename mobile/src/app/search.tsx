import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ListingCard } from '@/components/listing-card';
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

  useEffect(() => {
    input.current?.focus();
    fetch(`${API_URL}/listings`)
      .then((response) => response.json())
      .then((data) => setListings(Array.isArray(data) ? data : []))
      .catch(() => setListings([]));
  }, []);

  const needle = query.trim().toLowerCase();
  const results = needle
    ? listings.filter((item) =>
        item.title.toLowerCase().includes(needle) || item.location.toLowerCase().includes(needle) || item.category.toLowerCase().includes(needle),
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
        {needle && results.length === 0 ? <Text style={styles.empty}>No listings for that</Text> : null}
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

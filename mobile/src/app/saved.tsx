import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { ListingCard, type ListingCardItem } from '@/components/listing-card';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

export default function SavedScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [rows, setRows] = useState<ListingCardItem[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/me/saved`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load saved items');
        return;
      }
      setError('');
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [token]);

  const unsave = async (id: number | string) => {
    await fetch(`${API_URL}/saved/${id}`, { method: 'DELETE', headers: authHeaders(token) });
    setRows((current) => current.filter((item) => item.id !== id));
  };

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!ready) return <Screen />;
  if (!user) {
    return <SignInGate title="Sign in to see saved items" body="Hearts you tap on a listing are kept on your account." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>Saved items</Text>
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {rows.length === 0 && !error ? (
          <EmptyPanel title="Nothing saved" body="Open a listing and tap Save." />
        ) : (
          <View style={styles.grid}>
            {rows.map((item) => (
              <View key={item.id} style={{ gap: 8 }}>
                <ListingCard item={item} onPress={() => router.push(`/listing/${item.id}`)} />
                <Pressable onPress={() => unsave(item.id)}>
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40 },
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: color.ink, fontWeight: '500', marginTop: 16, marginBottom: 16 },
  error: { color: color.negative, fontFamily: font.regular, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  remove: { fontFamily: font.medium, fontSize: 13, color: color.secondary, fontWeight: '500' },
});

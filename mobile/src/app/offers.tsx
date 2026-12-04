import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { Skeleton } from '@/components/skeleton';
import { BackLink, Price, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Offer = {
  id: number;
  amount: number | string;
  status: string;
  listing_title: string;
  conversation_id: number;
};

export default function OffersScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [rows, setRows] = useState<Offer[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/offers`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => []);
      if (!response.ok || !Array.isArray(data)) {
        setError('Could not load offers');
        return;
      }
      setRows(data);
      setError('');
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to see offers" body="Offers you send and receive stay in the thread." />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>Offers</Text>
        {loading ? <Skeleton style={{ width: '100%', height: 72, borderRadius: 12 }} /> : null}
        {!loading && error ? (
          <Pressable onPress={() => { setLoading(true); load(); }} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {!loading && !error && rows.length === 0 ? (
          <EmptyPanel title="No offers yet" body="Make an offer from a listing. It lands in the chat." />
        ) : null}
        {!loading && !error ? rows.map((row) => (
          <Pressable key={row.id} style={styles.card} onPress={() => row.conversation_id && router.push(`/conversations/${row.conversation_id}`)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{row.listing_title || 'Listing'}</Text>
              <Text style={styles.meta}>{row.status || 'pending'}</Text>
            </View>
            <Price value={row.amount ?? 0} size={18} />
          </Pressable>
        )) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.card, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.card },
  name: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 13, color: color.secondary, marginTop: 2 },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative },
});

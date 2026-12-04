import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { BackLink, Price, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Purchase = {
  order_id: number;
  listing_id: number;
  title: string;
  price: number | string;
  price_unit?: string | null;
  seller_first_name?: string;
};

export default function PurchasesScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [rows, setRows] = useState<Purchase[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/me/purchases`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load purchases');
        return;
      }
      setError('');
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!ready) return <Screen />;
  if (!user) {
    return <SignInGate title="Sign in to see purchases" body="When a seller marks a listing sold to you, it shows up here." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>My purchases</Text>
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {rows.length === 0 && !error ? (
          <EmptyPanel title="No purchases yet" body="A seller can mark a listing as sold to your email." />
        ) : (
          <View style={styles.list}>
            {rows.map((row, index) => (
              <Pressable
                key={row.order_id}
                onPress={() => router.push(row.order_id ? `/orders/${row.order_id}` : `/listing/${row.listing_id}`)}
                style={[styles.row, index < rows.length - 1 && styles.border]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{row.title}</Text>
                  {row.seller_first_name ? <Text style={styles.meta}>From {row.seller_first_name}</Text> : null}
                </View>
                <Price value={row.price} unit={row.price_unit} size={18} />
              </Pressable>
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
  error: { fontFamily: font.regular, color: color.negative, marginBottom: 12 },
  list: { backgroundColor: color.card, borderRadius: radius.card, borderWidth: 1, borderColor: color.hairline },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  border: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  name: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 12, color: color.muted, marginTop: 4 },
});

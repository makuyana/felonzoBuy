import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { BackLink, Price, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Row = { id: number; title: string; price: number | string; status: string };

export default function OrdersScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const { user, token, ready } = useAuth();
  const [role, setRole] = useState(params.role === 'seller' ? 'seller' : 'buyer');
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/orders?role=${role}`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load orders');
        return;
      }
      setRows(Array.isArray(data) ? data : []);
      setError('');
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [role, token]);

  useEffect(() => { load(); }, [load]);

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to see orders" body="Purchases and sales stay with your account." />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>{role === 'seller' ? 'Sales' : 'Purchases'}</Text>
        <View style={styles.row}>
          <Pressable onPress={() => setRole('buyer')}><Text style={[styles.tab, role === 'buyer' && styles.on]}>Purchases</Text></Pressable>
          <Pressable onPress={() => setRole('seller')}><Text style={[styles.tab, role === 'seller' && styles.on]}>Sales</Text></Pressable>
        </View>
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {rows.length === 0 && !error ? (
          <EmptyPanel title="No orders yet" body="Buy now, or accept an offer, to open checkout." />
        ) : (
          rows.map((row) => (
            <Pressable key={row.id} style={styles.card} onPress={() => router.push(`/orders/${row.id}`)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{row.title || 'Listing'}</Text>
                <Text style={styles.meta}>{(row.status || 'pending').replaceAll('_', ' ')}</Text>
              </View>
              <Price value={row.price} size={18} />
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 16 },
  tab: { fontFamily: font.medium, fontSize: 14, color: color.muted, fontWeight: '500' },
  on: { color: color.ink },
  error: { color: color.negative, fontFamily: font.regular },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.card, backgroundColor: color.card, borderWidth: 1, borderColor: color.hairline },
  name: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 13, color: color.secondary, marginTop: 2 },
});

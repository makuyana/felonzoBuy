import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { BackLink, Price, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Row = {
  id: number;
  title: string;
  price: number | string;
  price_unit?: string | null;
  category: string;
  status?: string;
};

export default function MyServicesScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/me/listings?kind=service`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load services');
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
    return <SignInGate title="Sign in to see your services" body="Plumbing, tutoring and the rest of what you offer live here." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>My services</Text>
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {rows.length === 0 && !error ? (
          <EmptyPanel title="No services yet" body="Choose Service when you publish from Sell." />
        ) : (
          <View style={styles.list}>
            {rows.map((row, index) => (
              <Pressable
                key={row.id}
                onPress={() => router.push(`/listing/edit/${row.id}`)}
                style={[styles.row, index < rows.length - 1 && styles.border]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{row.title}</Text>
                  <Text style={styles.meta}>{row.category} · {row.status || 'active'}</Text>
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
  error: { color: color.negative, fontFamily: font.regular, marginBottom: 12 },
  list: { backgroundColor: color.card, borderRadius: radius.card, borderWidth: 1, borderColor: color.hairline },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12 },
  border: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  name: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 12, color: color.muted, marginTop: 4 },
});

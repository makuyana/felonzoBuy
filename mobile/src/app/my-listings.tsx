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
  status?: string;
  category: string;
  listing_kind?: string;
  view_count?: number;
  save_count?: number;
};

export default function MyListingsScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/me/listings`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load your listings');
        return;
      }
      setRows(Array.isArray(data) ? data : []);
      setError('');
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!ready) return <Screen />;
  if (!user) {
    return <SignInGate title="Sign in to see your listings" body="Items and services you publish are kept on your account." />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>My listings</Text>
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {rows.length === 0 && !error ? (
          <EmptyPanel title="Nothing listed yet" body="Publish an item or a service from Sell." />
        ) : (
          <View style={styles.list}>
            {rows.map((row, index) => (
              <Pressable
                key={row.id}
                onPress={() => router.push(`/listing/edit/${row.id}`)}
                style={[styles.row, index < rows.length - 1 && styles.border]}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.name} numberOfLines={1}>{row.title}</Text>
                  <Text style={styles.meta}>
                    {row.listing_kind === 'service' ? 'Service' : 'Item'} · {row.status || 'active'}
                    {' · '}{row.view_count || 0} views · {row.save_count || 0} saves
                  </Text>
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
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 16,
  },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative, marginBottom: 12 },
  list: {
    backgroundColor: color.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.hairline,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  border: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  name: { fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: color.muted },
});

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

type Address = { id: number; label?: string | null; line1: string; city?: string | null; province?: string | null };

export default function AddressesScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [rows, setRows] = useState<Address[]>([]);
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    const response = await fetch(`${API_URL}/me/addresses`, { headers: authHeaders(token) });
    const data = await response.json().catch(() => []);
    if (response.ok && Array.isArray(data)) setRows(data);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in" body="Addresses stay on the account." />;

  const add = async () => {
    const response = await fetch(`${API_URL}/me/addresses`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ line1, city, province, label: 'Home' }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Address', typeof data.error === 'string' ? data.error : 'Could not save');
      return;
    }
    setLine1('');
    load();
  };

  const remove = async (id: number) => {
    await fetch(`${API_URL}/me/addresses/${id}`, { method: 'DELETE', headers: authHeaders(token) });
    load();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Addresses</Text>
        {rows.map((row) => (
          <Pressable key={row.id} onPress={() => remove(row.id)} style={styles.row}>
            <Text style={styles.line}>{row.line1}</Text>
            <Text style={styles.meta}>{[row.city, row.province].filter(Boolean).join(', ') || 'Tap to remove'}</Text>
          </Pressable>
        ))}
        <Field label="Street" value={line1} onChangeText={setLine1} />
        <Field label="City" value={city} onChangeText={setCity} />
        <Field label="Province" value={province} onChangeText={setProvince} />
        <PrimaryButton label="Add address" onPress={add} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 8 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500', marginBottom: 8 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.hairline },
  line: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 13, color: color.secondary, marginTop: 2 },
});

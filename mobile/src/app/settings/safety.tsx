import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { isVerified } from '@/components/verified';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

type Blocked = { id: number; first_name: string; last_name: string };

const TIPS = [
  'Pay only through FelonzoBuy. The money stays held until you confirm delivery.',
  'Meet for a handover in a public place, in daylight.',
  'A verified badge means the phone was checked. An ID can still be in review.',
  'Report a person from their profile. Block stops new messages both ways.',
];

export default function SafetyScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [blocked, setBlocked] = useState<Blocked[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    const response = await fetch(`${API_URL}/blocks`, { headers: authHeaders(token) });
    const data = await response.json().catch(() => []);
    if (response.ok && Array.isArray(data)) setBlocked(data);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in" body="Safety tools stay on the account." />;

  const unblock = async (id: number) => {
    await fetch(`${API_URL}/blocks/${id}`, { method: 'DELETE', headers: authHeaders(token) });
    load();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Safety</Text>
        <Pressable onPress={() => router.push('/settings/safety-policy')}><Text style={styles.status}>Safety policy</Text></Pressable>
        <Pressable onPress={() => router.push('/settings/terms')}><Text style={styles.status}>Terms and conditions</Text></Pressable>
        <Pressable onPress={() => router.push('/settings/verification')}>
          <Text style={styles.status}>{isVerified(user) ? 'Verified' : 'Not verified yet'} · ID {user.id_review_status || 'none'}</Text>
        </Pressable>
        {TIPS.map((tip) => (
          <Text key={tip} style={styles.tip}>{tip}</Text>
        ))}
        <Text style={styles.section}>Blocked</Text>
        {blocked.length === 0 ? <Text style={styles.tip}>Nobody is blocked.</Text> : null}
        {blocked.map((person) => (
          <View key={person.id} style={styles.row}>
            <Text style={styles.name}>{person.first_name} {person.last_name}</Text>
            <Pressable onPress={() => unblock(person.id)}><Text style={styles.link}>Unblock</Text></Pressable>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  status: { fontFamily: font.medium, fontSize: 15, color: color.accent, fontWeight: '500' },
  tip: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.ink },
  section: { fontFamily: font.medium, fontSize: 18, color: color.ink, fontWeight: '500', marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  name: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  link: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
});

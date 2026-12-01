import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

const POLICIES = [
  { id: 'anyone', label: 'Anyone' },
  { id: 'existing', label: 'People I already talk to' },
  { id: 'nobody', label: 'Nobody new' },
];

export default function PrivacySettings() {
  const router = useRouter();
  const { user, token, ready, refresh } = useAuth();
  const [showLocation, setShowLocation] = useState(user?.show_location !== false);
  const [policy, setPolicy] = useState(user?.message_policy || 'anyone');

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in" body="Privacy choices stay on the account." />;

  const save = async (next: { show_location: boolean; message_policy: string }) => {
    const response = await fetch(`${API_URL}/me`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone || '',
        ...next,
      }),
    });
    if (!response.ok) {
      Alert.alert('Privacy', 'Could not save');
      return;
    }
    await refresh();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Privacy</Text>
        <Pressable
          style={styles.row}
          onPress={() => {
            const next = !showLocation;
            setShowLocation(next);
            save({ show_location: next, message_policy: policy });
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Show that I have a public profile</Text>
            <Text style={styles.note}>Listing places you type still show on the listing.</Text>
          </View>
          <View style={[styles.pip, showLocation && styles.pipOn]} />
        </Pressable>
        <Text style={styles.section}>Who can message you</Text>
        {POLICIES.map((item) => (
          <Pressable
            key={item.id}
            style={styles.row}
            onPress={() => {
              setPolicy(item.id);
              save({ show_location: showLocation, message_policy: item.id });
            }}
          >
            <Text style={styles.label}>{item.label}</Text>
            <View style={[styles.pip, policy === item.id && styles.pipOn]} />
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  section: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.card, backgroundColor: color.card, borderWidth: 1, borderColor: color.hairline },
  label: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  note: { fontFamily: font.regular, fontSize: 13, color: color.secondary, marginTop: 4 },
  pip: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: color.hairline },
  pipOn: { backgroundColor: color.accent, borderColor: color.accent },
});

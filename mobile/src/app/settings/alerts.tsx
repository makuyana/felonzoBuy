import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

export default function AlertSettings() {
  const router = useRouter();
  const { user, token, ready, refresh } = useAuth();
  const [messages, setMessages] = useState(user?.notify_messages !== false);
  const [offers, setOffers] = useState(user?.notify_offers !== false);
  const [orders, setOrders] = useState(user?.notify_orders !== false);

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in" body="Notification choices stay on the account." />;

  const save = async (next: { notify_messages: boolean; notify_offers: boolean; notify_orders: boolean }) => {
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
      Alert.alert('Notifications', 'Could not save');
      return;
    }
    await refresh();
  };

  const rows = [
    { label: 'Messages', value: messages, set: setMessages, key: 'notify_messages' as const },
    { label: 'Offers', value: offers, set: setOffers, key: 'notify_offers' as const },
    { label: 'Orders', value: orders, set: setOrders, key: 'notify_orders' as const },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Notifications</Text>
        <Text style={styles.note}>Saves always notify you. These three can be quiet.</Text>
        {rows.map((row) => (
          <Pressable
            key={row.key}
            style={styles.row}
            onPress={() => {
              const next = !row.value;
              row.set(next);
              save({ notify_messages: messages, notify_offers: offers, notify_orders: orders, [row.key]: next });
            }}
          >
            <Text style={styles.label}>{row.label}</Text>
            <View style={[styles.pip, row.value && styles.pipOn]} />
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  note: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.secondary },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: radius.card, backgroundColor: color.card, borderWidth: 1, borderColor: color.hairline },
  label: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  pip: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.raised },
  pipOn: { backgroundColor: color.accent, borderColor: color.accent },
});

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

export default function PayoutSettings() {
  const router = useRouter();
  const { user, token, ready, refresh } = useAuth();
  const [holder, setHolder] = useState(user?.payout_holder || '');
  const [bank, setBank] = useState(user?.payout_bank || '');
  const [account, setAccount] = useState(user?.payout_account || '');

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in" body="Payout details stay on the account." />;

  const save = async () => {
    const response = await fetch(`${API_URL}/me`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone || '',
        payout_holder: holder,
        payout_bank: bank,
        payout_account: account,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Payouts', typeof data.error === 'string' ? data.error : 'Could not save');
      return;
    }
    await refresh();
    Alert.alert('Payouts', 'Saved');
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Payouts</Text>
        <Text style={styles.note}>
          Stub for later. FelonzoBuy holds a buyer’s payment, then releases it here. No card numbers. A bank payout provider is not connected yet.
        </Text>
        <Field label="Account holder" value={holder} onChangeText={setHolder} />
        <Field label="Bank" value={bank} onChangeText={setBank} />
        <Field label="Account number" value={account} onChangeText={setAccount} keyboardType="number-pad" />
        <PrimaryButton label="Save" onPress={save} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500', marginBottom: 8 },
  note: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.secondary, marginBottom: 16 },
});

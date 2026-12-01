import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

export default function AccountSettings() {
  const router = useRouter();
  const { user, token, ready, refresh, logout } = useAuth();
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [handle, setHandle] = useState(user?.handle || '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in" body="Your name and password stay on the account." />;

  const save = async () => {
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/me`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim(),
          handle: handle.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Account', typeof data.error === 'string' ? data.error : 'Could not save');
        return;
      }
      await refresh();
      Alert.alert('Account', 'Saved');
    } catch {
      Alert.alert('Account', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    const response = await fetch(`${API_URL}/me/password`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ current_password: current, new_password: next }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Password', typeof data.error === 'string' ? data.error : 'Could not change the password');
      return;
    }
    setCurrent('');
    setNext('');
    Alert.alert('Password', 'Updated');
  };

  const remove = () => {
    Alert.alert('Delete account', 'This closes the account. Listings and orders stay on record.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const response = await fetch(`${API_URL}/me/delete`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ password }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            Alert.alert('Account', typeof data.error === 'string' ? data.error : 'Could not delete the account');
            return;
          }
          await logout();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Account</Text>
        <Text style={styles.email}>{user.email}</Text>
        <Field label="First name" value={firstName} onChangeText={setFirstName} />
        <Field label="Last name" value={lastName} onChangeText={setLastName} />
        <Field label="Handle" value={handle} onChangeText={setHandle} autoCapitalize="none" />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <PrimaryButton label={busy ? 'Saving' : 'Save profile'} onPress={save} disabled={busy} />
        <Text style={styles.section}>Password</Text>
        <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry />
        <Field label="New password" value={next} onChangeText={setNext} secureTextEntry />
        <SecondaryButton label="Change password" onPress={changePassword} />
        <Text style={styles.section}>Delete account</Text>
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <SecondaryButton label="Delete account" onPress={remove} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 48 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500', marginBottom: 8 },
  email: { fontFamily: font.regular, fontSize: 14, color: color.secondary, marginBottom: 16 },
  section: { fontFamily: font.medium, fontSize: 18, color: color.ink, fontWeight: '500', marginTop: 28, marginBottom: 12 },
});

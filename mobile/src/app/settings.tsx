import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, token, ready, refresh, logout } = useAuth();
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFirstName(user.first_name || '');
    setLastName(user.last_name || '');
    setPhone(user.phone || '');
  }, [user]);

  if (!ready) return <Screen />;
  if (!user) {
    return <SignInGate title="Sign in to your account" body="Name, phone and listings stay with the person who signed in." />;
  }

  const save = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert('Settings', 'First name and last name are required');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/me`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Settings', typeof data.error === 'string' ? data.error : 'Could not save your details');
        return;
      }
      await refresh();
      Alert.alert('Settings', 'Saved');
    } catch {
      Alert.alert('Settings', `The server can't be reached at ${API_URL}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.email}>{user.email}</Text>
        <Field label="First name" value={firstName} onChangeText={setFirstName} />
        <Field label="Last name" value={lastName} onChangeText={setLastName} />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <PrimaryButton label={saving ? 'Saving' : 'Save'} onPress={save} disabled={saving} />
        <View style={{ height: 12 }} />
        <SecondaryButton
          label="Log out"
          onPress={async () => {
            await logout();
            router.replace('/profile');
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 8,
  },
  email: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
    marginBottom: 24,
  },
});

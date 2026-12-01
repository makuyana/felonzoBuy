import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { isVerified, VerifiedMark } from '@/components/verified';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';
import { uploadPhoto } from '@/lib/upload-photo';

export default function VerificationScreen() {
  const router = useRouter();
  const { user, token, ready, refresh } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '');
  const [code, setCode] = useState('');
  const [hint, setHint] = useState('');

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in to verify" body="The badge sits on your account." />;

  const start = async () => {
    const response = await fetch(`${API_URL}/verification/phone/start`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ phone }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Phone', typeof data.error === 'string' ? data.error : 'Could not send a code');
      return;
    }
    setHint(data.test_code ? `Test code ${data.test_code}` : 'Code sent');
  };

  const confirm = async () => {
    const response = await fetch(`${API_URL}/verification/phone/confirm`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ code }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Phone', typeof data.error === 'string' ? data.error : 'That code did not match');
      return;
    }
    await refresh();
    Alert.alert('Verified', 'Your phone is verified');
  };

  const uploadId = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('ID', 'Allow photo access to upload a document');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (picked.canceled || !picked.assets[0]) return;
    try {
      const url = await uploadPhoto(picked.assets[0].uri, token);
      const response = await fetch(`${API_URL}/verification/id`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ url }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('ID', typeof data.error === 'string' ? data.error : 'Could not submit the document');
        return;
      }
      await refresh();
      Alert.alert('ID', 'Submitted for review');
    } catch (error) {
      Alert.alert('ID', error instanceof Error ? error.message : 'Could not upload');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Verification</Text>
        <Text style={styles.bodyText}>
          A phone check gives you the badge now. An ID upload waits for review. A real provider can replace both later.
        </Text>
        {isVerified(user) ? (
          <View style={styles.okRow}><VerifiedMark /><Text style={styles.ok}>Verified</Text></View>
        ) : (
          <Text style={styles.meta}>Not verified yet</Text>
        )}
        <Text style={styles.meta}>ID: {user.id_review_status || 'none'}</Text>
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <SecondaryButton label="Send test code" onPress={start} />
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" />
        <PrimaryButton label="Confirm phone" onPress={confirm} />
        <Text style={styles.section}>ID document</Text>
        <SecondaryButton label="Upload ID" onPress={uploadId} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  bodyText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.secondary },
  meta: { fontFamily: font.regular, fontSize: 14, color: color.secondary },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ok: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  hint: { fontFamily: font.mono, fontSize: 14, color: color.accent },
  section: { fontFamily: font.medium, fontSize: 18, color: color.ink, fontWeight: '500', marginTop: 12 },
});

import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { API_URL } from '@/constants/api';
import { TERMS_VERSION } from '@/constants/legal';
import { BackLink, BrandLockup, Field, PrimaryButton, Screen } from '@/components/ui';
import { color, font } from '@/constants/brand';

export default function RegisterScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    const first_name = firstName.trim();
    const last_name = lastName.trim();
    const trimmedEmail = email.trim();

    if (!first_name || !last_name || !trimmedEmail || !password) {
      Alert.alert('Create account', 'First name, last name, email and password are required');
      return;
    }

    if (!trimmedEmail.includes('@')) {
      Alert.alert('Create account', 'Enter an email address');
      return;
    }

    if (!accepted) {
      Alert.alert('Create account', 'Accept the terms and safety policy to continue');
      return;
    }

    setSubmitting(true);
    try {
      let response: Response;
      try {
        response = await fetch(`${API_URL}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name,
            last_name,
            email: trimmedEmail,
            phone: phone.trim(),
            password,
            accept_terms: true,
            terms_version: TERMS_VERSION,
          }),
        });
      } catch {
        Alert.alert('Create account', `The server can't be reached at ${API_URL}`);
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        Alert.alert('Create account', data.error || 'Registration failed');
        return;
      }

      try {
        await login(trimmedEmail, password);
        router.replace('/');
      } catch {
        router.replace('/login');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <BackLink
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
          <View style={styles.lockup}>
            <BrandLockup />
          </View>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Buy, sell and find local services</Text>
          <Field label="First name" placeholder="Thabo" value={firstName} onChangeText={setFirstName} />
          <Field label="Last name" placeholder="Nkosi" value={lastName} onChangeText={setLastName} />
          <Field
            label="Email"
            placeholder="you@email.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Field
            label="Phone"
            placeholder="082 123 4567"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <Field
            label="Password"
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <Pressable onPress={() => setAccepted((value) => !value)} style={styles.accept}>
            <View style={[styles.box, accepted && styles.boxOn]} />
            <Text style={styles.acceptText}>
              I am 18 or older and I agree to the Terms and Conditions and Safety Policy
            </Text>
          </Pressable>
          <View style={styles.links}>
            <Pressable onPress={() => router.push('/settings/terms')}><Text style={styles.switchLink}>Terms</Text></Pressable>
            <Pressable onPress={() => router.push('/settings/safety-policy')}><Text style={styles.switchLink}>Safety policy</Text></Pressable>
          </View>
          <PrimaryButton
            label={submitting ? 'Creating account' : 'Create account'}
            onPress={handleRegister}
            disabled={submitting || !accepted}
          />
          <Pressable onPress={() => router.push('/login')} style={styles.switch}>
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.switchLink}>Log in</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  lockup: {
    marginTop: 24,
    marginBottom: 32,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
  },
  subtitle: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
    marginTop: 8,
    marginBottom: 24,
  },
  accept: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 8 },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: color.hairline, marginTop: 2 },
  boxOn: { backgroundColor: color.accent, borderColor: color.accent },
  acceptText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.ink },
  links: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  switch: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  switchText: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
  },
  switchLink: {
    fontFamily: font.medium,
    color: color.ink,
    fontWeight: '500',
  },
});

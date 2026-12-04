import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { BackLink, BrandLockup, Field, PrimaryButton, Screen } from '@/components/ui';
import { color, font } from '@/constants/brand';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Alert.alert('Log in', 'Email and password are required');
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      router.replace('/');
    } catch (error) {
      Alert.alert('Log in', error instanceof Error ? error.message : 'Log in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        <BackLink
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <View style={styles.lockup}>
          <BrandLockup />
        </View>
        <Text style={styles.title}>Log in</Text>
        <Text style={styles.subtitle}>Buy and sell on FelonzoBuy</Text>
        <Field
          label="Email"
          placeholder="you@email.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Field
          label="Password"
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <PrimaryButton
          label={submitting ? 'Logging in' : 'Log in'}
          onPress={handleLogin}
          disabled={submitting}
        />
        <Pressable onPress={() => router.push('/register')} style={styles.switch}>
          <Text style={styles.switchText}>
            No account yet? <Text style={styles.switchLink}>Create account</Text>
          </Text>
        </Pressable>
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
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

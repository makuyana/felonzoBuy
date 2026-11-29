import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { API_URL } from '@/constants/api';
import { BackLink, BrandLockup, Field, PrimaryButton, Screen } from '@/components/ui';
import { color, font } from '@/constants/brand';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Login failed:', data);
        return;
      }

      await SecureStore.setItemAsync('token', data.token);
      await SecureStore.setItemAsync('user', JSON.stringify(data.user));

      router.replace('/');
    } catch (error) {
      console.error('Network error:', error);
    }
  };

  return (
    <Screen>
      <View style={styles.body}>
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
        <PrimaryButton label="Log in" onPress={handleLogin} />
        <Pressable onPress={() => router.push('/register')} style={styles.switch}>
          <Text style={styles.switchText}>
            No account yet? <Text style={styles.switchLink}>Create account</Text>
          </Text>
        </Pressable>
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

import { TextInput, Pressable,Text, StyleSheet, useColorScheme } from 'react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  const handleRegister = async () => {
    try {
      const response = await fetch('http://192.168.1.105:3000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          password,
        }),
      });
 
      const data = await response.json();

      if (!response.ok) {
        console.error('Registration failed:', data);
        return;
      }

      console.log('Registered:', data);
    } catch (error) {
      console.error('Network error:', error);
    }
  };


  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Create Account</ThemedText>

      <ThemedText style={styles.label}>First Name</ThemedText>
      <TextInput style={[styles.input, { color: colors.text }]} placeholder="e.g. Thabo" placeholderTextColor="#888" value={firstName} onChangeText={setFirstName} />

      <ThemedText style={styles.label}>Last Name</ThemedText>
      <TextInput style={[styles.input, { color: colors.text }]} placeholder="e.g. Nkosi" placeholderTextColor="#888" value={lastName} onChangeText={setLastName} />

      <ThemedText style={styles.label}>Email</ThemedText>
      <TextInput style={[styles.input, { color: colors.text }]} placeholder="you@example.com" placeholderTextColor="#888" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

      <ThemedText style={styles.label}>Phone</ThemedText>
      <TextInput style={[styles.input, { color: colors.text }]} placeholder="0821234567" placeholderTextColor="#888" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

      <ThemedText style={styles.label}>Password</ThemedText>
      <TextInput style={[styles.input, { color: colors.text }]} placeholder="Choose a password" placeholderTextColor="#888" value={password} onChangeText={setPassword} secureTextEntry />

      <Pressable style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Register</Text>
      </Pressable>
    </ThemedView>
  );

}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 12 },
  label: { marginBottom: 4, fontWeight: '600' },
  button: {
  backgroundColor: '#3f9642',
  borderRadius: 12,
  paddingVertical: 14,
  alignItems: 'center',
  marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
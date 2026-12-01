import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`${API_URL}/listings/${id}`);
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) return;
    setTitle(data.title || '');
    setDescription(data.description || '');
    setPrice(String(data.price ?? ''));
    setLocation(data.location || '');
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to edit" body="Only the person who listed this can change it." />;

  const save = async () => {
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/listings/${id}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify({ title, description, price: parseFloat(price), location }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Listing', typeof data.error === 'string' ? data.error : 'Could not save this listing');
        return;
      }
      router.back();
    } catch {
      Alert.alert('Listing', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    Alert.alert('Delete listing', 'This removes the listing and its messages.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const response = await fetch(`${API_URL}/listings/${id}`, {
            method: 'DELETE',
            headers: authHeaders(token),
          });
          if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            Alert.alert('Listing', typeof data.error === 'string' ? data.error : 'Could not delete this listing');
            return;
          }
          router.replace('/my-listings');
        },
      },
    ]);
  };

  const markSold = async () => {
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/listings/${id}/sold`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ buyer_email: buyerEmail.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Sold', typeof data.error === 'string' ? data.error : 'Could not mark this as sold');
        return;
      }
      Alert.alert('Sold', buyerEmail.trim() ? 'Marked as sold to that buyer' : 'Marked as sold');
      router.back();
    } catch {
      Alert.alert('Sold', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/my-listings'))} />
        <Text style={styles.title}>Edit listing</Text>
        <Field label="Title" value={title} onChangeText={setTitle} />
        <Field label="Price" prefix="R" value={price} onChangeText={setPrice} keyboardType="numeric" />
        <Field label="Location" value={location} onChangeText={setLocation} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline />
        <PrimaryButton label={busy ? 'Saving' : 'Save'} onPress={save} disabled={busy} />
        <Text style={styles.section}>Mark as sold</Text>
        <Field
          label="Buyer email"
          placeholder="Optional"
          value={buyerEmail}
          onChangeText={setBuyerEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <SecondaryButton label="Mark as sold" onPress={markSold} />
        <Text style={styles.section}>Remove</Text>
        <SecondaryButton label="Delete listing" onPress={remove} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 48 },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 16,
  },
  section: {
    fontFamily: font.medium,
    fontSize: 16,
    lineHeight: 22,
    color: color.ink,
    fontWeight: '500',
    marginTop: 28,
    marginBottom: 12,
  },
});

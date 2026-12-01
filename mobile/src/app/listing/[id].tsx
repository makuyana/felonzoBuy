import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { BackLink, Price, Screen, SecondaryButton, PrimaryButton } from '@/components/ui';
import { API_URL, authHeaders, mediaUrl } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Listing = {
  id: number;
  title: string;
  description?: string | null;
  price: number | string;
  category: string;
  location: string;
  listing_kind?: string;
  price_unit?: string | null;
  seller_id: number;
  seller_first_name?: string;
  seller_last_name?: string;
  seller_avatar_url?: string | null;
  status?: string;
  saved?: boolean;
  images?: { id: number; url: string }[];
};

export default function ListingDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token } = useAuth();
  const { width } = useWindowDimensions();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const response = await fetch(`${API_URL}/listings/${id}`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.message === 'string' ? data.message : 'Listing not found');
        return;
      }
      setListing(data);
      setSaved(Boolean(data.saved));
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [id, token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggleSaved = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    setBusy(true);
    try {
      const response = saved
        ? await fetch(`${API_URL}/saved/${id}`, { method: 'DELETE', headers: authHeaders(token) })
        : await fetch(`${API_URL}/saved`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ listing_id: Number(id) }),
          });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        Alert.alert('Saved', typeof data.error === 'string' ? data.error : 'Could not update saved items');
        return;
      }
      setSaved(!saved);
    } catch {
      Alert.alert('Saved', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const messageSeller = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/conversations`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ listing_id: Number(id) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.id) {
        Alert.alert('Message', typeof data.error === 'string' ? data.error : 'Could not open a conversation');
        return;
      }
      const name = listing?.seller_first_name || 'Seller';
      router.push(
        `/conversations/${data.id}?name=${encodeURIComponent(name)}&listing=${encodeURIComponent(listing?.title || '')}`,
      );
    } catch {
      Alert.alert('Message', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const mine = user && listing ? Number(user.id) === Number(listing.seller_id) : false;
  const frame = width - 48;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {listing ? (
          <>
            {listing.images && listing.images.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gallery}>
                {listing.images.map((image) => (
                  <Image
                    key={image.id}
                    source={{ uri: mediaUrl(image.url) }}
                    style={{ width: frame, height: 220, borderRadius: radius.card, backgroundColor: color.raised }}
                    contentFit="cover"
                  />
                ))}
              </ScrollView>
            ) : (
              <View style={[styles.placeholder, { height: 160 }]} />
            )}
            <Text style={styles.meta}>
              {listing.listing_kind === 'service' ? 'Service' : 'Item'} · {listing.category}
              {listing.status && listing.status !== 'active' ? ` · ${listing.status}` : ''}
            </Text>
            <Text style={styles.title}>{listing.title}</Text>
            <Price value={listing.price} unit={listing.price_unit} size={28} />
            <Text style={styles.location}>{listing.location}</Text>
            {listing.seller_first_name ? (
              <Pressable style={styles.sellerRow} onPress={() => router.push(`/users/${listing.seller_id}`)}>
                <Avatar
                  name={`${listing.seller_first_name} ${listing.seller_last_name}`}
                  url={listing.seller_avatar_url}
                  size={36}
                />
                <Text style={styles.seller}>
                  Listed by {listing.seller_first_name} {listing.seller_last_name}
                </Text>
              </Pressable>
            ) : null}
            {listing.description ? <Text style={styles.description}>{listing.description}</Text> : null}
            <View style={styles.actions}>
              <Pressable style={styles.save} onPress={toggleSaved} disabled={busy}>
                <Ionicons name={saved ? 'heart' : 'heart-outline'} size={18} color={saved ? color.accent : color.secondary} />
                <Text style={styles.saveText}>{saved ? 'Saved' : 'Save'}</Text>
              </Pressable>
              {mine ? (
                <SecondaryButton label="Edit listing" onPress={() => router.push(`/listing/edit/${listing.id}`)} />
              ) : (
                <PrimaryButton label="Message seller" onPress={messageSeller} disabled={busy} />
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 12,
  },
  error: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.negative,
  },
  gallery: {
    gap: 8,
  },
  placeholder: {
    borderRadius: radius.card,
    backgroundColor: color.raised,
  },
  meta: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.muted,
    marginTop: 4,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
  },
  location: {
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: color.secondary,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  seller: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
  },
  description: {
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: color.ink,
    marginTop: 4,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  save: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 36,
  },
  saveText: {
    fontFamily: font.medium,
    fontSize: 14,
    color: color.secondary,
    fontWeight: '500',
  },
});

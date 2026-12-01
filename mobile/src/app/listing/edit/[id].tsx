import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders, mediaUrl } from '@/constants/api';
import { ITEM_CATEGORIES, SERVICE_CATEGORIES, type ListingKind, type PriceUnit } from '@/constants/catalog';
import { color, font, radius } from '@/constants/brand';
import { uploadPhoto } from '@/lib/upload-photo';

type Photo = { key: string; remoteUrl?: string; localUri?: string };

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [kind, setKind] = useState<ListingKind>('item');
  const [category, setCategory] = useState('Tech');
  const [priceUnit, setPriceUnit] = useState<PriceUnit>('fixed');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);

  const categories = kind === 'service' ? SERVICE_CATEGORIES : ITEM_CATEGORIES;

  const load = useCallback(async () => {
    const response = await fetch(`${API_URL}/listings/${id}`, { headers: authHeaders(token) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) return;
    setTitle(data.title || '');
    setDescription(data.description || '');
    setPrice(String(Math.round(Number(data.price ?? 0))));
    setLocation(data.location || '');
    setKind(data.listing_kind === 'service' ? 'service' : 'item');
    setCategory(data.category || 'Other');
    setPriceUnit(data.price_unit === 'from' || data.price_unit === 'hour' ? data.price_unit : 'fixed');
    setPhotos(
      (data.images || []).map((image: { id: number; url: string }) => ({
        key: `remote-${image.id}`,
        remoteUrl: image.url,
      })),
    );
  }, [id, token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const move = (index: number, direction: -1 | 1) => {
    setPhotos((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const addPhotos = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photos', 'Allow photo access to add pictures');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 6 - photos.length,
      quality: 0.7,
    });
    if (result.canceled) return;
    setPhotos((current) => [
      ...current,
      ...result.assets.map((asset) => ({ key: asset.uri, localUri: asset.uri })),
    ].slice(0, 6));
  };

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to edit" body="Only the person who listed this can change it." />;

  const save = async () => {
    setBusy(true);
    try {
      const image_urls: string[] = [];
      for (const photo of photos) {
        if (photo.remoteUrl) image_urls.push(photo.remoteUrl);
        else if (photo.localUri) image_urls.push(await uploadPhoto(photo.localUri, token));
      }
      const response = await fetch(`${API_URL}/listings/${id}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify({
          title,
          description,
          price: parseFloat(price),
          location,
          category,
          listing_kind: kind,
          price_unit: kind === 'service' ? priceUnit : 'fixed',
          image_urls,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Listing', typeof data.error === 'string' ? data.error : 'Could not save this listing');
        return;
      }
      router.back();
    } catch (error) {
      Alert.alert('Listing', error instanceof Error ? error.message : `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const removeListing = () => {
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
        <Text style={styles.label}>Type</Text>
        <View style={styles.chips}>
          <Choice label="Item" active={kind === 'item'} onPress={() => { setKind('item'); setPriceUnit('fixed'); setCategory(ITEM_CATEGORIES[0]); }} />
          <Choice label="Service" active={kind === 'service'} onPress={() => { setKind('service'); setCategory(SERVICE_CATEGORIES[0]); }} />
        </View>
        <Field label="Title" value={title} onChangeText={setTitle} />
        <Field label={priceUnit === 'hour' ? 'Rate' : 'Price'} prefix="R" value={price} onChangeText={setPrice} keyboardType="numeric" />
        {kind === 'service' ? (
          <View style={styles.chips}>
            <Choice label="Fixed" active={priceUnit === 'fixed'} onPress={() => setPriceUnit('fixed')} />
            <Choice label="From" active={priceUnit === 'from'} onPress={() => setPriceUnit('from')} />
            <Choice label="Per hour" active={priceUnit === 'hour'} onPress={() => setPriceUnit('hour')} />
          </View>
        ) : null}
        <Text style={styles.label}>Category</Text>
        <View style={styles.chips}>
          {categories.map((name) => (
            <Choice key={name} label={name} active={category === name} onPress={() => setCategory(name)} />
          ))}
        </View>
        <Field label="Location" value={location} onChangeText={setLocation} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline />
        <Text style={styles.label}>Photos</Text>
        <Text style={styles.hint}>The first photo is the cover. Up to 6.</Text>
        {photos.map((photo, index) => (
          <View key={photo.key} style={styles.photoRow}>
            <Image
              source={{ uri: photo.localUri || mediaUrl(photo.remoteUrl) }}
              style={styles.thumb}
              contentFit="cover"
            />
            <Text style={styles.photoMeta}>{index === 0 ? 'Cover' : `${index + 1}`}</Text>
            <Pressable onPress={() => move(index, -1)}><Text style={styles.link}>Left</Text></Pressable>
            <Pressable onPress={() => move(index, 1)}><Text style={styles.link}>Right</Text></Pressable>
            <Pressable onPress={() => setPhotos((current) => current.filter((item) => item.key !== photo.key))}>
              <Text style={styles.link}>Remove</Text>
            </Pressable>
          </View>
        ))}
        {photos.length < 6 ? (
          <Pressable onPress={addPhotos} style={styles.add}>
            <Text style={styles.link}>Add photo</Text>
          </Pressable>
        ) : null}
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
        <SecondaryButton label="Delete listing" onPress={removeListing} />
      </ScrollView>
    </Screen>
  );
}

function Choice({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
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
  label: {
    fontFamily: font.medium,
    fontSize: 13,
    lineHeight: 18,
    color: color.ink,
    fontWeight: '500',
    marginBottom: 8,
  },
  hint: { fontFamily: font.regular, fontSize: 12, color: color.muted, marginTop: -4, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.control,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.medium, fontSize: 14, color: color.secondary, fontWeight: '500' },
  chipTextActive: { color: color.onAccent },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  thumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: color.raised },
  photoMeta: { width: 48, fontFamily: font.regular, fontSize: 12, color: color.muted },
  link: { fontFamily: font.medium, fontSize: 13, color: color.accent, fontWeight: '500' },
  add: { marginBottom: 16 },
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

import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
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
import { SignInGate } from '@/components/sign-in-gate';
import { Field, PrimaryButton, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { ITEM_CATEGORIES, SERVICE_CATEGORIES, type ListingKind, type PriceUnit } from '@/constants/catalog';
import { color, font, radius } from '@/constants/brand';

type Photo = { uri: string };

export default function SellScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();

  const [kind, setKind] = useState<ListingKind>('item');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [priceUnit, setPriceUnit] = useState<PriceUnit>('fixed');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[1]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const categories = kind === 'service' ? SERVICE_CATEGORIES : ITEM_CATEGORIES;

  const chooseKind = (next: ListingKind) => {
    setKind(next);
    setCategory(next === 'service' ? SERVICE_CATEGORIES[0] : ITEM_CATEGORIES[1]);
    if (next === 'item') setPriceUnit('fixed');
  };

  const pickPhotos = async () => {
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
    if (!result.canceled) {
      setPhotos((current) => [...current, ...result.assets.map((asset) => ({ uri: asset.uri }))].slice(0, 6));
    }
  };

  const uploadPhotos = async () => {
    const urls: string[] = [];
    for (const photo of photos) {
      const body = new FormData();
      body.append('photo', {
        uri: photo.uri,
        name: 'photo.jpg',
        type: 'image/jpeg',
      } as unknown as Blob);
      const response = await fetch(`${API_URL}/uploads`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.url !== 'string') {
        throw new Error(typeof data.error === 'string' ? data.error : 'Could not upload a photo');
      }
      urls.push(data.url);
    }
    return urls;
  };

  const handlePublish = async () => {
    if (!title.trim() || !price) {
      setMessage({ type: 'error', text: 'Add a title and a price' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const image_urls = await uploadPhotos();
      const response = await fetch(`${API_URL}/listings`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          title: title.trim(),
          price: parseFloat(price),
          category,
          location: location.trim(),
          description: description.trim(),
          listing_kind: kind,
          price_unit: kind === 'service' ? priceUnit : 'fixed',
          image_urls,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Could not publish this listing');
      }

      setMessage({ type: 'success', text: 'Listing posted' });
      setTitle('');
      setPrice('');
      setLocation('');
      setDescription('');
      setPhotos([]);
      setTimeout(() => {
        router.push('/');
      }, 800);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not publish this listing. Try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready) return <Screen />;
  if (!user) {
    return (
      <SignInGate
        title="Sign in to list"
        body="Your name is shown with the item or service you publish."
      />
    );
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>{kind === 'service' ? 'Offer a service' : 'List an item'}</Text>
          <Text style={styles.subtitle}>A title, a price and where it is</Text>

          {message ? (
            <View style={styles.banner}>
              <Text style={[styles.bannerText, message.type === 'success' ? styles.bannerSuccess : styles.bannerError]}>
                {message.text}
              </Text>
            </View>
          ) : null}

          <Text style={styles.label}>Type</Text>
          <View style={styles.chips}>
            <Chip label="Item" active={kind === 'item'} onPress={() => chooseKind('item')} />
            <Chip label="Service" active={kind === 'service'} onPress={() => chooseKind('service')} />
          </View>

          <Field
            label={kind === 'service' ? 'Service' : 'Item title'}
            placeholder={kind === 'service' ? 'Leak repair' : 'Mountain bike'}
            value={title}
            onChangeText={setTitle}
          />
          <Field
            label={priceUnit === 'hour' ? 'Rate' : 'Price'}
            prefix="R"
            placeholder="2 500"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />

          {kind === 'service' ? (
            <View style={styles.field}>
              <Text style={styles.label}>How the price reads</Text>
              <View style={styles.chips}>
                <Chip label="Fixed" active={priceUnit === 'fixed'} onPress={() => setPriceUnit('fixed')} />
                <Chip label="From" active={priceUnit === 'from'} onPress={() => setPriceUnit('from')} />
                <Chip label="Per hour" active={priceUnit === 'hour'} onPress={() => setPriceUnit('hour')} />
              </View>
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.chips}>
              {categories.map((cat) => (
                <Chip key={cat} label={cat} active={category === cat} onPress={() => setCategory(cat)} />
              ))}
            </View>
          </View>

          <Field label="Location" placeholder="Johannesburg" value={location} onChangeText={setLocation} />

          <View style={styles.field}>
            <Text style={styles.label}>Photos</Text>
            <Text style={styles.hint}>Up to 6</Text>
            <View style={styles.photos}>
              {photos.map((photo) => (
                <Pressable
                  key={photo.uri}
                  onPress={() => setPhotos((current) => current.filter((item) => item.uri !== photo.uri))}
                  accessibilityLabel="Remove photo"
                >
                  <Image source={{ uri: photo.uri }} style={styles.thumb} contentFit="cover" />
                </Pressable>
              ))}
              {photos.length < 6 ? (
                <Pressable style={styles.addPhoto} onPress={pickPhotos}>
                  <Text style={styles.addPhotoText}>Add</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <Field
            label="Description"
            placeholder={kind === 'service' ? 'What you do and where you travel' : 'Condition and why you are selling'}
            multiline
            value={description}
            onChangeText={setDescription}
          />

          <PrimaryButton
            label={submitting ? 'Publishing' : 'Publish listing'}
            onPress={handlePublish}
            disabled={submitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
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
  banner: {
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: color.hairline,
    backgroundColor: color.raised,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
  },
  bannerText: {
    fontFamily: font.medium,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  bannerSuccess: {
    color: color.positive,
  },
  bannerError: {
    color: color.negative,
  },
  field: {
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
  hint: {
    fontFamily: font.regular,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
    marginTop: -4,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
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
  chipActive: {
    backgroundColor: color.accent,
    borderColor: color.accent,
  },
  chipText: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.secondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: color.onAccent,
  },
  photos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: color.raised,
  },
  addPhoto: {
    width: 72,
    height: 72,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: color.hairline,
    backgroundColor: color.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoText: {
    fontFamily: font.medium,
    fontSize: 13,
    color: color.secondary,
    fontWeight: '500',
  },
});

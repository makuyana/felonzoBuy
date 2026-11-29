import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Field, PrimaryButton, Screen } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';

const CATEGORIES = ['Cars', 'Tech', 'Home', 'Fashion', 'Sports'];

export default function SellScreen() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Tech');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const API_URL = Platform.OS === 'web'
    ? 'http://localhost:3000'
    : 'http://192.168.43.173:3000';

  const handlePublish = async () => {
    if (!title || !price) {
      setMessage({ type: 'error', text: 'Add a title and a price' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const token = await SecureStore.getItemAsync('token');

      const response = await fetch(`${API_URL}/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          price: parseFloat(price),
          category,
          location,
          image_url: imageUrl || undefined,
          description,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      setMessage({ type: 'success', text: 'Listing posted' });

      setTitle('');
      setPrice('');
      setCategory('Tech');
      setLocation('');
      setImageUrl('');
      setDescription('');

      setTimeout(() => {
        router.push('/');
      }, 1200);
    } catch (error) {
      console.error('Error creating listing:', error);
      setMessage({ type: 'error', text: 'Could not publish this listing. Try again.' });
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
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>List an item</Text>
          <Text style={styles.subtitle}>A title, a price and where it is</Text>

          {message ? (
            <View style={styles.banner}>
              <Text
                style={[
                  styles.bannerText,
                  message.type === 'success' ? styles.bannerSuccess : styles.bannerError,
                ]}
              >
                {message.text}
              </Text>
            </View>
          ) : null}

          <Field
            label="Item title"
            placeholder="Mountain bike"
            value={title}
            onChangeText={setTitle}
          />
          <Field
            label="Price"
            prefix="R"
            placeholder="2 500"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />

          <View style={styles.field}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.chips}>
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Field
            label="Location"
            placeholder="Johannesburg"
            value={location}
            onChangeText={setLocation}
          />
          <Field
            label="Image link"
            placeholder="https://"
            autoCapitalize="none"
            value={imageUrl}
            onChangeText={setImageUrl}
          />
          <Field
            label="Description"
            placeholder="Condition and why you are selling"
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
});

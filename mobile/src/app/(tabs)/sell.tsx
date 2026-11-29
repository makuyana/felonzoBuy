import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';

import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

import { ThemedView } from '@/components/themed-view';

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
      setMessage({ type: 'error', text: 'Please fill in title and price.' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      // NOTE: confirm 'token' matches the key name used when login.tsx
      // saves it with SecureStore.setItemAsync(...)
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

      setMessage({ type: 'success', text: 'Listing posted successfully! 🎉' });

      // Reset form
      setTitle('');
      setPrice('');
      setCategory('Tech');
      setLocation('');
      setImageUrl('');
      setDescription('');

      // Give the success message a moment to show, then go back to Home
      setTimeout(() => {
        router.push('/');
      }, 1200);

    } catch (error) {
      console.error('Error creating listing:', error);
      setMessage({ type: 'error', text: 'Failed to publish listing. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >

          {/* HEADER */}
          <Text style={styles.title}>List an Item</Text>
          <Text style={styles.subtitle}>
            Turn your unused items into cash instantly on FelonzoBuy.
          </Text>

          {/* MESSAGE BANNER */}
          {message && (
            <View
              style={[
                styles.banner,
                message.type === 'success' ? styles.bannerSuccess : styles.bannerError,
              ]}
            >
              <Text style={styles.bannerText}>{message.text}</Text>
            </View>
          )}

          {/* TITLE */}
          <View style={styles.field}>
            <Text style={styles.label}>Item Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Mountain Bike or iPhone 13"
              placeholderTextColor="#999"
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* PRICE */}
          <View style={styles.field}>
            <Text style={styles.label}>Price (R)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 2500"
              placeholderTextColor="#999"
              keyboardType="numeric"
              value={price}
              onChangeText={setPrice}
            />
          </View>

          {/* CATEGORY */}
          <View style={styles.field}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryRow}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[
                    styles.categoryChip,
                    category === cat && styles.categoryChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      category === cat && styles.categoryChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* LOCATION */}
          <View style={styles.field}>
            <Text style={styles.label}>Location</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Johannesburg, Sandton"
              placeholderTextColor="#999"
              value={location}
              onChangeText={setLocation}
            />
          </View>

          {/* IMAGE URL */}
          <View style={styles.field}>
            <Text style={styles.label}>Image URL (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://images.unsplash.com/..."
              placeholderTextColor="#999"
              autoCapitalize="none"
              value={imageUrl}
              onChangeText={setImageUrl}
            />
          </View>

          {/* DESCRIPTION */}
          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe condition, reason for selling..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {/* SUBMIT */}
          <Pressable
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={handlePublish}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? 'Publishing...' : 'Publish Listing'}
            </Text>
          </Pressable>

        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 55,
    paddingBottom: 40,
  },

  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111111',
  },

  subtitle: {
    fontSize: 12,
    color: '#777777',
    marginTop: 4,
    marginBottom: 20,
  },

  /* BANNER */

  banner: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },

  bannerSuccess: {
    backgroundColor: '#eef6ee',
  },

  bannerError: {
    backgroundColor: '#fdecea',
  },

  bannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },

  /* FIELDS */

  field: {
    marginBottom: 16,
  },

  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#444',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },

  input: {
    height: 46,
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 13,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#222',
  },

  textArea: {
    height: 90,
    paddingTop: 12,
    textAlignVertical: 'top',
  },

  /* CATEGORY CHIPS */

  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e4e4e4',
  },

  categoryChipActive: {
    backgroundColor: '#3f9642',
    borderColor: '#3f9642',
  },

  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#444',
  },

  categoryChipTextActive: {
    color: '#ffffff',
  },

  /* SUBMIT */

  submitButton: {
    height: 50,
    backgroundColor: '#3f9642',
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  submitButtonDisabled: {
    opacity: 0.6,
  },

  submitButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
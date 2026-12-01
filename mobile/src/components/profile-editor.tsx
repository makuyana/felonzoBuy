import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Account } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { Field, PrimaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';
import { uploadPhoto } from '@/lib/upload-photo';

export function ProfileEditor({
  account,
  token,
  bio,
  place,
  onSaved,
  onPreview,
}: {
  account: Account;
  token: string;
  bio?: string | null;
  place?: string | null;
  onSaved: () => Promise<void>;
  onPreview: () => void;
}) {
  const [firstName, setFirstName] = useState(account.first_name || '');
  const [lastName, setLastName] = useState(account.last_name || '');
  const [handle, setHandle] = useState(account.handle || '');
  const [about, setAbout] = useState(bio || account.bio || '');
  const [location, setLocation] = useState(place || account.location || '');
  const [phone, setPhone] = useState(account.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(account.avatar_url || '');
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async (source: 'library' | 'camera') => {
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError(source === 'camera' ? 'Allow the camera to take a photo' : 'Allow photo access to choose a picture');
      return;
    }
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (result.canceled || !result.assets[0]) return;
    setBusy(true);
    setError('');
    try {
      const url = await uploadPhoto(result.assets[0].uri, token);
      setAvatarUrl(url);
      setLocalPhoto(result.assets[0].uri);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload that photo');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const first = firstName.trim();
    const last = lastName.trim();
    const nextHandle = handle.trim().toLowerCase();
    if (!first || !last) {
      setError('First name and last name are required');
      return;
    }
    if (!/^[a-z0-9_]{3,20}$/.test(nextHandle)) {
      setError('Handle needs 3 to 20 letters or numbers');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (phone.trim() && digits.length < 8) {
      setError('Enter a phone number with at least 8 digits');
      return;
    }
    if (about.trim().length > 280) {
      setError('Bio can be 280 characters');
      return;
    }
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const response = await fetch(`${API_URL}/me`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({
          first_name: first,
          last_name: last,
          phone: phone.trim(),
          handle: nextHandle,
          bio: about.trim(),
          location: location.trim(),
          avatar_url: avatarUrl,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not save your profile');
        return;
      }
      await onSaved();
      setSaved('Saved');
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.photoRow}>
        <Avatar name={`${firstName} ${lastName}`} url={localPhoto || avatarUrl} size={84} />
        <View style={styles.photoActions}>
          <Pressable onPress={() => pick('library')} style={styles.choice}>
            <Ionicons name="images-outline" size={18} color={color.ink} />
            <Text style={styles.choiceText}>Gallery</Text>
          </Pressable>
          <Pressable onPress={() => pick('camera')} style={styles.choice}>
            <Ionicons name="camera-outline" size={18} color={color.ink} />
            <Text style={styles.choiceText}>Camera</Text>
          </Pressable>
        </View>
      </View>
      <Field label="First name" value={firstName} onChangeText={setFirstName} />
      <Field label="Last name" value={lastName} onChangeText={setLastName} />
      <Field label="Handle" value={handle} onChangeText={setHandle} autoCapitalize="none" />
      <Field label="Bio" value={about} onChangeText={setAbout} multiline />
      <Field label="Location" value={location} onChangeText={setLocation} />
      <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? <Text style={styles.saved}>{saved}</Text> : null}
      <PrimaryButton label={busy ? 'Saving' : 'Save'} onPress={save} disabled={busy} />
      <Pressable onPress={onPreview} style={styles.preview}>
        <Text style={styles.previewText}>See public profile</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 4, marginTop: 12 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  photoActions: { gap: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 36 },
  choiceText: { fontFamily: font.medium, fontSize: 14, color: color.ink, fontWeight: '500' },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative, marginBottom: 8 },
  saved: { fontFamily: font.medium, fontSize: 14, color: color.positive, marginBottom: 8, fontWeight: '500' },
  preview: { alignSelf: 'flex-start', marginTop: 12, marginBottom: 8 },
  previewText: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
});

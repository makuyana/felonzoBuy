import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Account } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { Field, PrimaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';
import { uploadPhoto } from '@/lib/upload-photo';

type Fields = {
  firstName?: string;
  lastName?: string;
  handle?: string;
  bio?: string;
  location?: string;
  phone?: string;
  photo?: string;
};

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
  const mounted = useRef(true);
  const [firstName, setFirstName] = useState(account?.first_name || '');
  const [lastName, setLastName] = useState(account?.last_name || '');
  const [handle, setHandle] = useState(account?.handle || '');
  const [about, setAbout] = useState(bio || account?.bio || '');
  const [location, setLocation] = useState(place || account?.location || '');
  const [phone, setPhone] = useState(account?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(account?.avatar_url || '');
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [fields, setFields] = useState<Fields>({});
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const setIfMounted = (apply: () => void) => {
    if (mounted.current) apply();
  };

  const pick = async (source: 'library' | 'camera') => {
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setIfMounted(() => setFields((current) => ({
        ...current,
        photo: source === 'camera' ? 'Allow the camera to take a photo' : 'Allow photo access to choose a picture',
      })));
      return;
    }
    const options = { mediaTypes: ['images' as const], allowsEditing: true, aspect: [1, 1] as [number, number], quality: 0.7 };
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (!mounted.current || result.canceled || !result.assets?.[0]?.uri) return;
    setIfMounted(() => {
      setStatus('Uploading photo');
      setFields((current) => ({ ...current, photo: undefined }));
      setError('');
    });
    try {
      const url = await uploadPhoto(result.assets[0].uri, token);
      setIfMounted(() => {
        setAvatarUrl(url);
        setLocalPhoto(result.assets[0].uri);
        setStatus('');
      });
    } catch (err) {
      setIfMounted(() => {
        setStatus('');
        setFields((current) => ({
          ...current,
          photo: err instanceof Error ? err.message : 'Could not upload that photo',
        }));
      });
    }
  };

  const choosePhoto = () => {
    Alert.alert('Change photo', 'Use a square picture.', [
      { text: 'Gallery', onPress: () => { pick('library'); } },
      { text: 'Camera', onPress: () => { pick('camera'); } },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const save = async () => {
    const next: Fields = {};
    const first = firstName.trim();
    const last = lastName.trim();
    const nextHandle = handle.trim().toLowerCase();
    if (!first) next.firstName = 'First name is required';
    if (!last) next.lastName = 'Last name is required';
    if (!/^[a-z0-9_]{3,20}$/.test(nextHandle)) next.handle = 'Handle needs 3 to 20 letters or numbers';
    const digits = phone.replace(/\D/g, '');
    if (phone.trim() && (digits.length < 8 || phone.trim().length > 40)) {
      next.phone = 'Use 8 to 40 characters, with at least 8 digits';
    }
    if (about.trim().length > 280) next.bio = 'Bio can be 280 characters';
    if (location.trim().length > 80) next.location = 'Location can be 80 characters';
    if (Object.keys(next).length) {
      setFields(next);
      setError('');
      return;
    }
    setStatus('Saving');
    setError('');
    setFields({});
    try {
      const body: Record<string, string> = {
        first_name: first,
        last_name: last,
        phone: phone.trim(),
        handle: nextHandle,
        bio: about.trim(),
        location: location.trim(),
      };
      if (avatarUrl.startsWith('/uploads/') || avatarUrl.startsWith('https://')) body.avatar_url = avatarUrl;
      const response = await fetch(`${API_URL}/me`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = typeof data.error === 'string' ? data.error : `Could not save (${response.status})`;
        setIfMounted(() => {
          setStatus('');
          setError(message);
          if (data.field === 'handle') setFields({ handle: message });
          if (data.field === 'bio') setFields({ bio: message });
          if (data.field === 'location') setFields({ location: message });
          if (data.field === 'phone') setFields({ phone: message });
        });
        return;
      }
      await onSaved();
    } catch {
      setIfMounted(() => {
        setStatus('');
        setError(`The server can't be reached at ${API_URL}`);
      });
    }
  };

  return (
    <View style={styles.box}>
      <Pressable onPress={choosePhoto} accessibilityLabel="Change photo" style={styles.avatarButton}>
        <Avatar name={`${firstName} ${lastName}`.trim() || 'You'} url={localPhoto || avatarUrl} size={112} />
        <Text style={styles.change}>Change photo</Text>
      </Pressable>
      {fields.photo ? <Text style={styles.fieldError}>{fields.photo}</Text> : null}
      {status ? <Text style={styles.status}>{status}</Text> : null}
      <Field label="First name" value={firstName} onChangeText={setFirstName} />
      {fields.firstName ? <Text style={styles.fieldError}>{fields.firstName}</Text> : null}
      <Field label="Last name" value={lastName} onChangeText={setLastName} />
      {fields.lastName ? <Text style={styles.fieldError}>{fields.lastName}</Text> : null}
      <Field label="Handle" value={handle} onChangeText={setHandle} autoCapitalize="none" />
      {fields.handle ? <Text style={styles.fieldError}>{fields.handle}</Text> : null}
      <Field label="Bio" value={about} onChangeText={setAbout} multiline />
      {fields.bio ? <Text style={styles.fieldError}>{fields.bio}</Text> : null}
      <Field label="Location" value={location} onChangeText={setLocation} />
      {fields.location ? <Text style={styles.fieldError}>{fields.location}</Text> : null}
      <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      {fields.phone ? <Text style={styles.fieldError}>{fields.phone}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton label={status === 'Saving' ? 'Saving' : 'Save'} onPress={save} disabled={Boolean(status)} />
      <Pressable onPress={onPreview} style={styles.preview}>
        <Text style={styles.previewText}>See public profile</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 4, marginTop: 12 },
  avatarButton: { alignItems: 'center', gap: 8, marginBottom: 12 },
  change: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
  status: { fontFamily: font.regular, fontSize: 14, color: color.secondary, textAlign: 'center', marginBottom: 8 },
  fieldError: { fontFamily: font.regular, fontSize: 13, color: color.negative, marginTop: -8, marginBottom: 8 },
  error: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.negative, marginBottom: 8 },
  preview: { alignSelf: 'flex-start', marginTop: 12, marginBottom: 8 },
  previewText: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
});

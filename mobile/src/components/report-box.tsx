import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';
import { uploadPhoto } from '@/lib/upload-photo';

const REASONS = [
  { id: 'scam', label: 'Scam or fraud' },
  { id: 'fake_item', label: 'Fake item' },
  { id: 'prohibited', label: 'Prohibited item' },
  { id: 'harassment', label: 'Harassment' },
  { id: 'other', label: 'Other' },
];

export function ReportBox({
  token,
  userId,
  listingId,
  onClose,
}: {
  token: string;
  userId?: number | null;
  listingId?: number | null;
  onClose?: () => void;
}) {
  const [reason, setReason] = useState('scam');
  const [details, setDetails] = useState('');
  const [evidence, setEvidence] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const addPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Allow photo access to add a screenshot');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (picked.canceled || !picked.assets[0]) return;
    setBusy(true);
    try {
      setEvidence(await uploadPhoto(picked.assets[0].uri, token));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload the screenshot');
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (details.trim().length < 8) {
      setError('Add a few details');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/reports`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          user_id: userId || undefined,
          listing_id: listingId || undefined,
          reason,
          details: details.trim(),
          evidence_url: evidence || undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not send the report');
        return;
      }
      setDone(true);
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return <Text style={styles.ok}>Report sent. We have it.</Text>;
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Report</Text>
      <View style={styles.chips}>
        {REASONS.map((item) => (
          <Pressable key={item.id} onPress={() => setReason(item.id)} style={[styles.chip, reason === item.id && styles.chipOn]}>
            <Text style={[styles.chipText, reason === item.id && styles.chipTextOn]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={details}
        onChangeText={setDetails}
        placeholder="What happened"
        placeholderTextColor={color.muted}
        style={styles.input}
        multiline
      />
      <Pressable onPress={addPhoto}><Text style={styles.link}>{evidence ? 'Screenshot added' : 'Add a screenshot'}</Text></Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton label={busy ? 'Sending' : 'Send report'} onPress={send} disabled={busy} />
      {onClose ? <Pressable onPress={onClose}><Text style={styles.link}>Close</Text></Pressable> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, marginTop: 8 },
  title: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.raised, justifyContent: 'center' },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  chipTextOn: { color: color.onAccent },
  input: { minHeight: 72, borderRadius: radius.control, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.raised, padding: 12, color: color.ink, fontFamily: font.regular, textAlignVertical: 'top' },
  link: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative },
  ok: { fontFamily: font.medium, fontSize: 15, color: color.positive, marginTop: 12, fontWeight: '500' },
});

import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { LivenessCapture } from '@/components/liveness-capture';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Field, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { isVerified, VerifiedMark } from '@/components/verified';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';
import { uploadPrivate } from '@/lib/upload-photo';

const DOCUMENTS = [
  { id: 'sa_id_book', label: 'SA ID book', back: true },
  { id: 'sa_id_card', label: 'SA ID card', back: true },
  { id: 'passport', label: 'Passport', back: false },
  { id: 'drivers_licence', label: 'Driver’s licence', back: true },
] as const;

const BANKS = ['Absa', 'African Bank', 'Capitec', 'Discovery Bank', 'FNB', 'Investec', 'Nedbank', 'Standard Bank', 'TymeBank'];

function level(ok: boolean, pending: boolean) {
  if (ok) return 'verified';
  if (pending) return 'in review';
  return 'not started';
}

export default function VerificationScreen() {
  const router = useRouter();
  const { user, token, ready, refresh } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '');
  const [code, setCode] = useState('');
  const [hint, setHint] = useState('');
  const [documentType, setDocumentType] = useState<(typeof DOCUMENTS)[number]['id']>('sa_id_card');
  const [front, setFront] = useState<string | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const [frames, setFrames] = useState<{ uri: string; prompt: string }[]>([]);
  const [live, setLive] = useState(false);
  const [consent, setConsent] = useState(false);
  const [holder, setHolder] = useState('');
  const [bank, setBank] = useState(BANKS[0]);
  const [accountType, setAccountType] = useState<'cheque' | 'savings'>('cheque');
  const [accountNumber, setAccountNumber] = useState('');
  const [letter, setLetter] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <Screen />;
  if (!user || !token) return <SignInGate title="Sign in to verify" body="Checks stay on your account." />;

  const spec = DOCUMENTS.find((item) => item.id === documentType)!;
  const idVerified = user.id_review_status === 'approved' && user.face_match_status === 'passed';

  const pick = async (setter: (uri: string) => void) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Allow photo access to choose a document');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled && result.assets[0]) setter(result.assets[0].uri);
  };

  const start = async () => {
    setError('');
    const response = await fetch(`${API_URL}/verification/phone/start`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ phone }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(typeof data.error === 'string' ? data.error : 'Could not send a code');
      return;
    }
    setHint(data.test_code ? `Test code ${data.test_code}` : 'Code sent');
  };

  const confirm = async () => {
    const response = await fetch(`${API_URL}/verification/phone/confirm`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ code }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(typeof data.error === 'string' ? data.error : 'That code did not match');
      return;
    }
    await refresh();
    setNotice('Phone verified');
  };

  const submitIdentity = async () => {
    if (!front || (spec.back && !back) || frames.length < 3 || !consent) {
      setError('Add the document, finish the live selfie, and consent to POPIA processing');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const frontPath = await uploadPrivate(front, token, 'id_front');
      const backPath = spec.back && back ? await uploadPrivate(back, token, 'id_back') : undefined;
      const storedFrames = [];
      for (const frame of frames) {
        storedFrames.push({ path: await uploadPrivate(frame.uri, token, 'liveness'), prompt: frame.prompt });
      }
      const response = await fetch(`${API_URL}/verification/identity`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          document_type: documentType,
          front: frontPath,
          back: backPath,
          frames: storedFrames,
          popia_consent: true,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not submit the identity check');
        return;
      }
      await refresh();
      setNotice('Submitted. Identity stays pending review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit the identity check');
    } finally {
      setBusy(false);
    }
  };

  const submitBank = async () => {
    if (!letter || !consent) {
      setError('Upload a bank letter and consent to POPIA processing');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const letterPath = await uploadPrivate(letter, token, 'bank_letter');
      const response = await fetch(`${API_URL}/verification/bank`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          holder,
          bank,
          account_type: accountType,
          account_number: accountNumber,
          letter: letterPath,
          popia_consent: true,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not submit the bank check');
        return;
      }
      setAccountNumber('');
      await refresh();
      setNotice('Bank details submitted. Pending review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit the bank check');
    } finally {
      setBusy(false);
    }
  };

  if (live) {
    return (
      <LivenessCapture
        onCancel={() => setLive(false)}
        onDone={(captured) => {
          setFrames(captured);
          setLive(false);
        }}
      />
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Verification</Text>
        <Text style={styles.levels}>
          Phone {level(Boolean(user.phone_verified_at), false)}
          {' · '}ID {level(idVerified, user.id_review_status === 'pending' || user.face_match_status === 'pending')}
          {' · '}Bank {level(user.bank_review_status === 'approved', user.bank_review_status === 'pending')}
        </Text>
        {isVerified(user) ? (
          <View style={styles.okRow}><VerifiedMark /><Text style={styles.ok}>ID verified</Text></View>
        ) : (
          <Text style={styles.meta}>The badge appears when the document and live selfie both pass review.</Text>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.ok}>{notice}</Text> : null}

        <Text style={styles.section}>Phone</Text>
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <SecondaryButton label="Send test code" onPress={start} />
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" />
        <PrimaryButton label="Confirm phone" onPress={confirm} />

        <Text style={styles.section}>Identity document</Text>
        <View style={styles.chips}>
          {DOCUMENTS.map((item) => (
            <Pressable key={item.id} onPress={() => setDocumentType(item.id)} style={[styles.chip, documentType === item.id && styles.chipOn]}>
              <Text style={[styles.chipText, documentType === item.id && styles.chipTextOn]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => pick(setFront)}><Text style={styles.link}>{front ? 'Front photo added' : spec.id === 'passport' ? 'Add the photo page' : 'Add the front'}</Text></Pressable>
        {spec.back ? (
          <Pressable onPress={() => pick(setBack)}><Text style={styles.link}>{back ? 'Back photo added' : 'Add the back'}</Text></Pressable>
        ) : null}
        <Pressable onPress={() => setLive(true)}><Text style={styles.link}>{frames.length ? `${frames.length} live frames captured` : 'Start the live selfie'}</Text></Pressable>
        <Text style={styles.meta}>
          The selfie is required. Three frames: look straight, turn your head, then blink. Documents and selfies are stored privately, kept while the account is open and while a dispute or the law requires, then deleted.
        </Text>
        <Pressable onPress={() => setConsent((value) => !value)} style={styles.accept}>
          <View style={[styles.tick, consent && styles.tickOn]} />
          <Text style={styles.acceptText}>
            I consent to FelonzoBuy processing these images to verify my identity, under POPIA.
          </Text>
        </Pressable>
        <PrimaryButton label={busy ? 'Sending' : 'Submit identity check'} onPress={submitIdentity} disabled={busy} />

        <Text style={styles.section}>Bank account</Text>
        <Text style={styles.meta}>Pending review. This is not a card. FelonzoBuy does not take card numbers.</Text>
        <Field label="Account holder" value={holder} onChangeText={setHolder} />
        <View style={styles.chips}>
          {BANKS.map((name) => (
            <Pressable key={name} onPress={() => setBank(name)} style={[styles.chip, bank === name && styles.chipOn]}>
              <Text style={[styles.chipText, bank === name && styles.chipTextOn]}>{name}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.chips}>
          {(['cheque', 'savings'] as const).map((type) => (
            <Pressable key={type} onPress={() => setAccountType(type)} style={[styles.chip, accountType === type && styles.chipOn]}>
              <Text style={[styles.chipText, accountType === type && styles.chipTextOn]}>{type}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>Account number</Text>
        <TextInput
          value={accountNumber}
          onChangeText={setAccountNumber}
          keyboardType="number-pad"
          secureTextEntry
          placeholder="Hidden as you type"
          placeholderTextColor={color.muted}
          style={styles.input}
        />
        {user.bank_account_last4 ? <Text style={styles.meta}>On file ·••• {user.bank_account_last4}</Text> : null}
        <Pressable onPress={() => pick(setLetter)}><Text style={styles.link}>{letter ? 'Bank letter added' : 'Add a confirmation letter or statement header'}</Text></Pressable>
        <PrimaryButton label={busy ? 'Sending' : 'Submit bank check'} onPress={submitBank} disabled={busy} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 48, gap: 10 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  levels: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.ink },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.secondary },
  section: { fontFamily: font.medium, fontSize: 18, color: color.ink, fontWeight: '500', marginTop: 16 },
  label: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  hint: { fontFamily: font.mono, fontSize: 14, color: color.accent },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative },
  ok: { fontFamily: font.medium, fontSize: 14, color: color.positive, fontWeight: '500' },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.raised, justifyContent: 'center' },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  chipTextOn: { color: color.onAccent },
  link: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
  accept: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tick: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: color.hairline, marginTop: 2 },
  tickOn: { backgroundColor: color.accent, borderColor: color.accent },
  acceptText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.ink },
  input: { height: 44, borderRadius: radius.control, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.raised, paddingHorizontal: 12, color: color.ink, fontFamily: font.regular },
});

import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { Skeleton } from '@/components/skeleton';
import { BackLink, Price, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';
import { TERMS_VERSION } from '@/constants/legal';
import { uploadPhoto } from '@/lib/upload-photo';

const DISPUTE_REASONS = [
  { id: 'not_received', label: 'Not received' },
  { id: 'not_as_described', label: 'Not as described' },
  { id: 'damaged', label: 'Damaged' },
  { id: 'other', label: 'Other' },
];

const STEPS = ['pending_payment', 'paid_held', 'shipped', 'delivered', 'released'] as const;
const LABELS: Record<string, string> = {
  pending_payment: 'Pending payment',
  paid_held: 'Paid, held by FelonzoBuy',
  shipped: 'Shipped',
  delivered: 'Delivered',
  released: 'Released to the seller',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
};
const CARRIERS = ['Courier', 'Pargo', 'Paxi', 'PUDO', 'Other'];

type Order = {
  id: number;
  status: string;
  price: number | string;
  buyer_id: number;
  seller_id: number;
  tracking_carrier?: string | null;
  tracking_code?: string | null;
  dispute_reason?: string | null;
  disputed_at?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  released_at?: string | null;
  paid_at?: string | null;
  mode?: string;
  listing?: { id: number; title: string } | null;
  dispute?: { reason: string; description: string; created_at: string; evidence_url?: string | null } | null;
};

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [carrier, setCarrier] = useState('Courier');
  const [tracking, setTracking] = useState('');
  const [disputeReason, setDisputeReason] = useState('not_received');
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState('');
  const [actionError, setActionError] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/orders/${id}`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load this order');
        return;
      }
      setOrder(data);
      setError('');
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [id, token]);

  useEffect(() => { load(); }, [load]);

  const post = async (path: string, body?: object) => {
    if (!token) return false;
    setBusy(true);
    setActionError('');
    try {
      const response = await fetch(`${API_URL}/orders/${id}/${path}`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(body || {}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(typeof data.error === 'string' ? data.error : 'Could not update the order');
        return false;
      }
      setOrder(data);
      return true;
    } catch {
      setActionError(`The server can't be reached at ${API_URL}`);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submitDispute = async () => {
    if (!description.trim() || description.trim().length < 8) {
      setActionError('Describe what happened');
      return;
    }
    await post('dispute', {
      reason: disputeReason,
      description: description.trim(),
      evidence_url: evidence || undefined,
    });
  };

  const addEvidence = async () => {
    if (!token) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setActionError('Allow photo access to add evidence');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (picked.canceled || !picked.assets[0]) return;
    setBusy(true);
    try {
      const url = await uploadPhoto(picked.assets[0].uri, token);
      setEvidence(url);
      setActionError('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not upload the photo');
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to see this order" body="Checkout stays with your account." />;

  const buyer = order && Number(order.buyer_id) === Number(user.id);
  const step = order ? STEPS.indexOf(order.status as (typeof STEPS)[number]) : -1;

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} />
        <Text style={styles.title}>Order</Text>
        <View style={styles.demoRow}>
          <Text style={styles.demo}>Demo</Text>
          <Text style={styles.test}>No card is taken. The payment stays held until delivery.</Text>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!order && error ? (
          <Pressable onPress={load} hitSlop={8}><Text style={styles.link}>Try again</Text></Pressable>
        ) : null}
        {!order && !error ? <Skeleton style={{ width: '100%', height: 120, borderRadius: 12 }} /> : null}
        {order ? (
          <>
            <Pressable onPress={() => order.listing && router.push(`/listing/${order.listing.id}`)}>
              <Text style={styles.listing}>{order.listing?.title || 'Listing'}</Text>
            </Pressable>
            <Price value={order.price} size={28} />
            <Text style={styles.status}>{LABELS[order.status] || order.status}</Text>
            <View style={styles.track}>
              {STEPS.map((name, index) => (
                <View key={name} style={styles.step}>
                  <View style={[styles.pip, index <= step && styles.pipOn]} />
                  <Text style={styles.stepLabel}>{LABELS[name]}</Text>
                </View>
              ))}
            </View>
            {order.tracking_carrier ? (
              <Text style={styles.meta}>{order.tracking_carrier}{order.tracking_code ? ` · ${order.tracking_code}` : ''}</Text>
            ) : null}
            {order.status === 'disputed' ? (
              <Text style={styles.meta}>
                Disputed {order.disputed_at || order.dispute?.created_at
                  ? new Date(order.disputed_at || order.dispute?.created_at || '').toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                  : ''}
                . Payment stays held.
              </Text>
            ) : null}
            {order.dispute?.description ? <Text style={styles.meta}>{order.dispute.description}</Text> : null}
            {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
            {buyer && order.status === 'pending_payment' ? (
              <>
                <Pressable onPress={() => setAccepted((value) => !value)} style={styles.accept}>
                  <View style={[styles.tick, accepted && styles.tickOn]} />
                  <Text style={styles.acceptText}>I agree to the Terms and Conditions and Safety Policy</Text>
                </Pressable>
                <View style={styles.links}>
                  <Pressable onPress={() => router.push('/settings/terms')}><Text style={styles.link}>Terms</Text></Pressable>
                  <Pressable onPress={() => router.push('/settings/safety-policy')}><Text style={styles.link}>Safety policy</Text></Pressable>
                </View>
                <PrimaryButton
                  label={busy ? 'Paying' : 'Pay now'}
                  onPress={() => post('pay', { method: 'test', accept_terms: true, terms_version: TERMS_VERSION })}
                  disabled={busy || !accepted}
                />
                <SecondaryButton label="Cancel" onPress={() => post('cancel')} />
              </>
            ) : null}
            {!buyer && order.status === 'paid_held' ? (
              <View style={styles.box}>
                <Text style={styles.label}>Ship. Only the seller can do this.</Text>
                <View style={styles.chips}>
                  {CARRIERS.map((name) => (
                    <Pressable key={name} onPress={() => setCarrier(name)} style={[styles.chip, carrier === name && styles.chipOn]}>
                      <Text style={[styles.chipText, carrier === name && styles.chipTextOn]}>{name}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput value={tracking} onChangeText={setTracking} placeholder="Tracking code" placeholderTextColor={color.muted} style={styles.input} />
                <PrimaryButton
                  label="Mark shipped"
                  onPress={() => {
                    if (!tracking.trim()) {
                      setActionError('Add a tracking code');
                      return;
                    }
                    post('ship', { carrier, tracking_code: tracking.trim() });
                  }}
                  disabled={busy}
                />
              </View>
            ) : null}
            {!buyer && order.status === 'shipped' ? (
              <PrimaryButton label="Mark delivered" onPress={() => post('deliver')} disabled={busy} />
            ) : null}
            {buyer && order.status === 'delivered' ? (
              <PrimaryButton label="I have it. Release payment" onPress={() => post('confirm')} disabled={busy} />
            ) : null}
            {['paid_held', 'shipped', 'delivered'].includes(order.status) ? (
              <View style={styles.box}>
                <Text style={styles.label}>Open a dispute. Payment stays held.</Text>
                <View style={styles.chips}>
                  {DISPUTE_REASONS.map((item) => (
                    <Pressable key={item.id} onPress={() => setDisputeReason(item.id)} style={[styles.chip, disputeReason === item.id && styles.chipOn]}>
                      <Text style={[styles.chipText, disputeReason === item.id && styles.chipTextOn]}>{item.label}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="What happened"
                  placeholderTextColor={color.muted}
                  style={[styles.input, { height: 88 }]}
                  multiline
                />
                <Pressable onPress={addEvidence}><Text style={styles.link}>{evidence ? 'Photo added' : 'Add a photo'}</Text></Pressable>
                <PrimaryButton label={busy ? 'Sending' : 'Submit dispute'} onPress={submitDispute} disabled={busy} />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  demoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  demo: {
    fontFamily: font.medium,
    fontSize: 11,
    lineHeight: 16,
    color: color.accent,
    fontWeight: '500',
    borderWidth: 1,
    borderColor: color.accent,
    borderRadius: 4,
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  test: { flex: 1, fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.secondary },
  error: { color: color.negative, fontFamily: font.regular, fontSize: 14 },
  link: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
  accept: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tick: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: color.hairline, marginTop: 2 },
  tickOn: { backgroundColor: color.accent, borderColor: color.accent },
  acceptText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.ink },
  links: { flexDirection: 'row', gap: 16 },
  listing: { fontFamily: font.medium, fontSize: 18, color: color.ink, fontWeight: '500' },
  status: { fontFamily: font.medium, fontSize: 15, color: color.accent, fontWeight: '500' },
  track: { gap: 8, marginTop: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pip: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.hairline },
  pipOn: { backgroundColor: color.accent },
  stepLabel: { fontFamily: font.regular, fontSize: 14, color: color.secondary },
  meta: { fontFamily: font.regular, fontSize: 14, color: color.ink },
  box: { gap: 8, marginTop: 8 },
  label: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center', backgroundColor: color.raised },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  chipTextOn: { color: color.onAccent },
  input: { height: 44, borderRadius: radius.control, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.raised, paddingHorizontal: 12, color: color.ink, fontFamily: font.regular },
});

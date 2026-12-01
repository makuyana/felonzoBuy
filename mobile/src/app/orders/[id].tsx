import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Price, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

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
  mode?: string;
  listing?: { id: number; title: string } | null;
};

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [carrier, setCarrier] = useState('Courier');
  const [tracking, setTracking] = useState('');
  const [reason, setReason] = useState('');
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
    if (!token) return;
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/orders/${id}/${path}`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(body || {}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Order', typeof data.error === 'string' ? data.error : 'Could not update the order');
        return;
      }
      setOrder(data);
      setReason('');
    } catch {
      Alert.alert('Order', `The server can't be reached at ${API_URL}`);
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
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} />
        <Text style={styles.title}>Order</Text>
        <Text style={styles.test}>Test mode. No card is stored. PayFast, Ozow and Yoco plug in later.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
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
            {order.dispute_reason ? <Text style={styles.meta}>{order.dispute_reason}</Text> : null}
            {buyer && order.status === 'pending_payment' ? (
              <>
                <PrimaryButton label={busy ? 'Paying' : 'Pay with test checkout'} onPress={() => post('pay', { method: 'test' })} disabled={busy} />
                <SecondaryButton label="Cancel" onPress={() => post('cancel')} />
              </>
            ) : null}
            {!buyer && order.status === 'paid_held' ? (
              <View style={styles.box}>
                <Text style={styles.label}>Ship</Text>
                <View style={styles.chips}>
                  {CARRIERS.map((name) => (
                    <Pressable key={name} onPress={() => setCarrier(name)} style={[styles.chip, carrier === name && styles.chipOn]}>
                      <Text style={[styles.chipText, carrier === name && styles.chipTextOn]}>{name}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput value={tracking} onChangeText={setTracking} placeholder="Tracking code" placeholderTextColor={color.muted} style={styles.input} />
                <PrimaryButton label="Mark shipped" onPress={() => post('ship', { carrier, tracking_code: tracking })} disabled={busy} />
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
                <Text style={styles.label}>Dispute</Text>
                <TextInput value={reason} onChangeText={setReason} placeholder="What went wrong" placeholderTextColor={color.muted} style={styles.input} />
                <SecondaryButton label="Open a dispute" onPress={() => post('dispute', { reason })} />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  test: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.secondary },
  error: { color: color.negative, fontFamily: font.regular },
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

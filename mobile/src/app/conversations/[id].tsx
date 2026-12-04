import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { SignInGate } from '@/components/sign-in-gate';
import { ReportBox } from '@/components/report-box';
import { BackLink, Screen } from '@/components/ui';
import { isVerified, VerifiedMark } from '@/components/verified';
import { API_URL, authHeaders, mediaUrl } from '@/constants/api';
import { color, font, formatRand, radius } from '@/constants/brand';

type Offer = {
  id: number;
  amount: number | string;
  counter_amount?: number | string | null;
  status: string;
  buyer_id: number;
  seller_id: number;
  buyer_name?: string | null;
  order_id?: number | null;
};

type Message = {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
  kind?: string;
  listing_id?: number | null;
  offer?: Offer | null;
  listing?: { id: number; title: string; price: number | string; price_unit?: string | null; image?: string | null } | null;
};

type Person = { id: number; first_name: string; last_name: string; avatar_url?: string | null; verified?: boolean };

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
}

function looksOffPlatform(text: string) {
  const compact = text.toLowerCase().replace(/[\s-]/g, '');
  if (/\b(eft|cashsend|cash|e-?wallet|ewallet|capitec|fnb|absa|nedbank|standardbank|accountnumber|bankdetails)\b/.test(text.toLowerCase())) {
    return true;
  }
  return /(?:\+?27|0)\d{9,10}/.test(compact);
}

function priceLabel(price: number | string, unit?: string | null) {
  if (unit === 'from') return `From ${formatRand(price)}`;
  if (unit === 'hour') return `${formatRand(price)} / hour`;
  return formatRand(price);
}

export default function ConversationScreen() {
  const params = useLocalSearchParams<{ id: string; name?: string; listing?: string; user?: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const draft = params.id === 'new';
  const [messages, setMessages] = useState<Message[]>([]);
  const [other, setOther] = useState<Person | null>(null);
  const [listing, setListing] = useState<Message['listing']>(null);
  const [conversationId, setConversationId] = useState<string | null>(draft ? null : params.id);
  const [draftText, setDraftText] = useState('');
  const [counter, setCounter] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [reporting, setReporting] = useState(false);
  const scroller = useRef<ScrollView>(null);
  const sentListing = useRef(false);
  const seenCount = useRef(-1);

  const load = useCallback(async () => {
    if (!token || !conversationId) return;
    try {
      const response = await fetch(`${API_URL}/conversations/${conversationId}/messages`, {
        headers: authHeaders(token),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load this conversation');
        return;
      }
      setError('');
      if (data.conversation_id && String(data.conversation_id) !== String(conversationId)) {
        setConversationId(String(data.conversation_id));
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setOther(data.other_user || null);
      setListing(data.listing || null);
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [conversationId, token]);

  useEffect(() => {
    if (!params.id || params.id === 'new') return;
    setConversationId(String(params.id));
  }, [params.id]);

  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setInterval>;
    let alive = true;
    load();
    timer = setInterval(() => {
      if (alive) load();
    }, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [load]));

  useEffect(() => {
    if (seenCount.current >= 0 && messages.length !== seenCount.current) {
      scroller.current?.scrollToEnd({ animated: true });
    }
    seenCount.current = messages.length;
  }, [messages.length]);

  const send = async () => {
    const content = draftText.trim();
    if (!content || !token) return;
    setSending(true);
    const includeListing = Boolean(params.listing) && !sentListing.current;
    try {
      const response = await fetch(`${API_URL}/messages`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          conversation_id: conversationId ? Number(conversationId) : undefined,
          other_user_id: conversationId ? undefined : Number(params.user),
          listing_id: includeListing ? Number(params.listing) : undefined,
          content,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not send that message');
        return;
      }
      sentListing.current = sentListing.current || includeListing;
      setDraftText('');
      const nextId = data.conversation_id ? String(data.conversation_id) : conversationId;
      if (nextId && nextId !== conversationId) {
        setConversationId(nextId);
        router.replace(`/conversations/${nextId}`);
      }
      setMessages((current) => [...current, data]);
      load();
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    } finally {
      setSending(false);
    }
  };

  const act = async (offerId: number, action: 'accept' | 'decline' | 'counter') => {
    if (!token) return;
    const response = await fetch(`${API_URL}/offers/${offerId}/${action}`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(action === 'counter' ? { amount: Number(counter) } : {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Offer', typeof data.error === 'string' ? data.error : 'Could not update the offer');
      return;
    }
    setCounter('');
    if (action === 'accept' && data.order?.id) router.push(`/orders/${data.order.id}`);
    else load();
  };

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to read messages" body="This conversation belongs to an account." />;

  const otherName = other ? `${other.first_name} ${other.last_name}` : params.name || 'Messages';
  let lastDay = '';
  let lastListing = Number(listing?.id) || 0;

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <View style={styles.header}>
          <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/inbox'))} />
          <Pressable style={styles.person} onPress={() => (other || params.user) && router.push(`/users/${other?.id || params.user}`)}>
            <Avatar name={otherName} url={other?.avatar_url} size={40} />
            <View style={styles.nameRow}>
              <Text style={styles.name}>{otherName}</Text>
              {isVerified(other) ? <VerifiedMark size={14} /> : null}
            </View>
          </Pressable>
          {token && (other || params.user) ? (
            <Pressable onPress={() => setReporting((value) => !value)}>
              <Text style={styles.report}>Report</Text>
            </Pressable>
          ) : null}
          {reporting && token ? (
            <ReportBox
              token={token}
              userId={Number(other?.id || params.user)}
              listingId={listing?.id}
              onClose={() => setReporting(false)}
            />
          ) : null}
          {listing ? (
            <Pressable style={styles.context} onPress={() => router.push(`/listing/${listing.id}`)}>
              {listing.image ? (
                <Image source={{ uri: mediaUrl(listing.image) }} style={styles.contextPhoto} contentFit="cover" cachePolicy="memory-disk" />
              ) : (
                <View style={styles.contextPhoto} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.contextTitle} numberOfLines={2}>{listing.title || 'Listing'}</Text>
                <Text style={styles.contextPrice}>{priceLabel(listing.price, listing.price_unit)}</Text>
              </View>
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          ref={scroller}
          contentContainerStyle={styles.thread}
          onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
        >
          {error ? (
            <View>
              <Text style={styles.error}>{error}</Text>
              {messages.length === 0 ? (
                <Pressable onPress={() => load()} hitSlop={8}>
                  <Text style={styles.report}>Try again</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {messages.length === 0 && !error ? <Text style={styles.empty}>No messages yet</Text> : null}
          {messages.map((message) => {
            const day = dayLabel(message.created_at);
            const showDay = day !== lastDay;
            lastDay = day;
            const incomingListing = Number(message.listing?.id);
            const showListing = Boolean(message.listing && incomingListing !== lastListing);
            if (message.listing) lastListing = incomingListing;
            const mine = Number(message.sender_id) === Number(user.id);
            return (
              <View key={message.id}>
                {showDay ? <Text style={styles.day}>{day}</Text> : null}
                {showListing && message.listing ? (
                  <Pressable style={styles.context} onPress={() => router.push(`/listing/${message.listing?.id}`)}>
                    {message.listing.image ? (
                      <Image source={{ uri: mediaUrl(message.listing.image) }} style={styles.contextPhoto} contentFit="cover" cachePolicy="memory-disk" />
                    ) : <View style={styles.contextPhoto} />}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.contextTitle} numberOfLines={2}>{message.listing.title || 'Listing'}</Text>
                      <Text style={styles.contextPrice}>{priceLabel(message.listing.price, message.listing.price_unit)}</Text>
                    </View>
                  </Pressable>
                ) : null}
                {message.kind === 'system' ? (
                  <Text style={styles.system}>{message.content}</Text>
                ) : message.kind === 'offer' && message.offer ? (
                  <OfferCard
                    offer={message.offer}
                    mine={mine}
                    userId={Number(user.id)}
                    counter={counter}
                    onCounter={setCounter}
                    onAct={act}
                    onCheckout={(orderId) => router.push(`/orders/${orderId}`)}
                  />
                ) : (
                  <>
                    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                      <Text style={[styles.bubbleText, mine && styles.mineText]}>{message.content}</Text>
                    </View>
                    {looksOffPlatform(message.content) ? (
                      <Text style={styles.warn}>Pay through FelonzoBuy. Deals and payments outside the app are not covered.</Text>
                    ) : null}
                  </>
                )}
                <Text style={[styles.time, mine ? styles.timeMine : styles.timeTheirs]}>{timeLabel(message.created_at)}</Text>
              </View>
            );
          })}
        </ScrollView>
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={draftText}
            onChangeText={setDraftText}
            placeholder="Message"
            placeholderTextColor={color.muted}
          />
          <Pressable style={styles.send} onPress={send} disabled={sending || !draftText.trim()}>
            <Text style={styles.sendText}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function OfferCard({
  offer,
  mine,
  userId,
  counter,
  onCounter,
  onAct,
  onCheckout,
}: {
  offer: Offer;
  mine: boolean;
  userId: number;
  counter: string;
  onCounter: (value: string) => void;
  onAct: (id: number, action: 'accept' | 'decline' | 'counter') => void;
  onCheckout: (orderId: number) => void;
}) {
  const seller = Number(offer.seller_id) === userId;
  const buyer = Number(offer.buyer_id) === userId;
  const amount = offer.status === 'countered' && offer.counter_amount ? offer.counter_amount : offer.amount;
  return (
    <View style={[styles.offer, mine ? styles.offerMine : null]}>
      <Text style={styles.offerKicker}>{mine ? 'You offered' : `${offer.buyer_name || 'Buyer'} offered`}</Text>
      <Text style={styles.offerAmount}>{formatRand(amount)}</Text>
      <Text style={styles.offerStatus}>{offer.status}</Text>
      {offer.status === 'pending' && seller ? (
        <View style={styles.offerActions}>
          <Pressable style={styles.offerYes} onPress={() => onAct(offer.id, 'accept')}><Text style={styles.offerYesText}>Accept</Text></Pressable>
          <Pressable style={styles.offerNo} onPress={() => onAct(offer.id, 'decline')}><Text style={styles.offerNoText}>Decline</Text></Pressable>
          <TextInput value={counter} onChangeText={onCounter} placeholder="Counter" placeholderTextColor={color.muted} keyboardType="numeric" style={styles.counter} />
          <Pressable onPress={() => onAct(offer.id, 'counter')}><Text style={styles.offerNoText}>Send</Text></Pressable>
        </View>
      ) : null}
      {offer.status === 'countered' && buyer ? (
        <View style={styles.offerActions}>
          <Pressable style={styles.offerYes} onPress={() => onAct(offer.id, 'accept')}><Text style={styles.offerYesText}>Accept</Text></Pressable>
          <Pressable style={styles.offerNo} onPress={() => onAct(offer.id, 'decline')}><Text style={styles.offerNoText}>Decline</Text></Pressable>
        </View>
      ) : null}
      {offer.order_id ? (
        <Pressable style={styles.offerYes} onPress={() => onCheckout(Number(offer.order_id))}>
          <Text style={styles.offerYesText}>View order</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.hairline, gap: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500' },
  report: { fontFamily: font.medium, fontSize: 13, color: color.accent, fontWeight: '500' },
  warn: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: color.accent, marginTop: 4, marginBottom: 4, maxWidth: '80%' },
  context: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 8, borderRadius: radius.card, backgroundColor: color.raised },
  contextPhoto: { width: 48, height: 48, borderRadius: 8, backgroundColor: color.card },
  contextTitle: { fontFamily: font.medium, fontSize: 14, lineHeight: 18, color: color.ink, fontWeight: '500' },
  contextPrice: { fontFamily: font.display, fontSize: 16, color: color.ink, marginTop: 2 },
  thread: { padding: 16, gap: 4, flexGrow: 1 },
  empty: { fontFamily: font.regular, fontSize: 14, color: color.secondary },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative },
  day: { alignSelf: 'center', marginTop: 12, marginBottom: 8, fontFamily: font.regular, fontSize: 12, color: color.muted },
  system: { alignSelf: 'center', fontFamily: font.regular, fontSize: 13, color: color.secondary, marginVertical: 8 },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  mine: { alignSelf: 'flex-end', backgroundColor: color.accent },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.raised },
  bubbleText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.ink },
  mineText: { color: color.onAccent },
  time: { fontFamily: font.mono, fontSize: 12, color: color.muted, marginBottom: 4 },
  timeMine: { alignSelf: 'flex-end' },
  timeTheirs: { alignSelf: 'flex-start' },
  offer: { alignSelf: 'flex-start', width: '82%', padding: 12, borderRadius: 12, backgroundColor: color.card, borderWidth: 1, borderColor: color.hairline, gap: 4 },
  offerMine: { alignSelf: 'flex-end' },
  offerKicker: { fontFamily: font.medium, fontSize: 12, color: color.accent, fontWeight: '500' },
  offerAmount: { fontFamily: font.display, fontSize: 24, color: color.ink },
  offerStatus: { fontFamily: font.regular, fontSize: 13, color: color.secondary },
  offerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 },
  offerYes: { backgroundColor: color.accent, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  offerYesText: { fontFamily: font.medium, fontSize: 13, color: color.onAccent, fontWeight: '500' },
  offerNo: { paddingHorizontal: 8, paddingVertical: 8 },
  offerNoText: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  counter: { height: 36, minWidth: 80, borderRadius: 8, borderWidth: 1, borderColor: color.hairline, paddingHorizontal: 8, color: color.ink, fontFamily: font.regular },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: color.hairline, backgroundColor: color.bg },
  input: { flex: 1, height: 44, borderRadius: 8, backgroundColor: color.raised, borderWidth: 1, borderColor: color.hairline, paddingHorizontal: 12, fontFamily: font.regular, fontSize: 15, color: color.ink },
  send: { height: 44, paddingHorizontal: 16, borderRadius: 8, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  sendText: { fontFamily: font.medium, fontSize: 15, color: color.onAccent, fontWeight: '500' },
});

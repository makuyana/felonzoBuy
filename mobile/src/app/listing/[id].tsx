import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { ReportBox } from '@/components/report-box';
import { Skeleton } from '@/components/skeleton';
import { BackLink, Price, PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { isVerified, VerifiedMark } from '@/components/verified';
import { API_URL, authHeaders, mediaUrl } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';
import { deviceId } from '@/lib/device';

type ListingImage = { id?: number; url: string };
type Listing = {
  id: number;
  title: string;
  description?: string | null;
  price: number | string;
  category: string;
  location: string;
  condition?: string | null;
  listing_kind?: string;
  price_unit?: string | null;
  seller_id: number;
  seller_first_name?: string;
  seller_last_name?: string;
  seller_avatar_url?: string | null;
  seller_verified?: boolean;
  seller_rating?: number | string;
  status?: string;
  saved?: boolean;
  cover?: string | null;
  images?: ListingImage[];
  view_count?: number;
  save_count?: number;
};

export default function ListingDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token } = useAuth();
  const { width, height } = useWindowDimensions();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const [offer, setOffer] = useState('');
  const [offering, setOffering] = useState(false);
  const [reporting, setReporting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const response = await fetch(`${API_URL}/listings/${id}`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.message === 'string' ? data.message : 'Listing not found');
        return;
      }
      setListing(data);
      setSaved(Boolean(data.saved));
      const device = await deviceId();
      fetch(`${API_URL}/listings/${id}/view`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ device_id: device }),
      }).catch(() => {});
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const photos = (listing?.images || []).map((image) => mediaUrl(image.url)).filter(Boolean);
  const mine = user && listing ? Number(user.id) === Number(listing.seller_id) : false;

  const toggleSaved = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    setBusy(true);
    try {
      const response = saved
        ? await fetch(`${API_URL}/saved/${id}`, { method: 'DELETE', headers: authHeaders(token) })
        : await fetch(`${API_URL}/saved`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ listing_id: Number(id) }),
          });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        Alert.alert('Saved', typeof data.error === 'string' ? data.error : 'Could not update saved items');
        return;
      }
      setSaved(!saved);
    } catch {
      Alert.alert('Saved', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const messageSeller = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/conversations`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ listing_id: Number(id) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Message', typeof data.error === 'string' ? data.error : 'Could not open a conversation');
        return;
      }
      const name = `${listing?.seller_first_name || ''} ${listing?.seller_last_name || ''}`.trim();
      if (data.draft || !data.id) {
        router.push(`/conversations/new?user=${listing?.seller_id}&listing=${id}&name=${encodeURIComponent(name)}`);
        return;
      }
      router.push(`/conversations/${data.id}?listing=${id}&name=${encodeURIComponent(name)}`);
    } catch {
      Alert.alert('Message', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const sendOffer = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    const amount = Number(offer.replace(/[^\d.]/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Offer', 'Enter an amount in rand');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/offers`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ listing_id: Number(id), amount }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Offer', typeof data.error === 'string' ? data.error : 'Could not send the offer');
        return;
      }
      setOffering(false);
      setOffer('');
      router.push(`/conversations/${data.conversation_id}`);
    } catch {
      Alert.alert('Offer', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  const buyNow = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ listing_id: Number(id) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        Alert.alert('Buy', typeof data.error === 'string' ? data.error : 'Could not start checkout');
        return;
      }
      router.push(`/orders/${data.id}`);
    } catch {
      Alert.alert('Buy', `The server can't be reached at ${API_URL}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.backPad}>
          <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!listing && error ? (
          <Pressable onPress={load} hitSlop={8} style={styles.retry}><Text style={styles.report}>Try again</Text></Pressable>
        ) : null}
        {loading && !listing ? <Skeleton style={{ marginHorizontal: 24, height: 280, borderRadius: 12 }} /> : null}
        {listing ? (
          <>
            <View>
              {photos.length ? (
                <FlatList
                  data={photos}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(uri, photoIndex) => `${uri}-${photoIndex}`}
                  onMomentumScrollEnd={(event) => {
                    const next = Math.round(event.nativeEvent.contentOffset.x / width);
                    setIndex(next);
                  }}
                  renderItem={({ item }) => (
                    <Pressable onPress={() => setFull(true)}>
                      <Image source={{ uri: item }} style={{ width, height: 320 }} contentFit="cover" />
                    </Pressable>
                  )}
                />
              ) : (
                <View style={{ width, height: 220, backgroundColor: color.raised }} />
              )}
              {photos.length > 1 ? (
                <View style={styles.counter}>
                  <Text style={styles.counterText}>{index + 1} / {photos.length}</Text>
                </View>
              ) : null}
              {photos.length > 1 ? (
                <View style={styles.dots}>
                  {photos.map((uri, dot) => (
                    <View key={uri} style={[styles.dot, dot === index && styles.dotOn]} />
                  ))}
                </View>
              ) : null}
            </View>
            <View style={styles.copy}>
              <Text style={styles.meta}>
                {listing.listing_kind === 'service' ? 'Service' : 'Item'} · {listing.category}
                {listing.condition ? ` · ${listing.condition}` : ''}
                {listing.status && listing.status !== 'active' ? ` · ${listing.status}` : ''}
              </Text>
              <Text style={styles.title}>{listing.title}</Text>
              <Price value={listing.price} unit={listing.price_unit} size={32} />
              <Text style={styles.location}>{listing.location}</Text>
              {mine ? (
                <Text style={styles.stats}>
                  {listing.view_count || 0} views · {listing.save_count || 0} saves
                </Text>
              ) : null}
              {listing.seller_first_name ? (
                <Pressable style={styles.seller} onPress={() => router.push(`/users/${listing.seller_id}`)}>
                  <Avatar
                    name={`${listing.seller_first_name} ${listing.seller_last_name || ''}`}
                    url={listing.seller_avatar_url}
                    size={44}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.sellerName}>
                        {listing.seller_first_name} {listing.seller_last_name}
                      </Text>
                      {isVerified({ verified: listing.seller_verified }) ? <VerifiedMark /> : null}
                    </View>
                    <Text style={styles.sellerMeta}>
                      {Number(listing.seller_rating) > 0 ? `${listing.seller_rating} rating · ` : ''}View profile
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={color.muted} />
                </Pressable>
              ) : null}
              {listing.description ? <Text style={styles.description}>{listing.description}</Text> : null}
              <View style={styles.protect}>
                <Ionicons name="shield-checkmark-outline" size={18} color={color.accent} />
                <Text style={styles.protectText}>
                  Pay safely through FelonzoBuy. Your money is held until you receive it.
                </Text>
              </View>
              <Pressable style={styles.save} onPress={toggleSaved} disabled={busy}>
                <Ionicons name={saved ? 'heart' : 'heart-outline'} size={18} color={saved ? color.accent : color.secondary} />
                <Text style={styles.saveText}>{saved ? 'Saved' : 'Save'}</Text>
              </Pressable>
              {mine ? (
                <SecondaryButton label="Edit listing" onPress={() => router.push(`/listing/edit/${listing.id}`)} />
              ) : (
                <View style={styles.actions}>
                  {offering ? (
                    <View style={styles.offerBox}>
                      <Text style={styles.offerLabel}>Your offer</Text>
                      <TextInput
                        value={offer}
                        onChangeText={setOffer}
                        keyboardType="numeric"
                        placeholder="Amount in rand"
                        placeholderTextColor={color.muted}
                        style={styles.offerInput}
                      />
                      <PrimaryButton label={busy ? 'Sending' : 'Send offer'} onPress={sendOffer} disabled={busy} />
                    </View>
                  ) : (
                    <SecondaryButton label="Make an offer" onPress={() => setOffering(true)} />
                  )}
                  <PrimaryButton label="Buy now" onPress={buyNow} disabled={busy || listing.status !== 'active'} />
                  <SecondaryButton label="Message seller" onPress={messageSeller} />
                  <Pressable onPress={() => (token ? setReporting(true) : router.push('/login'))}>
                    <Text style={styles.report}>Report listing</Text>
                  </Pressable>
                  {reporting && token ? (
                    <ReportBox token={token} userId={listing.seller_id} listingId={listing.id} onClose={() => setReporting(false)} />
                  ) : null}
                </View>
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
      </KeyboardAvoidingView>
      <Modal visible={full} animationType="fade" onRequestClose={() => setFull(false)}>
        <View style={styles.full}>
          <Pressable style={styles.close} onPress={() => setFull(false)}>
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            initialScrollIndex={index}
            getItemLayout={(_, photoIndex) => ({ length: width, offset: width * photoIndex, index: photoIndex })}
            keyExtractor={(uri, photoIndex) => `full-${uri}-${photoIndex}`}
            renderItem={({ item }) => (
              <Image source={{ uri: item }} style={{ width, height }} contentFit="contain" />
            )}
          />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingBottom: 40 },
  backPad: { paddingHorizontal: 24, paddingTop: 12 },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative, paddingHorizontal: 24 },
  retry: { paddingHorizontal: 24, paddingTop: 8 },
  counter: {
    position: 'absolute',
    right: 12,
    bottom: 28,
    backgroundColor: 'rgba(23,23,23,0.72)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  counterText: { fontFamily: font.mono, fontSize: 12, color: color.onAccent },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.hairline },
  dotOn: { backgroundColor: color.accent, width: 16 },
  copy: { paddingHorizontal: 24, paddingTop: 16, gap: 12 },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.muted },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  location: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.secondary },
  stats: { fontFamily: font.regular, fontSize: 13, color: color.secondary },
  seller: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sellerName: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500' },
  sellerMeta: { fontFamily: font.regular, fontSize: 13, color: color.secondary, marginTop: 2 },
  description: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: color.ink },
  protect: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: radius.card,
    backgroundColor: color.raised,
  },
  protectText: { flex: 1, fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.ink },
  save: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 36 },
  saveText: { fontFamily: font.medium, fontSize: 14, color: color.secondary, fontWeight: '500' },
  report: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500' },
  actions: { gap: 8 },
  offerBox: { gap: 8 },
  offerLabel: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  offerInput: {
    height: 44,
    borderRadius: radius.control,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    paddingHorizontal: 12,
    fontFamily: font.regular,
    fontSize: 16,
    color: color.ink,
  },
  full: { flex: 1, backgroundColor: '#111111', justifyContent: 'center' },
  close: { position: 'absolute', top: 48, right: 16, zIndex: 2, padding: 8 },
  closeText: { fontFamily: font.medium, fontSize: 15, color: color.onAccent, fontWeight: '500' },
});

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { isVerified, VerifiedMark } from '@/components/verified';
import { ListingCard, type ListingCardItem } from '@/components/listing-card';
import { EmptyPanel } from '@/components/sign-in-gate';
import { BackLink, PrimaryButton, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Profile = {
  user: { id: number; first_name: string; last_name: string; avatar_url?: string | null; handle?: string | null; created_at: string; verified?: boolean };
  active_count: number;
  sold_count: number;
  rating: { count: number; average: number };
  listings: ListingCardItem[];
  sold: ListingCardItem[];
  reviews: { id: number; rating: number; comment?: string | null; created_at: string; listing_id: number; reviewer_first_name: string; listing_title?: string }[];
};

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  const [listingId, setListingId] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/users/${id}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load this profile');
        return;
      }
      setError('');
      setProfile(data);
      setListingId((current) => current || (data.listings?.[0]?.id ? String(data.listings[0].id) : ''));
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const joined = profile
    ? new Date(profile.user.created_at).toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })
    : '';

  const leaveReview = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    const response = await fetch(`${API_URL}/reviews`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ listing_id: Number(listingId), rating: Number(rating), comment: comment.trim() }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      Alert.alert('Review', typeof data.error === 'string' ? data.error : 'Could not save the review');
      return;
    }
    setComment('');
    load();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {profile ? (
          <>
            <View style={styles.head}>
              <Avatar name={`${profile.user.first_name} ${profile.user.last_name}`} url={profile.user.avatar_url} size={72} />
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{profile.user.first_name} {profile.user.last_name}</Text>
                  {isVerified(profile.user) ? <VerifiedMark /> : null}
                </View>
                {profile.user.handle ? <Text style={styles.meta}>@{profile.user.handle}</Text> : null}
                <Text style={styles.meta}>Joined {joined}</Text>
                <Text style={styles.meta}>
                  {profile.active_count} active · {profile.sold_count} sold
                  {profile.rating.count ? ` · ${profile.rating.average} from ${profile.rating.count}` : ''}
                </Text>
              </View>
            </View>
            <Text style={styles.section}>Listings</Text>
            {profile.listings.length === 0 ? (
              <EmptyPanel title="No active listings" body="Nothing is on sale from this person right now." />
            ) : (
              <View style={styles.grid}>
                {profile.listings.map((item) => (
                  <ListingCard key={item.id} item={item} onPress={() => router.push(`/listing/${item.id}`)} />
                ))}
              </View>
            )}
            <Text style={styles.section}>Sold</Text>
            {profile.sold.length === 0 ? (
              <EmptyPanel title="Nothing sold yet" body="Sold listings will show here." />
            ) : (
              <View style={styles.grid}>
                {profile.sold.map((item) => (
                  <ListingCard key={item.id} item={item} onPress={() => router.push(`/listing/${item.id}`)} />
                ))}
              </View>
            )}
            <Text style={styles.section}>Reviews</Text>
            {profile.reviews.length === 0 ? (
              <EmptyPanel title="No reviews yet" body="A buyer can leave a rating after a listing." />
            ) : (
              profile.reviews.map((review) => (
                <View key={review.id} style={styles.review}>
                  <Text style={styles.reviewName}>{review.reviewer_first_name} · {review.rating} / 5</Text>
                  {review.listing_title ? <Text style={styles.meta}>{review.listing_title}</Text> : null}
                  {review.comment ? <Text style={styles.reviewBody}>{review.comment}</Text> : null}
                </View>
              ))
            )}
            {user && Number(user.id) !== Number(profile.user.id) && (profile.listings.length > 0 || profile.sold.length > 0) ? (
              <View style={styles.form}>
                <Text style={styles.section}>Leave a review</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {[...profile.listings, ...profile.sold].map((item) => (
                    <Pressable key={item.id} onPress={() => setListingId(String(item.id))} style={[styles.chip, String(item.id) === listingId && styles.chipOn]}>
                      <Text style={[styles.chipText, String(item.id) === listingId && styles.chipTextOn]} numberOfLines={1}>{item.title}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <View style={styles.ratings}>
                  {['1', '2', '3', '4', '5'].map((value) => (
                    <Pressable key={value} onPress={() => setRating(value)} style={[styles.chip, rating === value && styles.chipOn]}>
                      <Text style={[styles.chipText, rating === value && styles.chipTextOn]}>{value}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  value={comment}
                  onChangeText={setComment}
                  placeholder="How did it go"
                  placeholderTextColor={color.muted}
                />
                <PrimaryButton label="Send review" onPress={leaveReview} />
              </View>
            ) : null}
            {user && Number(user.id) !== Number(profile.user.id) ? (
              <View style={styles.ratings}>
                <Pressable onPress={async () => {
                  if (!token) return;
                  await fetch(`${API_URL}/blocks`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ user_id: profile.user.id }) });
                  Alert.alert('Blocked', 'You will not message each other');
                }}>
                  <Text style={styles.meta}>Block</Text>
                </Pressable>
                <Pressable onPress={() => {
                  if (!token) { router.push('/login'); return; }
                  Alert.alert('Report', 'Send a short report?', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Scam or abuse',
                      onPress: () => fetch(`${API_URL}/reports`, {
                        method: 'POST',
                        headers: authHeaders(token),
                        body: JSON.stringify({ user_id: profile.user.id, reason: 'Scam or abuse' }),
                      }).then(() => Alert.alert('Report', 'Sent')),
                    },
                  ]);
                }}>
                  <Text style={styles.meta}>Report</Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 8 },
  head: { flexDirection: 'row', gap: 16, alignItems: 'center', marginTop: 16 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: color.ink, fontWeight: '500' },
  meta: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.secondary, marginTop: 4 },
  section: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: color.ink, fontWeight: '500', marginTop: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  review: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.hairline },
  reviewName: { fontFamily: font.medium, fontSize: 14, color: color.ink, fontWeight: '500' },
  reviewBody: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.ink, marginTop: 4 },
  error: { color: color.negative, fontFamily: font.regular, marginTop: 12 },
  form: { gap: 12, marginTop: 8 },
  ratings: { flexDirection: 'row', gap: 8 },
  chip: { height: 36, paddingHorizontal: 12, borderRadius: 8, backgroundColor: color.raised, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center', maxWidth: 160 },
  chipOn: { backgroundColor: color.accent, borderColor: color.accent },
  chipText: { fontFamily: font.medium, fontSize: 13, color: color.ink, fontWeight: '500' },
  chipTextOn: { color: color.onAccent },
  input: { height: 44, borderRadius: radius.control, backgroundColor: color.raised, borderWidth: 1, borderColor: color.hairline, paddingHorizontal: 12, color: color.ink, fontFamily: font.regular },
});

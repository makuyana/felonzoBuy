'use no memo';

import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { PrimaryButton, Screen } from '@/components/ui';
import { isVerified, VerifiedMark } from '@/components/verified';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';
import { uploadPhoto } from '@/lib/upload-photo';

const TILES = [
  { icon: 'pricetag-outline' as const, title: 'Listings', href: '/my-listings' as const, key: 'listings' },
  { icon: 'bag-handle-outline' as const, title: 'Purchases', href: '/orders?role=buyer' as const, key: 'purchases' },
  { icon: 'storefront-outline' as const, title: 'Sales', href: '/orders?role=seller' as const, key: 'sales' },
  { icon: 'heart-outline' as const, title: 'Saved', href: '/saved' as const, key: 'saved' },
  { icon: 'swap-horizontal-outline' as const, title: 'Offers', href: '/offers' as const, key: 'offers' },
  { icon: 'construct-outline' as const, title: 'Services', href: '/services' as const, key: 'services' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, token, ready, logout, refresh } = useAuth();
  const [counts, setCounts] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    if (!token) return;
    const response = await fetch(`${API_URL}/me/summary`, { headers: authHeaders(token) });
    const data = await response.json().catch(() => ({}));
    if (response.ok) setCounts(data);
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pickAvatar = async () => {
    if (!user || !token) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo', 'Allow photo access to set a profile picture');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    try {
      const avatar_url = await uploadPhoto(result.assets[0].uri, token);
      const response = await fetch(`${API_URL}/me`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone || '',
          avatar_url,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        Alert.alert('Photo', typeof data.error === 'string' ? data.error : 'Could not save your photo');
        return;
      }
      await refresh();
    } catch (error) {
      Alert.alert('Photo', error instanceof Error ? error.message : 'Could not save your photo');
    }
  };

  if (!ready) return <Screen />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>You</Text>
        {user ? (
          <View style={styles.header}>
            <Pressable onPress={pickAvatar} accessibilityLabel="Profile photo">
              <Avatar name={`${user.first_name} ${user.last_name}`} url={user.avatar_url} size={84} />
            </Pressable>
            <View style={styles.identity}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={2}>{user.first_name} {user.last_name}</Text>
                {isVerified(user) ? <VerifiedMark size={18} /> : null}
              </View>
              <Text style={styles.handle} numberOfLines={1}>@{user.handle || user.email.split('@')[0]}</Text>
              <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
              <Text style={styles.levels} numberOfLines={2}>
                Phone {user.phone_verified_at ? 'verified' : 'not verified'}
                {' · '}ID {user.id_review_status === 'approved' && user.face_match_status === 'passed' ? 'verified' : user.face_match_status === 'pending' || user.id_review_status === 'pending' ? 'in review' : 'not verified'}
                {' · '}Bank {user.bank_review_status === 'approved' ? 'verified' : user.bank_review_status === 'pending' ? 'in review' : 'not verified'}
              </Text>
              <Pressable onPress={() => router.push(`/users/${user.id}`)}>
                <Text style={styles.link}>View profile</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.signedOut}>
            <Text style={styles.name}>Your stall</Text>
            <Text style={styles.email}>Sign in to list, buy, and keep your messages.</Text>
            <PrimaryButton label="Log in" onPress={() => router.push('/login')} />
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles}>
          {TILES.map((tile) => (
            <Pressable key={tile.key} style={styles.tile} onPress={() => router.push(user ? tile.href : '/login')}>
              <Ionicons name={tile.icon} size={18} color={color.accent} />
              <Text style={styles.tileTitle}>{tile.title}</Text>
              {user && typeof counts[tile.key] === 'number' ? (
                <Text style={styles.tileCount}>{counts[tile.key]}</Text>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.menu}>
          <Row icon="settings-outline" title="Settings" onPress={() => router.push(user ? '/settings' : '/login')} />
          <Row icon="shield-checkmark-outline" title="Safety" onPress={() => router.push(user ? '/settings/safety' : '/login')} />
          <Row icon="help-circle-outline" title="Help" onPress={() => router.push('/settings/help')} />
          {user ? (
            <Row
              icon="log-out-outline"
              title="Log out"
              last
              onPress={async () => {
                await logout();
              }}
            />
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

function Row({ icon, title, onPress, last }: { icon: keyof typeof Ionicons.glyphMap; title: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.row, !last && styles.rowBorder]}>
      <Ionicons name={icon} size={18} color={color.secondary} />
      <Text style={styles.rowTitle}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color={color.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40, gap: 20 },
  kicker: { fontFamily: font.medium, fontSize: 13, color: color.accent, fontWeight: '500' },
  header: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  identity: { flex: 1, gap: 4, paddingTop: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontFamily: font.display, fontSize: 28, lineHeight: 32, color: color.ink, fontWeight: '500' },
  handle: { fontFamily: font.medium, fontSize: 14, lineHeight: 18, color: color.secondary, fontWeight: '500' },
  email: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.muted },
  levels: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: color.secondary, marginTop: 4 },
  link: { fontFamily: font.medium, fontSize: 14, color: color.accent, fontWeight: '500', marginTop: 4 },
  signedOut: { gap: 12 },
  tiles: { gap: 8, paddingRight: 8 },
  tile: {
    width: 104,
    height: 92,
    borderRadius: radius.card,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
    padding: 12,
    justifyContent: 'space-between',
  },
  tileTitle: { fontFamily: font.medium, fontSize: 14, color: color.ink, fontWeight: '500' },
  tileCount: { fontFamily: font.display, fontSize: 18, color: color.ink },
  menu: { backgroundColor: color.card, borderRadius: radius.card, borderWidth: 1, borderColor: color.hairline },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  rowTitle: { flex: 1, fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
});

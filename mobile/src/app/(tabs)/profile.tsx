'use no memo';

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ComponentProps } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { uploadPhoto } from '@/lib/upload-photo';
import * as ImagePicker from 'expo-image-picker';
import { color, font, radius } from '@/constants/brand';

const MENU = {
  activity: [
    {
      icon: 'cube-outline' as const,
      title: 'My listings',
      subtitle: 'Manage products and services you advertise',
      href: '/my-listings' as const,
    },
    {
      icon: 'bag-handle-outline' as const,
      title: 'My purchases',
      subtitle: 'View your orders and purchases',
      href: '/purchases' as const,
    },
    {
      icon: 'construct-outline' as const,
      title: 'My services',
      subtitle: 'Manage your contractor services',
      href: '/services' as const,
    },
    {
      icon: 'heart-outline' as const,
      title: 'Saved items',
      subtitle: 'Products and services you like',
      href: '/saved' as const,
    },
  ],
  safety: [
    {
      icon: 'person-outline' as const,
      title: 'Personal information',
      subtitle: 'Manage your name, email and phone number',
      href: '/settings' as const,
    },
    {
      icon: 'shield-checkmark-outline' as const,
      title: 'Identity verification',
      subtitle: 'Build trust with other marketplace users',
      message: 'Identity verification coming soon',
    },
    {
      icon: 'lock-closed-outline' as const,
      title: 'Security and privacy',
      subtitle: 'Manage your account security',
      message: 'Security settings coming soon',
    },
    {
      icon: 'flag-outline' as const,
      title: 'Report a problem',
      subtitle: 'Report suspicious activity or a scam',
      message: 'Reporting system coming soon',
    },
  ],
  help: [
    {
      icon: 'help-circle-outline' as const,
      title: 'Help centre',
      subtitle: 'Get help using FelonzoBuy',
      message: 'Help centre coming soon',
    },
    {
      icon: 'document-text-outline' as const,
      title: 'Terms and policies',
      subtitle: 'Read our marketplace rules',
      message: 'Terms and policies coming soon',
    },
  ],
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user, token, ready, logout, refresh } = useAuth();
  const isLoggedIn = Boolean(user);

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

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.title}>You</Text>
          <Pressable
            accessibilityLabel="Settings"
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Ionicons name="settings-outline" size={18} color={color.secondary} />
          </Pressable>
        </View>

        <View style={styles.card}>
          <Pressable onPress={pickAvatar} disabled={!user} accessibilityLabel="Profile photo">
            <Avatar
              name={user ? `${user.first_name} ${user.last_name}` : '?'}
              url={user?.avatar_url}
              size={56}
            />
          </Pressable>
          <Text style={styles.name}>
            {user ? `${user.first_name} ${user.last_name}` : 'Not signed in'}
          </Text>
          <Text style={styles.description}>
            {user ? user.email : 'Sign in to buy, sell and find trusted service providers'}
          </Text>

          {!ready ? null : !isLoggedIn ? (
            <View style={styles.auth}>
              <PrimaryButton label="Log in" onPress={() => router.push('/login')} />
              <SecondaryButton
                label="Create account"
                onPress={() => router.push('/register')}
              />
            </View>
          ) : (
            <View style={styles.auth}>
              <SecondaryButton label="Log out" onPress={() => logout()} />
            </View>
          )}

          <View style={styles.notice}>
            <Ionicons name="shield-checkmark-outline" size={18} color={color.muted} />
            <View style={styles.noticeText}>
              <Text style={styles.noticeTitle}>Your safety matters</Text>
              <Text style={styles.noticeBody}>
                Verification features will help build trust between buyers, sellers and contractors
              </Text>
            </View>
          </View>
        </View>

        <Section title="My activity" items={MENU.activity} />
        <Section title="Account and safety" items={MENU.safety} />
        <Section title="Help and support" items={MENU.help} />

        <Text style={styles.footer}>FelonzoBuy · Buy, sell and find services</Text>
        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>
    </Screen>
  );
}

type MenuItem = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  href?: '/my-listings' | '/purchases' | '/services' | '/saved' | '/settings';
  message?: string;
};

function Section({
  title,
  items,
}: {
  title: string;
  items: readonly MenuItem[];
}) {
  const router = useRouter();
  return (
    <View>
      <Text style={styles.section}>{title}</Text>
      <View style={styles.menu}>
        {items.map((item, index) => (
          <Pressable
            key={item.title}
            onPress={() =>
              item.href ? router.push(item.href) : Alert.alert(item.title, item.message || item.subtitle)
            }
            style={({ pressed }) => [
              styles.row,
              index < items.length - 1 && styles.rowBorder,
              pressed && styles.pressedRow,
            ]}
          >
            <View style={styles.iconBox}>
              <Ionicons name={item.icon} size={18} color={color.muted} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={color.muted} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  card: {
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
    borderRadius: 20,
    padding: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: color.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: font.display,
    fontSize: 24,
    lineHeight: 28,
    color: color.ink,
    fontWeight: '500',
  },
  name: {
    marginTop: 12,
    fontFamily: font.medium,
    fontSize: 20,
    lineHeight: 26,
    color: color.ink,
    fontWeight: '500',
    textAlign: 'center',
  },
  description: {
    marginTop: 8,
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
    textAlign: 'center',
  },
  auth: {
    alignSelf: 'stretch',
    gap: 8,
    marginTop: 16,
  },
  notice: {
    alignSelf: 'stretch',
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    backgroundColor: color.raised,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  noticeText: {
    flex: 1,
    gap: 4,
  },
  noticeTitle: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.ink,
    fontWeight: '500',
  },
  noticeBody: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  section: {
    marginTop: 32,
    marginBottom: 8,
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  menu: {
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: color.hairline,
  },
  pressedRow: {
    backgroundColor: color.raised,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: color.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.ink,
    fontWeight: '500',
  },
  rowSubtitle: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  footer: {
    marginTop: 32,
    textAlign: 'center',
    fontFamily: font.regular,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
  },
  version: {
    marginTop: 4,
    textAlign: 'center',
    fontFamily: font.mono,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
  },
});

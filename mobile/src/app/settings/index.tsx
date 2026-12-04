import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen, SecondaryButton } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';
import { feedbackUrl } from '@/constants/feedback';

const GROUPS = [
  {
    title: 'Account',
    rows: [
      { title: 'Profile, password, email', href: '/settings/account' },
      { title: 'Verification', href: '/settings/verification' },
      { title: 'Notifications', href: '/settings/alerts' },
      { title: 'Privacy', href: '/settings/privacy' },
    ],
  },
  {
    title: 'Money and place',
    rows: [
      { title: 'Payout details', href: '/settings/payouts' },
      { title: 'Addresses', href: '/settings/addresses' },
    ],
  },
  {
    title: 'The stall',
    rows: [
      { title: 'Safety and blocked people', href: '/settings/safety' },
      { title: 'Appearance', href: '/settings/appearance' },
      { title: 'Help, terms, safety policy', href: '/settings/help' },
      { title: 'Send feedback', href: 'feedback' },
    ],
  },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to settings" body="Account, payouts and safety stay with the person who signed in." />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>Settings</Text>
        {GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.card}>
              {group.rows.map((row, index) => (
                <Pressable
                  key={row.href}
                  onPress={() => {
                    if (row.href === 'feedback') {
                      Linking.openURL(feedbackUrl()).catch(() => {
                        Alert.alert('Feedback', 'Could not open WhatsApp or email');
                      });
                      return;
                    }
                    router.push(row.href as never);
                  }}
                  style={[styles.row, index < group.rows.length - 1 && styles.border]}
                >
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Ionicons name="chevron-forward" size={18} color={color.muted} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <SecondaryButton
          label="Log out"
          onPress={async () => {
            await logout();
            router.replace('/profile');
          }}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 16 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  group: { gap: 8 },
  groupTitle: { fontFamily: font.medium, fontSize: 13, color: color.muted, fontWeight: '500' },
  card: { backgroundColor: color.card, borderRadius: radius.card, borderWidth: 1, borderColor: color.hairline },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  border: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  rowTitle: { flex: 1, fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
});

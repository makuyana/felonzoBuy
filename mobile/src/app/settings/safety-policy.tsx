import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { BackLink, Screen } from '@/components/ui';
import { TERMS_VERSION } from '@/constants/legal';
import { color, font } from '@/constants/brand';

export default function SafetyPolicyScreen() {
  const router = useRouter();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings/safety'))} />
        <Text style={styles.title}>Safety policy</Text>
        <Text style={styles.version}>Version {TERMS_VERSION}</Text>
        <Text style={styles.h}>What FelonzoBuy covers</Text>
        <Text style={styles.p}>
          FelonzoBuy protects buyers and sellers only for transactions paid through FelonzoBuy’s in-app payment. The payment is held until the buyer confirms delivery, then released to the seller. A dispute keeps that money held.
        </Text>
        <Text style={styles.h}>What FelonzoBuy does not cover</Text>
        <Text style={styles.p}>
          FelonzoBuy is not liable for losses, scams, or fraud from deals, payments, or meetups arranged outside FelonzoBuy payment. That includes EFT, cash, e-wallet, and any other payment that does not go through the app. If you pay or meet that way, you do so on your own.
        </Text>
        <Text style={styles.h}>Safety tips</Text>
        <Text style={styles.p}>Pay in the app. Do not send bank details, a cash-send pin, or a phone number to move money.</Text>
        <Text style={styles.p}>Meet for a handover in a public place, in daylight, and tell someone where you are going.</Text>
        <Text style={styles.p}>Check the listing photos and the seller’s profile before you pay. A verified badge means a phone check, not a guarantee.</Text>
        <Text style={styles.h}>Blocking</Text>
        <Text style={styles.p}>
          Block stops new messages both ways and hides that person from your inbox. You can unblock them in Settings, under Safety.
        </Text>
        <Text style={styles.h}>Reporting</Text>
        <Text style={styles.p}>
          Report a person from their profile or a chat, and a listing from the listing page. Choose a reason, add details, and attach a screenshot if you have one. Reports are stored for review. They do not by themselves refund a payment.
        </Text>
        <Pressable onPress={() => router.push('/settings/terms')}><Text style={styles.link}>Terms and conditions</Text></Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 8 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  version: { fontFamily: font.regular, fontSize: 13, color: color.muted },
  h: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500', marginTop: 12 },
  p: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.secondary },
  link: { fontFamily: font.medium, fontSize: 15, color: color.accent, fontWeight: '500', marginTop: 16 },
});

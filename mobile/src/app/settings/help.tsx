import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { BackLink, Screen } from '@/components/ui';
import { color, font } from '@/constants/brand';

export default function HelpScreen() {
  const router = useRouter();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
        <Text style={styles.title}>Help</Text>
        <Text style={styles.p}>
          FelonzoBuy is a South African marketplace for things and local services, from the same house as Felonzo Fireplaces.
        </Text>
        <Text style={styles.h}>Paying</Text>
        <Text style={styles.p}>
          Checkout is in test mode. You do not enter a card. PayFast, Ozow and Yoco are the providers the payment step is shaped for. FelonzoBuy holds the payment until you confirm the item arrived, then releases it to the seller.
        </Text>
        <Text style={styles.h}>Legal</Text>
        <Pressable onPress={() => router.push('/settings/terms')}><Text style={styles.link}>Terms and conditions</Text></Pressable>
        <Pressable onPress={() => router.push('/settings/safety-policy')}><Text style={styles.link}>Safety policy</Text></Pressable>
        <Text style={styles.h}>About</Text>
        <Text style={styles.p}>FelonzoBuy. Graphite, ember, and a price set like a shop tag.</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 8 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500', marginBottom: 8 },
  h: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500', marginTop: 12 },
  p: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.secondary },
  link: { fontFamily: font.medium, fontSize: 15, color: color.accent, fontWeight: '500' },
});

import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackLink, Screen } from '@/components/ui';
import { TERMS_VERSION } from '@/constants/legal';
import { color, font } from '@/constants/brand';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Draft',
    body: 'This is a draft for a South African marketplace. It needs review by a lawyer before launch. It is not legal advice.',
  },
  {
    title: 'Eligibility',
    body: 'You must be 18 or older and able to contract under South African law. You register with a true name, email, and password, and you keep that login to yourself.',
  },
  {
    title: 'Accounts',
    body: 'One person, one account. You can close an account from Settings. Orders that already exist stay on record. We may suspend an account that breaks these terms.',
  },
  {
    title: 'Listings',
    body: 'List only what you may legally sell. Prohibited items include weapons, illegal drugs, stolen goods, counterfeit goods, and anything banned under South African law. You are responsible for the description, photos, and price.',
  },
  {
    title: 'Fees',
    body: 'Fees are not charged in this test build. A later version may add a stated fee before you publish or pay. Placeholder only.',
  },
  {
    title: 'Buyer protection',
    body: 'When a buyer pays through FelonzoBuy, the money is held until the buyer confirms delivery, then released to the seller. That protection applies only to in-app payment.',
  },
  {
    title: 'Delivery',
    body: 'The seller ships with a courier such as Courier, Pargo, Paxi, or PUDO and adds a tracking code. The buyer confirms receipt in the app.',
  },
  {
    title: 'Disputes and refunds',
    body: 'Either party can open a dispute while payment is held, shipped, or marked delivered. The money stays held. A refund, if one is made, goes back through FelonzoBuy, not by a side payment. There is no separate admin desk in this test build.',
  },
  {
    title: 'Off-platform deals',
    body: 'FelonzoBuy is not liable for losses, scams, or fraud from deals, payments (including EFT, cash, and e-wallet), or meetups arranged outside FelonzoBuy payment.',
  },
  {
    title: 'Conduct',
    body: 'No harassment, no fraud, no fake listings. We may remove a listing or suspend an account. You can report and block other people.',
  },
  {
    title: 'Liability',
    body: 'To the extent the Consumer Protection Act 68 of 2008 and the Electronic Communications and Transactions Act 25 of 2002 allow, FelonzoBuy is not liable for indirect loss, or for loss from an off-platform deal. Nothing here limits liability that the law does not allow us to limit.',
  },
  {
    title: 'Privacy',
    body: 'We process account and order information to run the marketplace, in line with the Protection of Personal Information Act 4 of 2013. Public profiles do not show your email or phone.',
  },
  {
    title: 'Law and contact',
    body: 'These terms are governed by the law of the Republic of South Africa. Contact the operator through the details published with the live service. This draft has no street address yet.',
  },
];

export default function TermsScreen() {
  const router = useRouter();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings/help'))} />
        <Text style={styles.draft}>Draft. A lawyer must review this before launch.</Text>
        <Text style={styles.title}>Terms and conditions</Text>
        <Text style={styles.version}>Version {TERMS_VERSION}</Text>
        {SECTIONS.map((section) => (
          <View key={section.title}>
            <Text style={styles.h}>{section.title}</Text>
            <Text style={styles.p}>{section.body}</Text>
          </View>
        ))}
        <Pressable onPress={() => router.push('/settings/safety-policy')}><Text style={styles.link}>Safety policy</Text></Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 8 },
  draft: { fontFamily: font.medium, fontSize: 14, lineHeight: 20, color: color.accent, fontWeight: '500' },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  version: { fontFamily: font.regular, fontSize: 13, color: color.muted, marginBottom: 8 },
  h: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500', marginTop: 12 },
  p: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.secondary },
  link: { fontFamily: font.medium, fontSize: 15, color: color.accent, fontWeight: '500', marginTop: 16 },
});

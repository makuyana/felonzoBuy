import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BackLink, Screen } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';

export default function AppearanceScreen() {
  const router = useRouter();
  return (
    <Screen>
      <View style={styles.body}>
        <BackLink onPress={() => router.back()} />
        <Text style={styles.title}>Appearance</Text>
        <View style={styles.card}>
          <View style={styles.swatch} />
          <View>
            <Text style={styles.name}>Light</Text>
            <Text style={styles.note}>Graphite paper, ember stitch. This is the FelonzoBuy look.</Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, gap: 16 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  card: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: color.accent, backgroundColor: color.card },
  swatch: { width: 36, height: 36, borderRadius: 8, backgroundColor: color.bg, borderWidth: 2, borderColor: color.accent },
  name: { fontFamily: font.medium, fontSize: 16, color: color.ink, fontWeight: '500' },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.secondary, marginTop: 4, maxWidth: 240 },
});

import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BackLink, Screen } from '@/components/ui';
import { color, font } from '@/constants/brand';

export default function ListingDetails() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const listingId = Array.isArray(id) ? id[0] : id;

  return (
    <Screen>
      <View style={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={styles.title}>Listing</Text>
        <Text style={styles.id}>ID {listingId}</Text>
        <Text style={styles.note}>Category will show here</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  title: {
    marginTop: 24,
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
  },
  id: {
    marginTop: 8,
    fontFamily: font.mono,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
    fontVariant: ['tabular-nums'],
  },
  note: {
    marginTop: 16,
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: color.secondary,
  },
});

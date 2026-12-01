import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, Screen, SecondaryButton } from '@/components/ui';
import { color, font } from '@/constants/brand';

export function SignInGate({ title, body }: { title: string; body: string }) {
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.body}>
        <BrandMark size={36} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.copy}>{body}</Text>
        <PrimaryButton label="Log in" onPress={() => router.push('/login')} />
        <SecondaryButton label="Create account" onPress={() => router.push('/register')} />
      </View>
    </Screen>
  );
}

export function EmptyPanel({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.panel}>
      <BrandMark size={28} />
      <Text style={styles.panelTitle}>{title}</Text>
      <Text style={styles.panelBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
    marginTop: 8,
  },
  copy: {
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: color.secondary,
    marginBottom: 8,
  },
  panel: {
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: color.hairline,
    backgroundColor: color.card,
    gap: 8,
  },
  panelTitle: {
    fontFamily: font.medium,
    fontSize: 16,
    lineHeight: 22,
    color: color.ink,
    fontWeight: '500',
    marginTop: 4,
  },
  panelBody: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
  },
});

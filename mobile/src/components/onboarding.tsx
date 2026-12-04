import * as SecureStore from 'expo-secure-store';
import { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { color, font, radius } from '@/constants/brand';

const KEY = 'onboarding_seen';

const PAGES = [
  {
    kicker: 'Nearby',
    title: 'Buy and sell locally',
    body: 'Items and services from people around you. A grate in Johannesburg, tutoring across town.',
  },
  {
    kicker: 'Held',
    title: 'Pay safely',
    body: 'Your money stays with FelonzoBuy until the item arrives. You release it when you are satisfied.',
  },
  {
    kicker: 'The badge',
    title: 'Get verified',
    body: 'Confirm your phone, then an identity check. The badge shows once both are approved.',
  },
];

export async function hasSeenOnboarding(): Promise<boolean> {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      return localStorage.getItem(KEY) === '1';
    }
    return (await SecureStore.getItemAsync(KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      localStorage.setItem(KEY, '1');
      return;
    }
    await SecureStore.setItemAsync(KEY, '1');
  } catch {
    // A storage failure should not trap the person on these screens.
  }
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;

  const go = (next: number) => {
    scroller.current?.scrollTo({ x: next * width, animated: true });
    setPage(next);
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
    setPage(Math.min(Math.max(next, 0), PAGES.length - 1));
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.top}>
        <BrandMark size={22} />
        <Pressable onPress={onDone} hitSlop={8} accessibilityRole="button">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        keyboardShouldPersistTaps="handled"
      >
        {PAGES.map((item) => (
          <View key={item.title} style={[styles.page, { width }]}>
            <Text style={styles.kicker}>{item.kicker}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.stitch} />
            <Text style={styles.body}>{item.body}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.dots}>
          {PAGES.map((item, index) => (
            <View key={item.title} style={[styles.dot, index === page && styles.dotOn]} />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => (last ? onDone() : go(page + 1))}
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}
        >
          <Text style={styles.nextLabel}>{last ? 'Enter' : 'Next'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    height: 40,
  },
  skip: { fontFamily: font.medium, fontSize: 15, color: color.secondary, fontWeight: '500' },
  page: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 24 },
  kicker: { fontFamily: font.medium, fontSize: 13, color: color.accent, fontWeight: '500' },
  title: {
    fontFamily: font.display,
    fontSize: 40,
    lineHeight: 44,
    color: color.ink,
    fontWeight: '500',
    marginTop: 8,
  },
  stitch: { width: 28, height: 2, backgroundColor: color.accent, marginTop: 16 },
  body: {
    fontFamily: font.regular,
    fontSize: 17,
    lineHeight: 26,
    color: color.secondary,
    marginTop: 16,
    maxWidth: 420,
  },
  footer: { paddingHorizontal: 24, gap: 20 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.hairline },
  dotOn: { width: 18, backgroundColor: color.accent, borderRadius: radius.control },
  next: {
    height: 48,
    borderRadius: radius.control,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextLabel: { fontFamily: font.medium, fontSize: 15, color: color.onAccent, fontWeight: '500' },
  pressed: { opacity: 0.92, transform: [{ scale: 0.98 }] },
});

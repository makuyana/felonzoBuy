import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { mediaUrl } from '@/constants/api';
import { color, font } from '@/constants/brand';

export function Avatar({
  name,
  url,
  size = 56,
}: {
  name: string;
  url?: string | null;
  size?: number;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?';

  if (url) {
    return (
      <Image
        source={{ uri: mediaUrl(url) }}
        style={{ width: size, height: size, borderRadius: 12, backgroundColor: color.accent }}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    );
  }

  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: 12 }]}>
      <Text style={[styles.letters, { fontSize: Math.round(size * 0.36) }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letters: {
    fontFamily: font.medium,
    color: color.onAccent,
    fontWeight: '500',
  },
});

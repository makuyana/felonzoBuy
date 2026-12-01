import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ImageStyle, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { mediaUrl } from '@/constants/api';
import { color } from '@/constants/brand';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Cars: 'car-outline',
  Tech: 'phone-portrait-outline',
  Home: 'home-outline',
  Fashion: 'shirt-outline',
  Sports: 'football-outline',
  Books: 'book-outline',
  Plumbing: 'water-outline',
  Electrical: 'flash-outline',
  Cleaning: 'sparkles-outline',
  Tutoring: 'school-outline',
  Beauty: 'color-wand-outline',
  Repairs: 'hammer-outline',
  Transport: 'bus-outline',
  Other: 'ellipsis-horizontal',
};

export function ListingPhoto({
  url,
  category,
  style,
}: {
  url?: string | null;
  category?: string | null;
  style?: StyleProp<ViewStyle>;
}) {
  const uri = mediaUrl(url);
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={style as StyleProp<ImageStyle>}
        contentFit="cover"
        recyclingKey={uri}
        cachePolicy="memory-disk"
      />
    );
  }
  return (
    <View style={[styles.placeholder, style]}>
      <Ionicons name={ICONS[category || ''] || 'grid-outline'} size={28} color={color.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#f3e8df',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

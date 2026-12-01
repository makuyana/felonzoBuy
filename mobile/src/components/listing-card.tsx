import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Price } from '@/components/ui';
import { mediaUrl } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

export type ListingCardItem = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
  price_unit?: string | null;
  cover?: string | null;
  images?: { url: string }[];
  seller_verified?: boolean;
};

export function ListingCard({
  item,
  onPress,
  showNew = false,
}: {
  item: ListingCardItem;
  onPress: () => void;
  showNew?: boolean;
}) {
  const { width } = useWindowDimensions();
  const cardWidth = (width - 24 * 2 - 12) / 2;
  const photo = item.cover || item.images?.[0]?.url;
  const uri = mediaUrl(photo);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        pressed && styles.pressed,
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={styles.photo}
          contentFit="cover"
          recyclingKey={uri}
        />
      ) : (
        <View style={styles.photo} />
      )}
      <View style={styles.tag}>
        <Text style={styles.category}>{item.category}</Text>
        <Price value={item.price} unit={item.price_unit} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={18} color={color.muted} />
          <Text style={styles.location} numberOfLines={1}>
            {item.location}
          </Text>
          {showNew ? <Text style={styles.fresh}>New</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.hairline,
    overflow: 'hidden',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  photo: {
    width: '100%',
    height: 168,
    backgroundColor: color.raised,
  },
  tag: {
    backgroundColor: color.raised,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 4,
  },
  category: {
    fontFamily: font.regular,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
  },
  info: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
  title: {
    fontFamily: font.medium,
    fontSize: 14,
    lineHeight: 18,
    color: color.ink,
    fontWeight: '500',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  location: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  fresh: {
    fontFamily: font.regular,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
  },
});

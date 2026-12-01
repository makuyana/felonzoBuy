import { StyleSheet, View, ViewStyle } from 'react-native';

import { color, radius } from '@/constants/brand';

export function Skeleton({ style }: { style?: ViewStyle }) {
  return <View style={[styles.block, style]} />;
}

export function CardSkeleton({ width }: { width: number }) {
  return (
    <View style={{ width, gap: 8 }}>
      <Skeleton style={{ width, height: 168, borderRadius: radius.card }} />
      <Skeleton style={{ width: width * 0.4, height: 12 }} />
      <Skeleton style={{ width: width * 0.7, height: 16 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: color.raised,
    borderRadius: 8,
    height: 14,
  },
});

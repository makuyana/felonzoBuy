import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { color } from '@/constants/brand';

export function isVerified(person?: { verified?: boolean; phone_verified_at?: string | null; verification_status?: string | null } | null) {
  if (!person) return false;
  return Boolean(person.verified || person.phone_verified_at || person.verification_status === 'verified');
}

export function VerifiedMark({ size = 16 }: { size?: number }) {
  return (
    <View style={[styles.mark, { width: size, height: size, borderRadius: size / 2 }]}>
      <Ionicons name="checkmark" size={Math.round(size * 0.7)} color={color.onAccent} />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

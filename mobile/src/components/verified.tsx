import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { color } from '@/constants/brand';

export function isVerified(person?: {
  verified?: boolean;
  id_review_status?: string | null;
  face_match_status?: string | null;
} | null) {
  if (!person) return false;
  if (person.id_review_status || person.face_match_status) {
    return person.id_review_status === 'approved' && person.face_match_status === 'passed';
  }
  return Boolean(person.verified);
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

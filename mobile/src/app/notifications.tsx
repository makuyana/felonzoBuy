import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font } from '@/constants/brand';

type Note = { id: number; title: string; body?: string | null; href?: string | null; read_at?: string | null; created_at: string };

export default function NotificationsScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [items, setItems] = useState<Note[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/notifications`, { headers: authHeaders(token) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError('Could not load notifications');
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setError('');
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const open = async (note: Note) => {
    if (token) {
      await fetch(`${API_URL}/notifications/read`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ id: note.id }),
      }).catch(() => {});
    }
    if (note.href) router.push(note.href as never);
  };

  if (!ready) return <Screen />;
  if (!user) return <SignInGate title="Sign in to see notifications" body="Saves, messages, offers and orders land here." />;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={styles.title}>Notifications</Text>
        {error ? (
          <Pressable onPress={load} hitSlop={8}>
            <Text style={styles.error}>{error}. Try again</Text>
          </Pressable>
        ) : null}
        {items.length === 0 && !error ? (
          <EmptyPanel title="Nothing new" body="Saves, messages, offers and order updates show up here." />
        ) : (
          items.map((note) => (
            <Pressable key={note.id} onPress={() => open(note)} style={styles.row}>
              <View style={[styles.pip, !note.read_at && styles.pipOn]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{note.title}</Text>
                {note.body ? <Text style={styles.bodyText}>{note.body}</Text> : null}
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 12 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, color: color.ink, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.hairline },
  pip: { width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: color.hairline },
  pipOn: { backgroundColor: color.accent },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative },
  name: { fontFamily: font.medium, fontSize: 15, color: color.ink, fontWeight: '500' },
  bodyText: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.secondary, marginTop: 2 },
});

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { API_URL, authHeaders } from '@/constants/api';
import { color, font, radius } from '@/constants/brand';

type Message = {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
};

export default function ConversationScreen() {
  const { id, name, listing } = useLocalSearchParams<{ id: string; name?: string; listing?: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setError('');
      const response = await fetch(`${API_URL}/conversations/${id}/messages`, {
        headers: authHeaders(token),
      });
      const data = await response.json().catch(() => []);
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load this conversation');
        return;
      }
      setMessages(Array.isArray(data) ? data : []);
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [id, token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const send = async () => {
    const content = draft.trim();
    if (!content || !token) return;
    setSending(true);
    try {
      const response = await fetch(`${API_URL}/messages`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ conversation_id: Number(id), content }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not send that message');
        return;
      }
      setDraft('');
      setMessages((current) => [...current, data]);
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    } finally {
      setSending(false);
    }
  };

  if (!ready) return <Screen />;
  if (!user) {
    return <SignInGate title="Sign in to read messages" body="This conversation belongs to an account." />;
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/inbox'))} />
          <Text style={styles.title}>{name || 'Messages'}</Text>
          {listing ? <Text style={styles.listing}>{listing}</Text> : null}
        </View>
        <ScrollView contentContainerStyle={styles.thread}>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {messages.length === 0 && !error ? (
            <Text style={styles.empty}>No messages yet</Text>
          ) : null}
          {messages.map((message) => {
            const mine = Number(message.sender_id) === Number(user.id);
            return (
              <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={styles.bubbleText}>{message.content}</Text>
              </View>
            );
          })}
        </ScrollView>
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={color.muted}
          />
          <Pressable onPress={send} disabled={sending || !draft.trim()} accessibilityRole="button">
            <Text style={styles.send}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.hairline,
    gap: 4,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
    marginTop: 8,
  },
  listing: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  thread: {
    padding: 24,
    gap: 8,
    flexGrow: 1,
  },
  empty: {
    fontFamily: font.regular,
    fontSize: 14,
    color: color.secondary,
  },
  error: {
    fontFamily: font.regular,
    fontSize: 14,
    color: color.negative,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.card,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: color.raised,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.hairline,
  },
  bubbleText: {
    fontFamily: font.regular,
    fontSize: 15,
    lineHeight: 22,
    color: color.ink,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: color.hairline,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: radius.control,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    paddingHorizontal: 12,
    fontFamily: font.regular,
    fontSize: 15,
    color: color.ink,
  },
  send: {
    fontFamily: font.medium,
    fontSize: 15,
    color: color.accent,
    fontWeight: '500',
  },
});

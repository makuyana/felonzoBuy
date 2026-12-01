import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';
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

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { SignInGate } from '@/components/sign-in-gate';
import { BackLink, Screen } from '@/components/ui';
import { API_URL, authHeaders, mediaUrl } from '@/constants/api';
import { color, font, formatRand, radius } from '@/constants/brand';

type Message = {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
};

type Thread = {
  messages: Message[];
  other_user: { id: number; first_name: string; last_name: string; avatar_url?: string | null } | null;
  listing: { id: number; title: string; price: number | string; price_unit?: string | null; image?: string | null } | null;
};

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
}

export default function ConversationScreen() {
  const params = useLocalSearchParams<{ id: string; name?: string; listing?: string }>();
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const [thread, setThread] = useState<Thread>({ messages: [], other_user: null, listing: null });
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const scroller = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/conversations/${params.id}/messages`, {
        headers: authHeaders(token),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not load this conversation');
        return;
      }
      setError('');
      setThread({
        messages: Array.isArray(data.messages) ? data.messages : [],
        other_user: data.other_user || null,
        listing: data.listing || null,
      });
    } catch {
      setError(`The server can't be reached at ${API_URL}`);
    }
  }, [params.id, token]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    scroller.current?.scrollToEnd({ animated: true });
  }, [thread.messages.length]);

  const send = async () => {
    const content = draft.trim();
    if (!content || !token) return;
    setSending(true);
    try {
      const response = await fetch(`${API_URL}/messages`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ conversation_id: Number(params.id), content }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Could not send that message');
        return;
      }
      setDraft('');
      setThread((current) => ({ ...current, messages: [...current.messages, data] }));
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

  const otherName = thread.other_user
    ? `${thread.other_user.first_name} ${thread.other_user.last_name}`
    : params.name || 'Messages';
  const price = thread.listing
    ? thread.listing.price_unit === 'from'
      ? `From ${formatRand(thread.listing.price)}`
      : thread.listing.price_unit === 'hour'
        ? `${formatRand(thread.listing.price)} / hour`
        : formatRand(thread.listing.price)
    : '';

  let lastDay = '';

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <View style={styles.header}>
          <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/inbox'))} />
          <Pressable
            style={styles.person}
            onPress={() => thread.other_user && router.push(`/users/${thread.other_user.id}`)}
          >
            <Avatar name={otherName} url={thread.other_user?.avatar_url} size={40} />
            <View>
              <Text style={styles.name}>{otherName}</Text>
              <Text style={styles.subtle}>Profile</Text>
            </View>
          </Pressable>
          {thread.listing ? (
            <Pressable style={styles.context} onPress={() => router.push(`/listing/${thread.listing?.id}`)}>
              {thread.listing.image ? (
                <Image source={{ uri: mediaUrl(thread.listing.image) }} style={styles.contextPhoto} contentFit="cover" />
              ) : (
                <View style={styles.contextPhoto} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.contextTitle} numberOfLines={1}>{thread.listing.title || params.listing}</Text>
                <Text style={styles.contextPrice}>{price}</Text>
              </View>
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          ref={scroller}
          contentContainerStyle={styles.thread}
          onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
        >
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {thread.messages.length === 0 && !error ? <Text style={styles.empty}>No messages yet</Text> : null}
          {thread.messages.map((message) => {
            const day = dayLabel(message.created_at);
            const showDay = day !== lastDay;
            lastDay = day;
            const mine = Number(message.sender_id) === Number(user.id);
            return (
              <View key={message.id}>
                {showDay ? <Text style={styles.day}>{day}</Text> : null}
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text style={[styles.bubbleText, mine && styles.mineText]}>{message.content}</Text>
                </View>
                <Text style={[styles.time, mine ? styles.timeMine : styles.timeTheirs]}>{timeLabel(message.created_at)}</Text>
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
          <Pressable style={styles.send} onPress={send} disabled={sending || !draft.trim()} accessibilityRole="button">
            <Text style={styles.sendText}>Send</Text>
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
    gap: 12,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: color.ink, fontWeight: '500' },
  subtle: { fontFamily: font.regular, fontSize: 12, lineHeight: 16, color: color.muted },
  context: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    padding: 8,
    borderRadius: radius.card,
    backgroundColor: color.raised,
  },
  contextPhoto: { width: 48, height: 48, borderRadius: 8, backgroundColor: color.card },
  contextTitle: { fontFamily: font.medium, fontSize: 14, color: color.ink, fontWeight: '500' },
  contextPrice: { fontFamily: font.display, fontSize: 16, color: color.ink, marginTop: 2 },
  thread: { padding: 16, gap: 4, flexGrow: 1 },
  empty: { fontFamily: font.regular, fontSize: 14, color: color.secondary },
  error: { fontFamily: font.regular, fontSize: 14, color: color.negative },
  day: {
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
    fontFamily: font.regular,
    fontSize: 12,
    color: color.muted,
  },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  mine: { alignSelf: 'flex-end', backgroundColor: color.accent },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.raised },
  bubbleText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.ink },
  mineText: { color: color.onAccent },
  time: { fontFamily: font.mono, fontSize: 12, lineHeight: 16, color: color.muted, marginBottom: 4 },
  timeMine: { alignSelf: 'flex-end' },
  timeTheirs: { alignSelf: 'flex-start' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: color.hairline,
    backgroundColor: color.bg,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    backgroundColor: color.raised,
    borderWidth: 1,
    borderColor: color.hairline,
    paddingHorizontal: 12,
    fontFamily: font.regular,
    fontSize: 15,
    color: color.ink,
  },
  send: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { fontFamily: font.medium, fontSize: 15, color: color.onAccent, fontWeight: '500' },
});

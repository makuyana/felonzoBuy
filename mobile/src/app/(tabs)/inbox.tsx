import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Avatar } from '@/components/avatar';
import { VerifiedMark } from '@/components/verified';
import { EmptyPanel, SignInGate } from '@/components/sign-in-gate';
import { API_URL, authHeaders } from '@/constants/api';
import { PrimaryButton, Screen } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';
import { isFresh, readCache, writeCache } from '@/lib/cache';
import { Skeleton } from '@/components/skeleton';

type Conversation = {
  id: number;
  listing_id: number;
  buyer_id: number;
  seller_id: number;
  created_at: string;
  listing_title: string;
  other_user_name: string;
  other_user_id?: number;
  other_avatar_url?: string | null;
  other_verified?: boolean;
  listing_image?: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count?: number;
};

export default function InboxScreen() {
  const router = useRouter();
  const { user, token, ready } = useAuth();

  const cacheKey = `inbox:${user?.id || 'guest'}`;
  const cachedInbox = readCache<Conversation[]>(cacheKey);
  const [conversations, setConversations] = useState<Conversation[]>(cachedInbox || []);
  const [loading, setLoading] = useState(!cachedInbox);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchConversations = useCallback(async (force = false) => {
    const key = `inbox:${user?.id || 'guest'}`;
    if (!force && isFresh(key, 2500)) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setError('');

      if (!token) {
        setConversations([]);
        return;
      }

      const response = await fetch(`${API_URL}/conversations`, {
        method: 'GET',
        headers: authHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Unable to load conversations (${response.status}).`);
      }

      const data: Conversation[] = await response.json();
      const rows = Array.isArray(data) ? data : [];
      writeCache(key, rows);
      setConversations(rows);
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError(
        'Could not load your messages. Check your connection and try again.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchConversations(true);
      const timer = setInterval(() => {
        fetchConversations(true);
      }, 3000);
      return () => clearInterval(timer);
    }, [fetchConversations]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchConversations(true);
  };

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '';

    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) return '';

    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) {
      return date.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
  };

  const openConversation = (chat: Conversation) => {
    router.push(
      `/conversations/${chat.id}?name=${encodeURIComponent(chat.other_user_name)}&listing=${encodeURIComponent(chat.listing_title)}`,
    );
  };

  if (!ready) return <Screen />;
  if (!user) {
    return (
      <SignInGate
        title="Sign in to read messages"
        body="Conversations about a listing stay with your account."
      />
    );
  }

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Text style={styles.title}>Messages</Text>

        {loading && conversations.length === 0 ? (
          <View style={styles.loading}>
            <Skeleton style={{ width: '100%', height: 64, borderRadius: 12 }} />
            <Skeleton style={{ width: '100%', height: 64, borderRadius: 12 }} />
          </View>
        ) : error ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Unable to load messages</Text>
            <Text style={styles.emptyBody}>{error}</Text>
            <PrimaryButton
              label="Try again"
              onPress={() => {
                setLoading(true);
                fetchConversations(true);
              }}
            />
          </View>
        ) : conversations.length === 0 ? (
          <EmptyPanel title="No messages yet" body="Start a conversation from a listing." />
        ) : (
          <View style={styles.list}>
            {conversations.map((chat, index) => (
              <Pressable
                key={chat.id}
                style={({ pressed }) => [
                  styles.row,
                  index < conversations.length - 1 && styles.rowBorder,
                  pressed && styles.pressed,
                ]}
                onPress={() => openConversation(chat)}
              >
                <Avatar name={chat.other_user_name || '?'} url={chat.other_avatar_url} size={48} />
                <View style={styles.chatInfo}>
                  <View style={styles.topRow}>
                    <View style={styles.nameLine}>
                      <Text style={styles.name} numberOfLines={1}>
                        {chat.other_user_name || 'Marketplace user'}
                      </Text>
                      {chat.other_verified ? <VerifiedMark size={14} /> : null}
                    </View>
                    <Text style={styles.time}>{formatTime(chat.last_message_at)}</Text>
                  </View>
                  <View style={styles.previewRow}>
                    <Text style={styles.last} numberOfLines={1}>
                      {chat.last_message || 'No messages yet'}
                    </Text>
                    {chat.unread_count ? (
                      <View style={styles.unread}>
                        <Text style={styles.unreadText}>{chat.unread_count > 9 ? '9+' : chat.unread_count}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  title: {
    fontFamily: font.display,
    fontSize: 28,
    lineHeight: 32,
    color: color.ink,
    fontWeight: '500',
    marginBottom: 16,
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    marginTop: 32,
  },
  status: {
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 20,
    color: color.secondary,
  },
  empty: {
    marginTop: 24,
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  emptyTitle: {
    fontFamily: font.medium,
    fontSize: 15,
    lineHeight: 20,
    color: color.ink,
    fontWeight: '500',
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  list: {
    backgroundColor: color.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.hairline,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: color.hairline,
  },
  pressed: {
    backgroundColor: color.raised,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: color.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: font.medium,
    fontSize: 16,
    lineHeight: 20,
    color: color.ink,
    fontWeight: '500',
  },
  chatInfo: {
    flex: 1,
    gap: 2,
  },
  nameLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 15,
    lineHeight: 20,
    color: color.ink,
    fontWeight: '500',
  },
  time: {
    fontFamily: font.mono,
    fontSize: 12,
    lineHeight: 16,
    color: color.muted,
    fontVariant: ['tabular-nums'],
  },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  last: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 14,
    lineHeight: 18,
    color: color.secondary,
  },
  unread: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: { fontFamily: font.medium, fontSize: 11, color: color.onAccent, fontWeight: '500' },
});

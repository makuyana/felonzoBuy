import { useRouter, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton, Screen } from '@/components/ui';
import { color, font, radius } from '@/constants/brand';

type Conversation = {
  id: number;
  listing_id: number;
  buyer_id: number;
  seller_id: number;
  created_at: string;
  listing_title: string;
  other_user_name: string;
  last_message: string | null;
  last_message_at: string | null;
};

export default function InboxScreen() {
  const router = useRouter();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const API_URL =
    Platform.OS === 'web'
      ? 'http://localhost:3000'
      : 'http://192.168.43.173:3000';

  const fetchConversations = useCallback(async () => {
    try {
      setError('');

      const token =
        Platform.OS === 'web'
          ? null
          : await SecureStore.getItemAsync('token');

      if (Platform.OS !== 'web' && !token) {
        setConversations([]);
        setError('Please log in to view your messages.');
        return;
      }

      const response = await fetch(`${API_URL}/conversations`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!response.ok) {
        throw new Error(`Unable to load conversations (${response.status}).`);
      }

      const data: Conversation[] = await response.json();

      setConversations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError(
        'Could not load your messages. Check your connection and try again.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [API_URL]);

  useFocusEffect(
    useCallback(() => {
      fetchConversations();
    }, [fetchConversations]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchConversations();
  };

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '';

    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
    });
  };

  const openConversation = (_conversationId: number) => {
    router.push({
      pathname: '/conversation/[id]' as never,
      params: { id: '123' },
    });
  };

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

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={color.muted} />
            <Text style={styles.status}>Loading messages</Text>
          </View>
        ) : error ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Unable to load messages</Text>
            <Text style={styles.emptyBody}>{error}</Text>
            <PrimaryButton
              label="Try again"
              onPress={() => {
                setLoading(true);
                fetchConversations();
              }}
            />
          </View>
        ) : conversations.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No messages yet</Text>
            <Text style={styles.emptyBody}>
              Start a conversation from a listing
            </Text>
          </View>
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
                onPress={() => openConversation(chat.id)}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarLetter}>
                    {(chat.other_user_name || '?').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.chatInfo}>
                  <View style={styles.topRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {chat.other_user_name || 'Marketplace user'}
                    </Text>
                    <Text style={styles.time}>{formatTime(chat.last_message_at)}</Text>
                  </View>
                  <Text style={styles.listing} numberOfLines={1}>
                    Re: {chat.listing_title || 'Marketplace listing'}
                  </Text>
                  <Text style={styles.last} numberOfLines={1}>
                    {chat.last_message || 'No messages yet'}
                  </Text>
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
  listing: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.secondary,
  },
  last: {
    fontFamily: font.regular,
    fontSize: 13,
    lineHeight: 18,
    color: color.muted,
  },
});

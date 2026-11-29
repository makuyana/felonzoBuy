import { useCallback, useEffect, useState } from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';

import { router } from 'expo-router';

import { useRouter, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { ThemedView } from '@/components/themed-view';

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

  // Use localhost for web and your computer's LAN IP for a physical phone.
  const API_URL =
    Platform.OS === 'web'
      ? 'http://localhost:3000'
      : 'http://192.168.43.173:3000';

  // Fetch the conversations belonging to the logged-in user.
  const fetchConversations = useCallback(async () => {
    try {
      setError('');

      const token =
        Platform.OS === 'web'
          ? null
          : await SecureStore.getItemAsync('token');

      // If you also store your token on web, replace this with
      // your web-compatible token retrieval method.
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

  // Load messages when the screen opens and whenever it regains focus.
  useFocusEffect(
    useCallback(() => {
      fetchConversations();
    }, [fetchConversations]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchConversations();
  };

  // Format the date of the most recent message.
  const formatTime = (isoString: string | null) => {
    if (!isoString) return '';

    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
    });
  };

  // Open the selected conversation.
  const openConversation = (conversationId: number) => {
        router.push({
    pathname: '/conversation/[id]',
    params: { id: '123' },
  });};

  // const openConversation = (conversationId: number) => {
  //   router.push(`/conversation/${conversationId}`);
  // };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        <Text style={styles.title}>Messages</Text>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3f9642" />
            <Text style={styles.loadingText}>Loading messages...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>⚠️</Text>
            <Text style={styles.emptyTitle}>Unable to load messages</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => {
                setLoading(true);
                fetchConversations();
              }}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : conversations.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={styles.emptyTitle}>No messages yet</Text>
            <Text style={styles.emptySubtitle}>
              Start a conversation from a listing to see it here.
            </Text>
          </View>
        ) : (
          conversations.map((chat) => (
            <Pressable
              key={chat.id}
              style={({ pressed }) => [
                styles.chatRow,
                pressed && styles.chatRowPressed,
              ]}
              onPress={() => openConversation(chat.id)}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarLetter}>
                  {(chat.other_user_name || '?')
                    .charAt(0)
                    .toUpperCase()}
                </Text>
              </View>

              <View style={styles.chatInfo}>
                <View style={styles.chatTopRow}>
                  <Text style={styles.chatName} numberOfLines={1}>
                    {chat.other_user_name || 'Marketplace user'}
                  </Text>

                  <Text style={styles.chatTime}>
                    {formatTime(chat.last_message_at)}
                  </Text>
                </View>

                <Text style={styles.chatListing} numberOfLines={1}>
                  Re: {chat.listing_title || 'Marketplace listing'}
                </Text>

                <Text style={styles.chatLastMessage} numberOfLines={1}>
                  {chat.last_message || 'No messages yet'}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 55,
    paddingBottom: 30,
    flexGrow: 1,
  },

  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111111',
    marginBottom: 18,
  },

  loadingContainer: {
    alignItems: 'center',
    marginTop: 40,
  },

  loadingText: {
    textAlign: 'center',
    marginTop: 12,
    color: '#777777',
    fontSize: 14,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
    backgroundColor: '#fafafa',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#e5e5e5',
  },

  emptyIcon: {
    fontSize: 36,
    marginBottom: 10,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444444',
    textAlign: 'center',
  },

  emptySubtitle: {
    fontSize: 12,
    color: '#777777',
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },

  retryButton: {
    backgroundColor: '#3f9642',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 18,
  },

  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },

  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eeeeee',
  },

  chatRowPressed: {
    opacity: 0.7,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0eee0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  avatarLetter: {
    fontSize: 18,
    fontWeight: '600',
    color: '#3f9642',
  },

  chatInfo: {
    flex: 1,
  },

  chatTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },

  chatName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111111',
    flex: 1,
    marginRight: 8,
  },

  chatTime: {
    fontSize: 12,
    color: '#888888',
  },

  chatListing: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
  },

  chatLastMessage: {
    fontSize: 13,
    color: '#555555',
  },
});


import { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
} from 'react-native';

import { ThemedView } from '@/components/themed-view';

import { Platform } from 'react-native';
import { useRouter } from 'expo-router';


const CATEGORIES = [
  { name: 'All', icon: '✨' },
  { name: 'Cars', icon: '🚗' },
  { name: 'Tech', icon: '📱' },
  { name: 'Home', icon: '🏠' },
  { name: 'Fashion', icon: '👕' },
  { name: 'Sports', icon: '⚽' },
  { name: 'Books', icon: '📚' },
];

type Listing = {
  id: number | string;
  title: string;
  category: string;
  price: number | string;
  location: string;
};

export default function HomeScreen() {
  const router = useRouter(); // ← ADDED

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const API_URL = Platform.OS === 'web' 
  ? 'http://localhost:3000' 
  : 'http://192.168.1.105:3000';

  const fetchListings = async () => {
    try {
      const response = await fetch(`${API_URL}/listings`);

      if (!response.ok) {
        throw new Error(
          `Server error: ${response.status}`
        );
      }

      const data: Listing[] = await response.json();

      setListings(data);
    } catch (error) {
      console.error('Error fetching listings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, []);

  return (
    <ThemedView style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <View style={styles.logoBox}>
            <Text style={styles.logoLetter}>F</Text>
          </View>

          <Text style={styles.logoText}>
            Felonzo
            <Text style={styles.logoGreen}>Buy</Text>
          </Text>
        </View>

        <Pressable style={styles.profileButton}>
          <Text style={styles.profileIcon}>👤</Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* SEARCH */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search marketplace..."
            placeholderTextColor="#888"
          />
        </View>

        {/* CATEGORIES */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Categories
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.map((category) => (
              <Pressable
                key={category.name}
                style={[
                  styles.categoryButton,
                  category.name === 'All' &&
                    styles.categoryActive,
                ]}
              >
                <Text style={styles.categoryIcon}>
                  {category.icon}
                </Text>

                <Text
                  style={[
                    styles.categoryText,
                    category.name === 'All' &&
                      styles.categoryTextActive,
                  ]}
                >
                  {category.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* RECENTLY LISTED HEADER */}
        <View style={styles.listingHeader}>
          <Text style={styles.sectionTitle}>
            Recently listed
          </Text>

          <Pressable>
            <Text style={styles.seeAll}>
              See all
            </Text>
          </Pressable>
        </View>

        {/* LISTINGS */}
        {loading ? (
          <Text style={styles.loadingText}>
            Loading listings...
          </Text>
        ) : listings.length === 0 ? (
          <Text style={styles.loadingText}>
            No listings found.
          </Text>
        ) : (
          <View style={styles.listingsGrid}>
            {listings.map((item) => (
              <Pressable
                key={item.id}
                style={styles.listingCard}
                onPress={() => router.push(`/listing/${item.id}`)}
              >

                {/* IMAGE PLACEHOLDER */}
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.imageIcon}>
                    📦
                  </Text>

                  <View style={styles.categoryBadge}>
                    <Text
                      style={styles.categoryBadgeText}
                    >
                      {item.category}
                    </Text>
                  </View>
                </View>

                {/* LISTING INFORMATION */}
                <View style={styles.listingInfo}>

                  <Text style={styles.price}>
                    R
                    {Number(item.price).toLocaleString()}
                  </Text>

                  <Text
                    style={styles.listingTitle}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>

                  <View style={styles.listingBottom}>
                    <Text
                      style={styles.location}
                      numberOfLines={1}
                    >
                      📍 {item.location}
                    </Text>

                    <Text style={styles.date}>
                      New
                    </Text>
                  </View>

                </View>

              </Pressable>
            ))}
          </View>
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
    paddingBottom: 30,
  },

  /* HEADER */

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 55,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
  },

  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#3f9642',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },

  logoLetter: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
  },

  logoText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111111',
  },

  logoGreen: {
    color: '#3f9642',
  },

  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },

  profileIcon: {
    fontSize: 19,
  },

  /* SEARCH */

  searchContainer: {
    height: 50,
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: 18,
    marginBottom: 22,
  },

  searchIcon: {
    fontSize: 25,
    color: '#888',
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#222',
  },

  /* CATEGORIES */

  section: {
    marginBottom: 22,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111111',
    marginBottom: 12,
  },

  categoryScroll: {
    paddingRight: 10,
  },

  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7f7f7',
    borderWidth: 1,
    borderColor: '#e4e4e4',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 18,
    marginRight: 10,
  },

  categoryActive: {
    backgroundColor: '#3f9642',
    borderColor: '#3f9642',
  },

  categoryIcon: {
    fontSize: 16,
    marginRight: 6,
  },

  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#444',
  },

  categoryTextActive: {
    color: '#ffffff',
  },

  /* LISTING HEADER */

  listingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },

  seeAll: {
    color: '#3f9642',
    fontSize: 14,
    fontWeight: '600',
  },

  loadingText: {
    textAlign: 'center',
    marginTop: 30,
    color: '#777777',
    fontSize: 14,
  },

  /* LISTINGS */

  listingsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  listingCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eeeeee',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },

  imagePlaceholder: {
    height: 155,
    backgroundColor: '#eeeeee',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  imageIcon: {
    fontSize: 40,
  },

  categoryBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },

  categoryBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },

  listingInfo: {
    padding: 10,
  },

  price: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111111',
  },

  listingTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#444444',
    marginTop: 3,
  },

  listingBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 9,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f1f1',
  },

  location: {
    flex: 1,
    fontSize: 10,
    color: '#777777',
    marginRight: 4,
  },

  date: {
    fontSize: 9,
    color: '#999999',
  },
});
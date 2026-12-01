import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { ComponentProps } from 'react';
import { ColorValue, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font } from '@/constants/brand';

type IconName = ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, tint }: { name: IconName; tint: ColorValue }) {
  return (
    <View style={styles.slot}>
      <Ionicons name={name} size={18} color={tint} />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: 8,
          paddingBottom: 8 + insets.bottom,
          backgroundColor: color.bg,
          borderTopWidth: 1,
          borderTopColor: color.hairline,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontFamily: font.regular,
          fontSize: 12,
          lineHeight: 16,
          fontWeight: '400',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color: tint }) => <TabIcon name="home-outline" tint={tint} />,
        }}
      />
      <Tabs.Screen
        name="browse"
        options={{
          title: 'Browse',
          tabBarIcon: ({ color: tint }) => <TabIcon name="layers-outline" tint={tint} />,
        }}
      />
      <Tabs.Screen
        name="sell"
        options={{
          title: 'Sell',
          tabBarIcon: () => (
            <View style={styles.sell}>
              <Ionicons name="add" size={18} color={color.onAccent} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Inbox',
          tabBarIcon: ({ color: tint }) => <TabIcon name="chatbubble-outline" tint={tint} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'You',
          tabBarIcon: ({ color: tint }) => <TabIcon name="person-outline" tint={tint} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    width: 28,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sell: {
    width: 28,
    height: 24,
    borderRadius: 6,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

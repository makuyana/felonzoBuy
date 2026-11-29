```tsx
import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';

const GREEN = '#3f9642';
const DARK = '#202820';
const GREY = '#777777';
const LIGHT_GREY = '#f4f6f4';
const BORDER = '#e7eae7';

export default function ProfileScreen() {
  const [isLoggedIn] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              <Text style={styles.logoF}>F</Text> FelonzoBuy
            </Text>
            <Text style={styles.headerSubtitle}>
              Your account, your marketplace.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => alert('Settings coming soon')}
          >
            <Text style={styles.settingsIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {isLoggedIn ? 'U' : '?'}
            </Text>
          </View>

          <Text style={styles.profileName}>
            {isLoggedIn ? 'Your Name' : 'Welcome to FelonzoBuy'}
          </Text>

          <Text style={styles.profileDescription}>
            {isLoggedIn
              ? 'Manage your profile and marketplace activity.'
              : 'Sign in to buy, sell and find trusted service providers.'}
          </Text>

          {!isLoggedIn && (
            <View style={styles.authButtons}>
              <TouchableOpacity
                style={styles.loginButton}
                onPress={() => alert('Connect your login screen here')}
              >
                <Text style={styles.loginButtonText}>Log in</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.registerButton}
                onPress={() => alert('Connect your registration screen here')}
              >
                <Text style={styles.registerButtonText}>Create account</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.verificationNotice}>
            <Text style={styles.verificationIcon}>🛡️</Text>
            <View style={styles.verificationTextContainer}>
              <Text style={styles.verificationTitle}>
                Your safety matters
              </Text>
              <Text style={styles.verificationDescription}>
                Verification features will help build trust between buyers,
                sellers and contractors.
              </Text>
            </View>
          </View>
        </View>

        {/* Marketplace activity */}
        <Text style={styles.sectionTitle}>My activity</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="📦"
            title="My listings"
            subtitle="Manage products and services you advertise"
            onPress={() => alert('My listings coming soon')}
          />

          <MenuItem
            icon="🛒"
            title="My purchases"
            subtitle="View your orders and purchases"
            onPress={() => alert('My purchases coming soon')}
          />

          <MenuItem
            icon="🔧"
            title="My services"
            subtitle="Manage your contractor services"
            onPress={() => alert('My services coming soon')}
          />

          <MenuItem
            icon="❤️"
            title="Saved items"
            subtitle="Products and services you like"
            onPress={() => alert('Saved items coming soon')}
            last
          />
        </View>

        {/* Account and safety */}
        <Text style={styles.sectionTitle}>Account and safety</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="👤"
            title="Personal information"
            subtitle="Manage your name, email and phone number"
            onPress={() => alert('Personal information coming soon')}
          />

          <MenuItem
            icon="✅"
            title="Identity verification"
            subtitle="Build trust with other marketplace users"
            onPress={() => alert('Identity verification coming soon')}
          />

          <MenuItem
            icon="🔒"
            title="Security and privacy"
            subtitle="Manage your account security"
            onPress={() => alert('Security settings coming soon')}
          />

          <MenuItem
            icon="🚨"
            title="Report a problem"
            subtitle="Report suspicious activity or a scam"
            onPress={() => alert('Reporting system coming soon')}
            last
          />
        </View>

        {/* Help */}
        <Text style={styles.sectionTitle}>Help and support</Text>

        <View style={styles.menuCard}>
          <MenuItem
            icon="❓"
            title="Help centre"
            subtitle="Get help using FelonzoBuy"
            onPress={() => alert('Help centre coming soon')}
          />

          <MenuItem
            icon="📄"
            title="Terms and policies"
            subtitle="Read our marketplace rules"
            onPress={() => alert('Terms and policies coming soon')}
            last
          />
        </View>

        <Text style={styles.footer}>
          FelonzoBuy · A safer way to buy, sell and find services.
        </Text>

        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

type MenuItemProps = {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  last?: boolean;
};

function MenuItem({
  icon,
  title,
  subtitle,
  onPress,
  last = false,
}: MenuItemProps) {
  return (
    <TouchableOpacity
      style={[styles.menuItem, !last && styles.menuItemBorder]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.menuIconContainer}>
        <Text style={styles.menuIcon}>{icon}</Text>
      </View>

      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>

      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  container: {
    flex: 1,
    paddingHorizontal: 18,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 18,
    paddingBottom: 22,
  },

  logo: {
    fontSize: 23,
    fontWeight: '800',
    color: DARK,
  },

  logoF: {
    color: GREEN,
  },

  headerSubtitle: {
    fontSize: 12,
    color: GREY,
    marginTop: 5,
  },

  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: LIGHT_GREY,
    alignItems: 'center',
    justifyContent: 'center',
  },

  settingsIcon: {
    fontSize: 22,
    color: DARK,
  },

  profileCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 26,
  },

  avatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#e6f3e6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  avatarText: {
    fontSize: 30,
    fontWeight: '800',
    color: GREEN,
  },

  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: DARK,
    textAlign: 'center',
  },

  profileDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: GREY,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },

  authButtons: {
    width: '100%',
    gap: 10,
  },

  loginButton: {
    backgroundColor: GREEN,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },

  loginButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },

  registerButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: GREEN,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },

  registerButtonText: {
    color: GREEN,
    fontSize: 15,
    fontWeight: '700',
  },

  verificationNotice: {
    flexDirection: 'row',
    backgroundColor: '#f0f8f0',
    borderRadius: 12,
    padding: 13,
    marginTop: 20,
    width: '100%',
    alignItems: 'flex-start',
  },

  verificationIcon: {
    fontSize: 23,
    marginRight: 10,
  },

  verificationTextContainer: {
    flex: 1,
  },

  verificationTitle: {
    color: DARK,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },

  verificationDescription: {
    color: GREY,
    fontSize: 12,
    lineHeight: 18,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: DARK,
    marginBottom: 12,
  },

  menuCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    marginBottom: 25,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 12,
  },

  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
  },

  menuIconContainer: {
    width: 42,
    height: 42,
    backgroundColor: LIGHT_GREY,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  menuIcon: {
    fontSize: 19,
  },

  menuTextContainer: {
    flex: 1,
  },

  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DARK,
  },

  menuSubtitle: {
    fontSize: 11,
    lineHeight: 16,
    color: GREY,
    marginTop: 4,
  },

  chevron: {
    fontSize: 25,
    color: '#a0a0a0',
    marginLeft: 2,
  },

  footer: {
    textAlign: 'center',
    color: GREY,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },

  version: {
    textAlign: 'center',
    color: '#aaaaaa',
    fontSize: 11,
    marginTop: 8,
    marginBottom: 30,
  },
});
```

// app/auth.tsx
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MissingLinkLogo } from '../src/components/MissingLinkLogo';
import { ResponsiveContainer } from '../src/components/ResponsiveContainer';
import { ThemeToggleButton } from '../src/components/ThemeToggleButton';
import { useAuth } from '../src/context/AuthContext';
import { useWatchlist } from '../src/context/WatchlistContext';
import { useTheme } from '../src/theme/ThemeContext';
import { createTypography, FontFamily } from '../src/theme/typography';

export default function AuthScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const type = useMemo(() => createTypography(colors), [colors]);
  const {
    user,
    loading,
    isConfigured,
    error,
    signIn,
    signInWithGoogle,
    signInWithApple,
    signUp,
    signOut,
    clearError,
  } = useAuth();
  const { tickers } = useWatchlist();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [obscure, setObscure] = useState(true);

  const goHome = () => {
    router.replace('/');
  };

  const handleSubmit = async () => {
    if (!email.trim() || !password) return;
    const ok =
      tab === 'signin'
        ? await signIn(email, password)
        : await signUp(fullName, email, password);
    if (ok) {
      goHome();
    }
  };

  const handleGoogleSignIn = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      goHome();
    }
  };

  const handleAppleSignIn = async () => {
    const ok = await signInWithApple();
    if (ok) {
      goHome();
    }
  };

  const switchTab = (next: 'signin' | 'signup') => {
    clearError();
    setTab(next);
  };

  if (user) {
    const displayName = user.displayName?.trim() || 'Investor';
    const initials = displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');

    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[styles.safe, { backgroundColor: colors.background }]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <ResponsiveContainer maxWidth={520}>
            <View style={styles.topRow}>
              <Pressable onPress={goHome} style={styles.backBtn}>
                <Ionicons
                  name="chevron-back"
                  size={22}
                  color={colors.textPrimary}
                />
              </Pressable>
              <Text style={type.headlineSmall}>Account</Text>
              <ThemeToggleButton compact />
            </View>

            {/* User Profile Card */}
            <View
              style={[
                styles.profileCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: colors.accentMuted },
                ]}
              >
                <Text style={[styles.avatarText, { color: colors.accent }]}>
                  {initials || 'ML'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={type.headlineSmall}>{displayName}</Text>
                <Text style={type.bodySmall}>{user.email}</Text>
                <View
                  style={[
                    styles.syncBadge,
                    { backgroundColor: `${colors.positive}1E` },
                  ]}
                >
                  <Ionicons
                    name="cloud-done-outline"
                    size={13}
                    color={colors.positive}
                  />
                  <Text
                    style={[
                      type.labelSmall,
                      { color: colors.positive, fontSize: 11 },
                    ]}
                  >
                    Synced with Cloud Firestore
                  </Text>
                </View>
              </View>
            </View>

            {/* Watchlist & Execution Info Card */}
            <View
              style={[
                styles.brokerCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.brokerTop}>
                <View style={{ flex: 1 }}>
                  <Text style={type.headlineSmall}>Cloud Watchlist</Text>
                  <Text style={[type.bodySmall, { marginTop: 3 }]}>
                    {tickers.length} watchlisted NSE/BSE stocks synced with Cloud Firestore
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: `${colors.positive}1E` },
                  ]}
                >
                  <Text style={[type.labelSmall, { color: colors.positive }]}>
                    Active
                  </Text>
                </View>
              </View>
              <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: 12 }]}>
                Orders are launched directly on SEBI-registered brokers (Angel One, Groww, Zerodha Kite, Upstox, or Dhan) from any stock page.
              </Text>
            </View>

            <Pressable
              onPress={signOut}
              style={[
                styles.signOutBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="log-out-outline"
                size={18}
                color={colors.negative}
              />
              <Text style={[type.labelLarge, { color: colors.negative }]}>
                Sign out
              </Text>
            </Pressable>
          </ResponsiveContainer>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer maxWidth={460}>
          <View style={styles.topRow}>
            <Pressable onPress={goHome} style={styles.backBtn}>
              <Ionicons
                name="chevron-back"
                size={22}
                color={colors.textPrimary}
              />
            </Pressable>
            <ThemeToggleButton />
          </View>

          <View style={styles.hero}>
            <MissingLinkLogo size={48} />
            <Text style={[type.headlineLarge, { marginTop: 16 }]}>
              Welcome to Missing Link
            </Text>
            <Text
              style={[
                type.bodyMedium,
                {
                  color: colors.textSecondary,
                  textAlign: 'center',
                  marginTop: 8,
                },
              ]}
            >
              Indian equity research, AI insights & supply-chain nodes
            </Text>
          </View>

          {!isConfigured && (
            <View
              style={[
                styles.noticeBanner,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderHighlight,
                },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={colors.accent}
              />
              <Text style={[type.bodySmall, { flex: 1 }]}>
                Add Firebase keys in .env to enable live accounts & Firestore
                watchlist sync, or continue as Guest.
              </Text>
            </View>
          )}

          {/* Segmented Tabs */}
          <View
            style={[
              styles.segmentWrap,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() => switchTab('signin')}
              style={[
                styles.segmentBtn,
                tab === 'signin' && { backgroundColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  type.labelMedium,
                  {
                    color:
                      tab === 'signin'
                        ? isDark
                          ? '#041918'
                          : '#FFFFFF'
                        : colors.textSecondary,
                    fontFamily: FontFamily.bold,
                  },
                ]}
              >
                Sign in
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchTab('signup')}
              style={[
                styles.segmentBtn,
                tab === 'signup' && { backgroundColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  type.labelMedium,
                  {
                    color:
                      tab === 'signup'
                        ? isDark
                          ? '#041918'
                          : '#FFFFFF'
                        : colors.textSecondary,
                    fontFamily: FontFamily.bold,
                  },
                ]}
              >
                Create account
              </Text>
            </Pressable>
          </View>

          {/* Form Card */}
          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {tab === 'signup' && (
              <View
                style={[
                  styles.fieldWrap,
                  {
                    backgroundColor: colors.surfaceElevated,
                    marginBottom: 12,
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={colors.textSecondary}
                />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Full name"
                  placeholderTextColor={colors.textMuted}
                  style={[type.bodyMedium, styles.input]}
                />
              </View>
            )}

            <View
              style={[
                styles.fieldWrap,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={colors.textSecondary}
              />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[type.bodyMedium, styles.input]}
              />
            </View>

            <View
              style={[
                styles.fieldWrap,
                { backgroundColor: colors.surfaceElevated, marginTop: 12 },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.textSecondary}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={obscure}
                style={[type.bodyMedium, styles.input]}
              />
              <Pressable onPress={() => setObscure((v) => !v)}>
                <Ionicons
                  name={obscure ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            {error && (
              <Text
                style={[
                  type.bodySmall,
                  { color: colors.negative, marginTop: 10 },
                ]}
              >
                {error}
              </Text>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={[
                styles.submitBtn,
                {
                  backgroundColor: colors.accent,
                  marginTop: 20,
                  opacity: loading ? 0.7 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={isDark ? '#041918' : '#FFFFFF'} />
              ) : (
                <Text
                  style={[
                    type.labelLarge,
                    { color: isDark ? '#041918' : '#FFFFFF' },
                  ]}
                >
                  {tab === 'signin' ? 'Sign in' : 'Create account'}
                </Text>
              )}
            </Pressable>
          </View>

          <View style={styles.orRow}>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
            <Text style={[type.labelSmall, { color: colors.textMuted }]}>or</Text>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
          </View>

          <View style={styles.oauthCol}>
            <Pressable
              onPress={handleGoogleSignIn}
              disabled={loading}
              style={[
                styles.oauthBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: loading ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
              <Text style={[type.labelLarge, { color: colors.textPrimary }]}>
                Continue with Google
              </Text>
            </Pressable>

            <Pressable
              onPress={handleAppleSignIn}
              disabled={loading}
              style={[
                styles.oauthBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: loading ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons name="logo-apple" size={19} color={colors.textPrimary} />
              <Text style={[type.labelLarge, { color: colors.textPrimary }]}>
                Continue with Apple
              </Text>
            </Pressable>
          </View>

          <Pressable onPress={goHome} style={styles.guestBtn}>
            <Text style={[type.labelLarge, { color: colors.accent }]}>
              Continue as Guest
            </Text>
          </Pressable>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: {
    padding: 4,
  },
  hero: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 18,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  formCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  fieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  submitBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 18,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  oauthCol: {
    gap: 10,
  },
  oauthBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  guestBtn: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 20,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: 18,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 6,
  },
  brokerCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 14,
  },
  brokerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 16,
  },
});

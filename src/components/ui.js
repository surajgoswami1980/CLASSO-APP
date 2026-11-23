import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, typography, layout } from '../theme';
import { apiBaseUrl } from '../config';

export function FadeInView({ children, style, delay = 0 }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!mounted) return;
      if (reduceMotion) {
        progress.setValue(1);
        return;
      }
      Animated.timing(progress, {
        toValue: 1,
        duration: 360,
        delay,
        useNativeDriver: true,
      }).start();
    });
    return () => { mounted = false; };
  }, [delay, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function Loading({ label = 'Loading...' }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label || 'Loading'}>
      <View style={styles.stateIcon}><ActivityIndicator color={colors.primary} size="large" /></View>
      {label ? <Text style={styles.stateMessage}>{label}</Text> : null}
    </View>
  );
}

export function describeError(error, fallback = 'Something went wrong') {
  if (!error) return fallback;
  if (error.code === 'ECONNABORTED') return 'Request timed out. Check your connection to the server.';
  if (error.message === 'Network Error' || !error.response) {
    return `Cannot reach the server at ${apiBaseUrl}. Make sure your phone and the server are on the same network.`;
  }
  const status = error.response?.status;
  const serverMsg = error.response?.data?.message;
  if (serverMsg) return Array.isArray(serverMsg) ? serverMsg.join(', ') : String(serverMsg);
  if (status === 401) return 'Your session expired. Please log in again.';
  if (status === 403) return "You don't have access to this.";
  if (status === 404) return 'Not found.';
  if (status >= 500) return 'The server had a problem. Please try again.';
  return fallback;
}

export function ErrorState({ message, error, onRetry }) {
  const text = message || describeError(error);
  return (
    <View style={styles.center}>
      <View style={[styles.stateIcon, styles.errorIcon]}>
        <Ionicons name="alert-circle-outline" size={30} color={colors.red} />
      </View>
      <Text style={styles.stateTitle}>Unable to load</Text>
      <Text style={styles.stateMessage}>{text}</Text>
      {onRetry ? (
        <TouchableOpacity accessibilityRole="button" style={styles.retryBtn} onPress={onRetry} activeOpacity={0.8}>
          <Ionicons name="refresh" size={17} color={colors.white} />
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', title = 'Nothing here', subtitle }) {
  return (
    <View style={styles.center}>
      <View style={styles.stateIcon}><Ionicons name={icon} size={30} color={colors.primary} /></View>
      <Text style={styles.stateTitle}>{title}</Text>
      {subtitle ? <Text style={styles.stateMessage}>{subtitle}</Text> : null}
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ text, bg = colors.surfaceMuted, color = colors.textMuted }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading, disabled, color = colors.primary, style }) {
  const unavailable = disabled || loading;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: unavailable, busy: loading }}
      onPress={onPress}
      disabled={unavailable}
      activeOpacity={0.82}
      style={[styles.primaryButton, { backgroundColor: color }, unavailable && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <Text style={styles.primaryButtonText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  stateIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  errorIcon: { backgroundColor: colors.redBg },
  stateTitle: { ...typography.title, color: colors.text, textAlign: 'center' },
  stateMessage: { ...typography.bodySmall, color: colors.textMuted, marginTop: 5, textAlign: 'center' },
  retryBtn: {
    minHeight: layout.minTouchTarget,
    marginTop: 18,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    backgroundColor: colors.red,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  retryText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
    ...shadows.card,
  },
  badge: { minHeight: 24, borderRadius: radius.full, paddingHorizontal: 10, justifyContent: 'center' },
  badgeText: { fontSize: 11, lineHeight: 15, fontWeight: '700' },
  primaryButton: {
    minHeight: 50,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  primaryButtonText: { color: colors.white, fontWeight: '700', fontSize: 15, letterSpacing: 0.1 },
  disabled: { opacity: 0.55, shadowOpacity: 0, elevation: 0 },
});
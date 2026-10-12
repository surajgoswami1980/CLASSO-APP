import React from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { apiBaseUrl } from '../config';

export function Loading({ label = 'Loading...' }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
      {label ? <Text style={styles.muted}>{label}</Text> : null}
    </View>
  );
}

// Turn an axios/network error into a human-readable, diagnosable message so a
// connectivity problem (phone can't reach the API) is obvious instead of a
// generic "something went wrong".
export function describeError(error, fallback = 'Something went wrong') {
  if (!error) return fallback;
  // No response at all → the request never reached the server.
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
    <View style={[styles.center, { padding: 24 }]}>
      <Ionicons name="alert-circle-outline" size={40} color={colors.red} />
      <Text style={[styles.muted, { color: colors.red, marginTop: 8, textAlign: 'center' }]}>{text}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', title = 'Nothing here', subtitle }) {
  return (
    <View style={[styles.center, { padding: 32 }]}>
      <Ionicons name={icon} size={44} color={colors.textLight} />
      <Text style={{ color: colors.text, fontWeight: '600', marginTop: 10 }}>{title}</Text>
      {subtitle ? <Text style={[styles.muted, { textAlign: 'center' }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ text, bg = colors.borderLight, color = colors.textMuted }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color, fontSize: 11, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading, disabled, color = colors.primary, style }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        { backgroundColor: color, borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center' },
        (disabled || loading) && { opacity: 0.6 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 160 },
  muted: { color: colors.textMuted, fontSize: 13, marginTop: 6 },
  retryBtn: { marginTop: 12, backgroundColor: colors.red, paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.md },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 16 },
});

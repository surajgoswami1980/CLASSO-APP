import React from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

export function Loading({ label = 'Loading...' }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
      {label ? <Text style={styles.muted}>{label}</Text> : null}
    </View>
  );
}

export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <View style={[styles.center, { padding: 24 }]}>
      <Ionicons name="alert-circle-outline" size={40} color={colors.red} />
      <Text style={[styles.muted, { color: colors.red, marginTop: 8 }]}>{message}</Text>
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

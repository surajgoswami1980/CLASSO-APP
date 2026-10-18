import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius } from '../theme';

// Branded header used across the admin screens for a cohesive look.
// (Plain solid fill — avoids a native gradient dep so it runs in Expo Go.)
export function AdminHeader({ title, subtitle, right }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={styles.hTitle}>{title}</Text>
        {subtitle ? <Text style={styles.hSub}>{subtitle}</Text> : null}
      </View>
      {right || null}
    </View>
  );
}

// Soft stat card.
export function StatCard({ label, value, accent = colors.primary }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: accent }]} numberOfLines={1}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
  },
  hTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  hSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  stat: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});

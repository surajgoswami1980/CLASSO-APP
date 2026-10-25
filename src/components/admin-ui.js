import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, gradients } from '../theme';
import GradientBanner from './GradientBanner';

// Branded gradient header used across the admin screens for a cohesive look.
// Uses the SVG GradientBanner so no native gradient module is needed (Expo Go-safe).
export function AdminHeader({ title, subtitle, right }) {
  return (
    <GradientBanner colors={gradients.brandDeep} radius={0} style={styles.headerWrap}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.hSub} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right || null}
      </View>
    </GradientBanner>
  );
}

// Soft stat card with an accent bar.
export function StatCard({ label, value, accent = colors.primary }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statBar, { backgroundColor: accent }]} />
      <Text style={[styles.statValue, { color: accent }]} numberOfLines={1}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  header: {
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  hTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  hSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  stat: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  statBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});

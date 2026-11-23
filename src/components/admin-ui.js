import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, gradients, shadows } from '../theme';
import GradientBanner from './GradientBanner';

export function AdminHeader({ title, subtitle, right }) {
  const insets = useSafeAreaInsets();
  return (
    <GradientBanner colors={gradients.brandDeep} radius={0} style={styles.headerWrap}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>ADMIN PORTAL</Text>
          <Text style={styles.hTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.hSub} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right || null}
      </View>
    </GradientBanner>
  );
}

export function StatCard({ label, value, accent = colors.primary }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statAccent, { backgroundColor: accent }]} />
      <View style={[styles.statIcon, { backgroundColor: `${accent}18` }]}>
        <View style={[styles.statDot, { backgroundColor: accent }]} />
      </View>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={2}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    overflow: 'hidden',
    ...shadows.raised,
  },
  header: {
    paddingBottom: 24,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 126,
  },
  heading: { flex: 1, minWidth: 0 },
  eyebrow: { color: '#9FD8FF', fontSize: 10, lineHeight: 14, letterSpacing: 1.4, fontWeight: '800', marginBottom: 5 },
  hTitle: { color: colors.white, fontSize: 23, lineHeight: 29, fontWeight: '800' },
  hSub: { color: 'rgba(255,255,255,0.82)', fontSize: 13, lineHeight: 18, marginTop: 3 },
  stat: {
    flex: 1,
    minHeight: 138,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    ...shadows.card,
  },
  statAccent: { position: 'absolute', left: 0, right: 0, top: 0, height: 4 },
  statIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statDot: { width: 9, height: 9, borderRadius: 5 },
  statValue: { color: colors.navy, fontSize: 20, lineHeight: 25, fontWeight: '800' },
  statLabel: { fontSize: 12, lineHeight: 17, color: colors.textMuted, marginTop: 3 },
});
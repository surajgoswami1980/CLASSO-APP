import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { colors, shadows, radius, layout } from '../theme';
import QuiloLogo from './QuiloLogo';

export default function ScreenHeader({ title, showBack = true, showBell = true, unreadCount = 0 }) {
  const router = useRouter();
  const school = useSelector((s) => s.auth.school);
  const role = useSelector((s) => s.auth.user?.role);
  const schoolName = school?.name || 'MyClasses';
  const schoolLogo = school?.logo || null;

  const handleBack = () => {
    const isTeacher = role === 'teacher' || role === 'incharge' || role === 'staff';
    if (router.canGoBack()) router.back();
    else router.replace(isTeacher ? '/(app)/teacher' : '/(app)/dashboard');
  };

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showBack ? (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={handleBack} style={styles.iconBtn} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color={colors.navy} />
          </TouchableOpacity>
        ) : (
          <View style={styles.logoWrap}>
            {schoolLogo
              ? <Image source={{ uri: schoolLogo }} style={styles.brandLogo} />
              : <QuiloLogo size={36} style={styles.brandLogo} />}
          </View>
        )}
        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={1}>{title || schoolName}</Text>
          {!title ? <Text style={styles.sub} numberOfLines={1}>MyClasses school portal</Text> : null}
        </View>
      </View>
      {showBell ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          onPress={() => router.push('/(app)/notifications')}
          style={styles.iconBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={22} color={colors.navy} />
          {unreadCount > 0 ? (
            <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text></View>
          ) : null}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    ...shadows.card,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    zIndex: 3,
  },
  left: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11 },
  titleWrap: { flex: 1, minWidth: 0 },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  brandLogo: { width: 36, height: 36, borderRadius: 9 },
  iconBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '800', color: colors.navy },
  sub: { fontSize: 11, lineHeight: 15, color: colors.textMuted, marginTop: 1 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: colors.red,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.white,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: '800' },
});
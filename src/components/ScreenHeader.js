import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { colors } from '../theme';
import QuiloLogo from './QuiloLogo';

// Matches the web StudentHeader: school identity + optional back + bell.
export default function ScreenHeader({ title, showBack = true, showBell = true, unreadCount = 0 }) {
  const router = useRouter();
  const school = useSelector((s) => s.auth.school);
  const schoolName = school?.name || 'MyClasses';
  const schoolLogo = school?.logo || null;

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showBack ? (
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
        ) : (
          schoolLogo
            ? <Image source={{ uri: schoolLogo }} style={styles.brandLogo} />
            : <QuiloLogo size={34} style={styles.brandLogo} />
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{title || schoolName}</Text>
          {!title ? <Text style={styles.sub} numberOfLines={1}>MyClasses</Text> : null}
        </View>
      </View>
      {showBell ? (
        <TouchableOpacity onPress={() => router.push('/(app)/notifications')} style={styles.iconBtn}>
          <Ionicons name="notifications-outline" size={22} color={colors.textMuted} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  brandLogo: { width: 34, height: 34, borderRadius: 9 },
  iconBtn: { padding: 6 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted },
  badge: { position: 'absolute', top: 2, right: 2, backgroundColor: colors.red, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { AdminHeader } from '../../src/components/admin-ui';
import { logout } from '../../src/store/slices/authSlice';
import { unregisterPushToken } from '../../src/services/push';
import { colors, radius } from '../../src/theme';
import LegalSection from '../../src/components/LegalSection';

export default function AdminProfile() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, school } = useSelector((s) => s.auth);

  const doLogout = () => {
    try { unregisterPushToken(); } catch {}
    dispatch(logout());
    router.replace('/(auth)/login');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AdminHeader title="Profile" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{(user?.name || 'A').charAt(0).toUpperCase()}</Text></View>
          <Text style={styles.name}>{user?.name || 'Admin'}</Text>
          <Text style={styles.role}>{String(user?.role || '').replace('_', ' ')}</Text>
          {school?.name ? <Text style={styles.school}>{school.name}</Text> : null}
        </View>

        <View style={styles.infoCard}>
          <Row icon="mail-outline" label="Email" value={user?.email} />
          <Row icon="call-outline" label="Phone" value={user?.phone} />
        </View>

        <LegalSection onDeleted={doLogout} />

        <TouchableOpacity style={styles.logout} onPress={doLogout}>
          <Ionicons name="log-out-outline" size={18} color={colors.red} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function Row({ icon, label, value }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>{value || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderLight, padding: 20, alignItems: 'center' },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  avatarText: { fontSize: 24, fontWeight: '800', color: colors.primary },
  name: { fontSize: 18, fontWeight: '800', color: colors.text },
  role: { fontSize: 13, color: colors.textMuted, textTransform: 'capitalize', marginTop: 2 },
  school: { fontSize: 13, color: colors.primary, marginTop: 4 },
  infoCard: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 8 },
  rowLabel: { fontSize: 13, color: colors.textMuted, width: 56 },
  rowValue: { flex: 1, fontSize: 14, color: colors.text, textAlign: 'right' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.redBg, borderRadius: radius.lg, paddingVertical: 14 },
  logoutText: { fontSize: 15, fontWeight: '700', color: colors.red },
});

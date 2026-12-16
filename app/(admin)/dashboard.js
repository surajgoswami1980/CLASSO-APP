import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { AdminHeader, StatCard } from '../../src/components/admin-ui';
import { Loading, FadeInView } from '../../src/components/ui';
import { colors, radius, shadows } from '../../src/theme';

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminDashboard() {
  const router = useRouter();
  const { user, school } = useSelector((s) => s.auth);

  const pendingQ = useQuery({
    queryKey: ['admin-pending-summary'],
    queryFn: async () => (await api.get('/fee/category/pending/by-class')).data?.data || [],
  });
  const ordersQ = useQuery({
    queryKey: ['admin-orders', 'purchased'],
    queryFn: async () => (await api.get('/store/admin/orders?status=purchased')).data?.data || [],
  });

  const pending = pendingQ.data || [];
  const totalPending = pending.reduce((s, c) => s + Number(c.pending_amount || 0), 0);
  const studentsWithDues = pending.reduce((s, c) => s + Number(c.students_with_dues || 0), 0);
  const toCollect = (ordersQ.data || []).length;

  // Self check-in only appears when the school enabled it in Attendance Settings.
  const selfQ = useQuery({
    queryKey: ['self-attendance'],
    queryFn: async () => (await api.get('/attendance/self/status')).data.data,
    retry: false,
  });

  const loading = pendingQ.isLoading || ordersQ.isLoading;

  const links = [
    ...(selfQ.data?.enabled
      ? [{ label: selfQ.data?.today?.check_in_time ? 'Checked in' : 'My Check-in', icon: 'finger-print-outline', color: '#0F172A', bg: '#E2E8F0', to: '/(admin)/check-in' }]
      : []),
    ...(selfQ.data?.enabled
      ? [{ label: 'Attendance Kiosk', icon: 'scan-outline', color: '#0D9488', bg: '#CCFBF1', to: '/(admin)/kiosk' }]
      : []),
    { label: 'Pending Fees', icon: 'cash-outline', color: '#D97706', bg: '#FEF3C7', to: '/(admin)/fees' },
    { label: 'Students', icon: 'people-outline', color: '#2563EB', bg: '#DBEAFE', to: '/(admin)/students' },
    { label: 'Staff Attendance', icon: 'clipboard-outline', color: '#0D9488', bg: '#CCFBF1', to: '/(admin)/staff-attendance' },
    { label: 'Store Orders', icon: 'bag-handle-outline', color: '#E11D48', bg: '#FFE4E6', to: '/(admin)/store-orders' },
    { label: 'Profile', icon: 'person-circle-outline', color: '#7C3AED', bg: '#F3E8FF', to: '/(admin)/profile' },
  ];

  const refetch = () => { pendingQ.refetch(); ordersQ.refetch(); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AdminHeader title={school?.name || 'Admin'} subtitle={`Welcome, ${user?.name || 'Admin'}`} />
      {loading ? <Loading /> : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16 }}
          refreshControl={<RefreshControl refreshing={pendingQ.isRefetching || ordersQ.isRefetching} onRefresh={refetch} />}
        >
          <FadeInView>
            <View style={styles.statsGrid}>
              <View style={styles.statsRow}>
                <StatCard label="Pending Fees" value={money(totalPending)} accent={colors.amber} />
                <StatCard label="Students w/ Dues" value={String(studentsWithDues)} accent={colors.primary} />
              </View>
              <View style={styles.statsRow}>
                <StatCard label="Orders to Collect" value={String(toCollect)} accent={colors.red} />
                <StatCard label="Classes w/ Dues" value={String(pending.length)} accent={colors.purple} />
              </View>
            </View>
          </FadeInView>

          <Text style={styles.sectionLabel}>Quick Access</Text>
          <View style={styles.grid}>
            {links.map((l) => (
              <TouchableOpacity
                key={l.label}
                accessibilityRole="button"
                accessibilityLabel={`Open ${l.label}`}
                style={styles.gridItem}
                onPress={() => router.push(l.to)}
                activeOpacity={0.78}
              >
                <View style={[styles.gridIcon, { backgroundColor: l.bg }]}>
                  <Ionicons name={l.icon} size={22} color={l.color} />
                </View>
                <Text style={styles.gridLabel}>{l.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  statsGrid: { gap: 12 },
  statsRow: { flexDirection: 'row', gap: 12 },
  sectionLabel: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: colors.navy, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: {
    width: '48%',
    minHeight: 126,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    ...shadows.card,
  },
  gridIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  gridLabel: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: colors.text },
});

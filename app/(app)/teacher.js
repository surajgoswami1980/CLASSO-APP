import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Card } from '../../src/components/ui';
import BannerSlider from '../../src/components/BannerSlider';
import { colors, radius } from '../../src/theme';

// Teacher actions (work) + the shared things a teacher can also use.
const ACTIONS = [
  { href: '/(app)/attendance-mark', label: 'Mark Attendance', icon: 'checkmark-done-outline', color: '#16A34A', bg: '#DCFCE7' },
  { href: '/(app)/exam-marks', label: 'Enter Marks', icon: 'school-outline', color: '#7C3AED', bg: '#F3E8FF' },
  { href: '/(app)/assignments', label: 'Assignments', icon: 'document-text-outline', color: '#EA580C', bg: '#FFEDD5' },
  { href: '/(app)/classes', label: 'My Classes', icon: 'calendar-outline', color: '#2563EB', bg: '#DBEAFE' },
  { href: '/(app)/attendance-my', label: 'My Attendance', icon: 'person-outline', color: '#0D9488', bg: '#CCFBF1' },
  { href: '/(app)/events', label: 'Events', icon: 'ticket-outline', color: '#DB2777', bg: '#FCE7F3' },
  { href: '/(app)/library', label: 'Library', icon: 'book-outline', color: '#0891B2', bg: '#CFFAFE' },
  { href: '/(app)/transport', label: 'Transport', icon: 'bus-outline', color: '#D97706', bg: '#FEF3C7' },
];

export default function TeacherDashboard() {
  const router = useRouter();
  const { user } = useSelector((s) => s.auth);
  const name = user?.name || 'Teacher';
  const isTeacher = user?.role === 'teacher' || user?.role === 'incharge';

  // Keep students/parents off the teacher home if they ever land here.
  useEffect(() => {
    if (user?.role && !isTeacher) router.replace('/(app)/dashboard');
  }, [isTeacher, user?.role]);

  // Teacher's own attendance summary (current month).
  const now = new Date();
  const { data: att, refetch, isRefetching } = useQuery({
    queryKey: ['teacher-attendance', now.getMonth() + 1, now.getFullYear()],
    queryFn: async () => {
      const res = await api.get(`/attendance/staff/my-monthly?month=${now.getMonth() + 1}&year=${now.getFullYear()}`);
      return res.data?.data || res.data;
    },
  });

  const summary = att?.summary || { total_days: 0, present: 0, absent: 0, late: 0 };
  const pct = summary.total_days > 0 ? Math.round((summary.present / summary.total_days) * 100) : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title={null} showBack={false} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        {/* Welcome */}
        <View style={styles.welcome}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.hi}>Welcome back 👋</Text>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.sub}>{user?.designation || 'Teacher'}{user?.department ? ` · ${user.department}` : ''}</Text>
          </View>
        </View>

        {/* My attendance */}
        <Card>
          <View style={styles.secHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="checkmark-done-outline" size={16} color={colors.primary} />
              <Text style={styles.secTitle}>My Attendance This Month</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(app)/attendance-my')}><Text style={styles.viewAll}>Details</Text></TouchableOpacity>
          </View>
          <View style={styles.attRow}>
            <AttBox value={summary.present} label="Present" color={colors.green} bg={colors.greenBg} />
            <AttBox value={summary.absent} label="Absent" color={colors.red} bg={colors.redBg} />
            <AttBox value={summary.late} label="Late" color={colors.amber} bg={colors.amberBg} />
            <AttBox value={`${pct}%`} label="Rate" color={colors.primary} bg={colors.primaryLight} />
          </View>
        </Card>

        {/* Banner carousel — after intro & attendance */}
        <BannerSlider />

        {/* Quick actions */}
        <View>
          <Text style={styles.sectionLabel}>Quick Actions</Text>
          <View style={styles.grid}>
            {ACTIONS.map((a) => (
              <TouchableOpacity key={a.href} style={styles.gridItem} onPress={() => router.push(a.href)}>
                <View style={[styles.gridIcon, { backgroundColor: a.bg }]}>
                  <Ionicons name={a.icon} size={22} color={a.color} />
                </View>
                <Text style={styles.gridLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AttBox({ value, label, color, bg }) {
  return (
    <View style={[styles.attBox, { backgroundColor: bg }]}>
      <Text style={[styles.attValue, { color }]}>{value}</Text>
      <Text style={styles.attLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primary, borderRadius: radius.xl, padding: 18 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  hi: { fontSize: 13, color: '#DBEAFE' },
  name: { fontSize: 18, fontWeight: '800', color: '#fff' },
  sub: { fontSize: 12, color: '#DBEAFE' },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  secTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  viewAll: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  attRow: { flexDirection: 'row', gap: 8 },
  attBox: { flex: 1, borderRadius: radius.md, padding: 10, alignItems: 'center' },
  attValue: { fontSize: 18, fontWeight: '800' },
  attLabel: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: { width: '22%', alignItems: 'center' },
  gridIcon: { width: 48, height: 48, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  gridLabel: { fontSize: 11, color: colors.textMuted, textAlign: 'center' },
});

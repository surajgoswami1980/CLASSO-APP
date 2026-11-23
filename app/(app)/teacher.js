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
import { Card, FadeInView } from '../../src/components/ui';
import BannerSlider from '../../src/components/BannerSlider';
import GradientBanner from '../../src/components/GradientBanner';
import { colors, radius, gradients, shadows } from '../../src/theme';

// Teacher actions (work) + the shared things a teacher can also use.
const ACTIONS = [
  { href: '/(app)/check-in', label: 'My Check-in', icon: 'finger-print-outline', color: '#0F172A', bg: '#E2E8F0' },
  { href: '/(app)/attendance-mark', label: 'Mark Attendance', icon: 'checkmark-done-outline', color: '#16A34A', bg: '#DCFCE7' },
  { href: '/(app)/exam-marks', label: 'Enter Marks', icon: 'school-outline', color: '#7C3AED', bg: '#F3E8FF' },
  { href: '/(app)/assignments', label: 'Assignments', icon: 'document-text-outline', color: '#EA580C', bg: '#FFEDD5' },
  { href: '/(app)/classes', label: 'My Classes', icon: 'calendar-outline', color: '#2563EB', bg: '#DBEAFE' },
  { href: '/(app)/attendance-my', label: 'My Attendance', icon: 'person-outline', color: '#0D9488', bg: '#CCFBF1' },
  { href: '/(app)/exam-results', label: 'Results', icon: 'ribbon-outline', color: '#9333EA', bg: '#F3E8FF' },
  { href: '/(app)/events', label: 'Events', icon: 'ticket-outline', color: '#DB2777', bg: '#FCE7F3' },
  { href: '/(app)/library', label: 'Library', icon: 'book-outline', color: '#0891B2', bg: '#CFFAFE' },
  { href: '/(app)/transport', label: 'Transport', icon: 'bus-outline', color: '#D97706', bg: '#FEF3C7' },
];
const STAFF_ACTIONS = ['/(app)/check-in', '/(app)/attendance-my', '/(app)/events', '/(app)/library', '/(app)/transport'];

export default function TeacherDashboard() {
  const router = useRouter();
  const { user } = useSelector((s) => s.auth);
  const name = user?.name || 'Teacher';
  const isOfficeStaff = user?.role === 'staff';
  const isTeacher = user?.role === 'teacher' || user?.role === 'incharge' || isOfficeStaff;
  // Office staff don't teach, so hide classroom actions for them.
  const actions = isOfficeStaff ? ACTIONS.filter((a) => STAFF_ACTIONS.includes(a.href)) : ACTIONS;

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

  const { data: self } = useQuery({
    queryKey: ['self-attendance'],
    queryFn: async () => (await api.get('/attendance/self/status')).data.data,
    retry: false,
  });

  const summary = att?.summary || { total_days: 0, present: 0, absent: 0, late: 0 };
  const pct = summary.percentage ?? (summary.total_days > 0 ? Math.round((summary.present / summary.total_days) * 100) : 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title={null} showBack={false} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        <FadeInView>
          <GradientBanner colors={gradients.brandDeep} style={styles.welcomeBanner}>
            <View style={[styles.welcome, { backgroundColor: 'transparent' }]}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.hi}>Welcome back 👋</Text>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.sub}>{user?.designation || (isOfficeStaff ? 'Staff' : 'Teacher')}{user?.department ? ` · ${user.department}` : ''}</Text>
            </View>
            </View>
          </GradientBanner>
        </FadeInView>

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

        {/* Today's check-in — only when the school enabled self attendance */}
        {self?.enabled && (
          <TouchableOpacity onPress={() => router.push('/(app)/check-in')} activeOpacity={0.85}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.gridIcon, { backgroundColor: self.today?.check_in_time ? colors.greenBg : self.day_off ? '#FFE4E6' : colors.primaryLight, marginBottom: 0 }]}>
                <Ionicons
                  name={self.today?.check_in_time ? 'checkmark-circle' : self.day_off ? 'sunny-outline' : 'finger-print-outline'}
                  size={24}
                  color={self.today?.check_in_time ? colors.green : self.day_off ? '#E11D48' : colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.secTitle}>
                  {self.day_off ? (self.day_off.kind === 'holiday' ? self.day_off.title : 'Weekly off') : self.today?.check_in_time ? `Checked in at ${format(new Date(self.today.check_in_time), 'h:mm a')}` : 'You have not checked in'}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  {self.day_off ? 'No attendance needed today' : self.today?.check_in_time ? (self.today.late_minutes > 0 ? `${self.today.late_minutes} min late` : 'On time') : 'Tap to check in'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </Card>
          </TouchableOpacity>
        )}

        {/* Banner carousel — after intro & attendance */}
        <BannerSlider />

        {/* Quick actions */}
        <View>
          <Text style={styles.sectionLabel}>Quick Actions</Text>
          <View style={styles.grid}>
            {actions.map((a) => (
              <TouchableOpacity
                key={a.href}
                accessibilityRole="button"
                accessibilityLabel={`Open ${a.label}`}
                style={styles.gridItem}
                onPress={() => router.push(a.href)}
                activeOpacity={0.75}
              >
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
  welcomeBanner: { borderRadius: radius.xxl, ...shadows.raised },
  welcome: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xxl, padding: 20 },
  avatar: { width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  hi: { fontSize: 13, lineHeight: 18, color: '#D9EAFF', fontWeight: '600' },
  name: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: colors.white },
  sub: { fontSize: 12, lineHeight: 17, color: '#D9EAFF' },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  secTitle: { fontSize: 15, lineHeight: 20, fontWeight: '800', color: colors.navy },
  viewAll: { fontSize: 12, color: colors.primary, fontWeight: '700', paddingVertical: 6, paddingLeft: 8 },
  attRow: { flexDirection: 'row', gap: 7 },
  attBox: { flex: 1, minHeight: 70, borderRadius: radius.lg, padding: 8, alignItems: 'center', justifyContent: 'center' },
  attValue: { fontSize: 17, lineHeight: 22, fontWeight: '800' },
  attLabel: { fontSize: 9, lineHeight: 13, color: colors.textMuted, marginTop: 2, fontWeight: '600' },
  sectionLabel: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: colors.navy, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: { width: '22%', minHeight: 80, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 3 },
  gridIcon: { width: 50, height: 50, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: 6, borderWidth: 1, borderColor: 'rgba(16,33,59,0.04)' },
  gridLabel: { fontSize: 11, lineHeight: 15, color: colors.textMuted, textAlign: 'center', fontWeight: '600' },
});

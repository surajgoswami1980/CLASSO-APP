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
import GradientBanner from '../../src/components/GradientBanner';
import { colors, radius, gradients } from '../../src/theme';

const QUICK = [
  { href: '/(app)/attendance-my', label: 'Attendance', icon: 'checkmark-done-outline', color: '#16A34A', bg: '#DCFCE7' },
  { href: '/(app)/exam-results', label: 'Results', icon: 'school-outline', color: '#7C3AED', bg: '#F3E8FF' },
  { href: '/(app)/assignments', label: 'Assignments', icon: 'document-text-outline', color: '#EA580C', bg: '#FFEDD5' },
  { href: '/(app)/timetable', label: 'Timetable', icon: 'calendar-outline', color: '#2563EB', bg: '#DBEAFE' },
  { href: '/(app)/fees', label: 'Fees', icon: 'card-outline', color: '#D97706', bg: '#FEF3C7' },
  { href: '/(app)/library', label: 'Library', icon: 'book-outline', color: '#0D9488', bg: '#CCFBF1' },
  { href: '/(app)/transport', label: 'Transport', icon: 'bus-outline', color: '#0891B2', bg: '#CFFAFE' },
  { href: '/(app)/store', label: 'Store', icon: 'bag-outline', color: '#E11D48', bg: '#FFE4E6' },
  { href: '/(app)/events', label: 'Events', icon: 'ticket-outline', color: '#DB2777', bg: '#FCE7F3' },
  { href: '/(app)/invoices', label: 'Invoices', icon: 'receipt-outline', color: '#0284C7', bg: '#E0F2FE' },
];

export default function StudentDashboard() {
  const router = useRouter();
  const { user } = useSelector((s) => s.auth);
  const isTeacher = user?.role === 'teacher' || user?.role === 'incharge';

  // If a teacher (or incharge) ever lands here via tab/back navigation,
  // bounce them to their own home. Prevents the student module showing to a
  // teacher after switching tabs / pressing back.
  useEffect(() => {
    if (isTeacher) router.replace('/(app)/teacher');
  }, [isTeacher]);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['student-dashboard'],
    enabled: !isTeacher,
    queryFn: async () => {
      const res = await api.get('/student/dashboard');
      return res.data?.data || res.data;
    },
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => {
      const res = await api.get('/notification/list?unread=true&limit=5');
      return res.data?.data || res.data;
    },
  });

  const studentName = user?.name || 'Student';
  const className = user?.class_name || 'N/A';
  const section = user?.section_name || '';
  const rollNumber = user?.roll_number || 'N/A';
  const unread = notifData?.unread_count || (Array.isArray(notifData) ? notifData.length : 0) || 0;

  const timetable = data?.today_timetable || [];
  const attendance = data?.attendance_summary || { present: 0, absent: 0, late: 0 };
  const assignments = data?.upcoming_assignments || [];
  const notifications = notifData?.notifications || (Array.isArray(notifData) ? notifData : []) || [];

  // While redirecting a teacher away, render nothing so student content never
  // flashes for them.
  if (isTeacher) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title={null} showBack={false} unreadCount={unread} />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        {/* Welcome card */}
        <GradientBanner colors={gradients.brand} style={styles.welcome}>
          <View style={{ flexDirection: 'row', padding: 20 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.welcomeHi}>Welcome back 👋</Text>
              <Text style={styles.welcomeName}>{studentName}</Text>
              <View style={styles.chips}>
                <View style={styles.chip}><Text style={styles.chipText}>Class {className}</Text></View>
                {section ? <View style={styles.chip}><Text style={styles.chipText}>Sec {section}</Text></View> : null}
                <View style={styles.chip}><Text style={styles.chipText}>Roll #{rollNumber}</Text></View>
              </View>
            </View>
            <View style={styles.avatar}><Text style={styles.avatarText}>{studentName.charAt(0).toUpperCase()}</Text></View>
          </View>
        </GradientBanner>

        {/* Promo strip */}
        <GradientBanner colors={gradients.promo} style={styles.promo} radius={radius.lg}>
          <View style={styles.promoInner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.promoTitle}>Keep Learning, Keep Growing</Text>
              <Text style={styles.promoSub}>Check your timetable and new assignments.</Text>
            </View>
            <Ionicons name="rocket-outline" size={34} color="rgba(255,255,255,0.9)" />
          </View>
        </GradientBanner>

        {/* Today's timetable */}
        <Card>
          <SectionHeader icon="time-outline" title="Today's Timetable" onPress={() => router.push('/(app)/timetable')} />
          {timetable.length > 0 ? (
            timetable.slice(0, 4).map((p, i) => (
              <View key={i} style={styles.row}>
                <View style={styles.pBadge}><Text style={styles.pBadgeText}>P{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{p.subject_name || p.subject}</Text>
                  <Text style={styles.rowSub}>{p.teacher_name || p.teacher} · {p.room || 'Room N/A'}</Text>
                </View>
                <Text style={styles.rowTime}>{p.start_time || p.time}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No classes scheduled today 🎉</Text>
          )}
        </Card>

        {/* Attendance */}
        <Card>
          <SectionHeader icon="checkmark-done-outline" title="Attendance This Month" onPress={() => router.push('/(app)/attendance-my')} />
          <View style={styles.attRow}>
            <AttBox value={`${attendance.present || 0}%`} label="Present" color={colors.green} bg={colors.greenBg} />
            <AttBox value={`${attendance.absent || 0}%`} label="Absent" color={colors.red} bg={colors.redBg} />
            <AttBox value={`${attendance.late || 0}%`} label="Late" color={colors.amber} bg={colors.amberBg} />
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${attendance.present || 0}%`, backgroundColor: (attendance.present || 0) >= 75 ? colors.green : colors.red }]} />
          </View>
        </Card>

        {/* Banner carousel + popup — shown after intro & attendance */}
        <BannerSlider />

        {/* Quick access */}
        <View>
          <Text style={styles.sectionLabel}>Quick Access</Text>
          <View style={styles.grid}>
            {QUICK.map((q) => (
              <TouchableOpacity key={q.label} style={styles.gridItem} onPress={() => router.push(q.href)}>
                <View style={[styles.gridIcon, { backgroundColor: q.bg }]}>
                  <Ionicons name={q.icon} size={22} color={q.color} />
                </View>
                <Text style={styles.gridLabel}>{q.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Upcoming assignments */}
        <Card>
          <SectionHeader icon="document-text-outline" title="Upcoming Assignments" onPress={() => router.push('/(app)/assignments')} />
          {assignments.length > 0 ? (
            assignments.slice(0, 3).map((a, i) => (
              <View key={i} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{a.title}</Text>
                  <Text style={styles.rowSub}>{a.subject_name || a.subject}</Text>
                </View>
                <Text style={[styles.rowTime, { color: colors.amber }]}>
                  {a.due_date ? format(new Date(a.due_date), 'MMM dd') : 'N/A'}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No upcoming assignments 📝</Text>
          )}
        </Card>

        {/* Notifications */}
        <Card>
          <SectionHeader icon="notifications-outline" title="Recent Notifications" onPress={() => router.push('/(app)/notifications')} />
          {Array.isArray(notifications) && notifications.length > 0 ? (
            notifications.slice(0, 4).map((n, i) => (
              <View key={i} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: n.is_read ? colors.border : colors.primary }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{n.title}</Text>
                  <Text style={styles.rowSub} numberOfLines={1}>{n.message || n.body}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No notifications yet 🔔</Text>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ icon, title, onPress }) {
  return (
    <View style={styles.secHeader}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={icon} size={16} color={colors.primary} />
        <Text style={styles.secTitle}>{title}</Text>
      </View>
      <TouchableOpacity onPress={onPress}><Text style={styles.viewAll}>View All</Text></TouchableOpacity>
    </View>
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
  welcome: { borderRadius: radius.xl },
  promo: {},
  promoInner: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  promoTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  promoSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
  welcomeHi: { color: '#DBEAFE', fontSize: 13 },
  welcomeName: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  chipText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  secHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  secTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  viewAll: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.bg, borderRadius: radius.md, padding: 10, marginBottom: 8 },
  pBadge: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  pBadgeText: { color: colors.primary700, fontWeight: '700', fontSize: 12 },
  rowTitle: { fontSize: 13, fontWeight: '600', color: colors.text },
  rowSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  rowTime: { fontSize: 11, color: colors.textLight },
  emptyText: { fontSize: 13, color: colors.textLight, textAlign: 'center', paddingVertical: 10 },
  attRow: { flexDirection: 'row', gap: 10 },
  attBox: { flex: 1, borderRadius: radius.md, padding: 12, alignItems: 'center' },
  attValue: { fontSize: 20, fontWeight: '800' },
  attLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  progressTrack: { height: 8, backgroundColor: colors.borderLight, borderRadius: 4, marginTop: 14, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: { width: '22%', alignItems: 'center' },
  gridIcon: { width: 48, height: 48, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  gridLabel: { fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});

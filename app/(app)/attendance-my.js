import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  addMonths, subMonths, isToday,
} from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Card, Loading, ErrorState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function MyAttendance() {
  const { user } = useSelector((s) => s.auth);
  const isTeacher = user?.role === 'teacher' || user?.role === 'incharge';
  const [month, setMonth] = useState(new Date());
  const m = format(month, 'M');
  const y = format(month, 'yyyy');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['attendance-monthly', isTeacher ? 'staff' : 'student', m, y],
    queryFn: async () => {
      // Teachers see their own staff attendance; students see student attendance.
      const endpoint = isTeacher
        ? `/attendance/staff/my-monthly?month=${m}&year=${y}`
        : `/attendance/student/monthly?month=${m}&year=${y}`;
      const res = await api.get(endpoint);
      return res.data?.data || res.data;
    },
  });

  const records = data?.records || data?.attendance || [];
  const summary = data?.summary || {};
  const total = summary.total_days || records.length || 0;
  const present = summary.present || records.filter((r) => r.status === 'present').length || 0;
  const absent = summary.absent || records.filter((r) => r.status === 'absent').length || 0;
  const late = summary.late || records.filter((r) => r.status === 'late').length || 0;
  const pct = total > 0 ? Math.round((present / total) * 100) : 0;

  const monthStart = startOfMonth(month);
  const days = eachDayOfInterval({ start: monthStart, end: endOfMonth(month) });
  const startDow = getDay(monthStart);
  const pad = startDow === 0 ? 6 : startDow - 1;

  const statusFor = (d) => {
    const str = format(d, 'yyyy-MM-dd');
    return records.find((r) => r.date === str || r.attendance_date === str)?.status || null;
  };
  const dotColor = (s) => ({ present: colors.green, absent: colors.red, late: colors.amber, holiday: colors.border }[s] || 'transparent');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="My Attendance" />
      {isLoading ? <Loading /> : error ? <ErrorState error={error} onRetry={refetch} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          <Card>
            <View style={styles.statsRow}>
              <Stat value={total} label="Total" color={colors.primary} bg={colors.primaryLight} />
              <Stat value={present} label="Present" color={colors.green} bg={colors.greenBg} />
              <Stat value={absent} label="Absent" color={colors.red} bg={colors.redBg} />
              <Stat value={late} label="Late" color={colors.amber} bg={colors.amberBg} />
            </View>
            <View style={{ marginTop: 14 }}>
              <View style={styles.pctRow}>
                <Text style={styles.pctLabel}>Overall Attendance</Text>
                <Text style={[styles.pctValue, { color: pct >= 75 ? colors.green : colors.red }]}>{pct}%</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: pct >= 75 ? colors.green : pct >= 60 ? colors.amber : colors.red }]} />
              </View>
              {pct < 75 && (
                <View style={styles.warn}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                  <Text style={styles.warnText}>Your attendance is below 75%. This may affect exam eligibility.</Text>
                </View>
              )}
            </View>
          </Card>

          <Card>
            <View style={styles.monthNav}>
              <TouchableOpacity onPress={() => setMonth(subMonths(month, 1))}><Ionicons name="chevron-back" size={22} color={colors.textMuted} /></TouchableOpacity>
              <Text style={styles.monthTitle}>{format(month, 'MMMM yyyy')}</Text>
              <TouchableOpacity onPress={() => setMonth(addMonths(month, 1))}><Ionicons name="chevron-forward" size={22} color={colors.textMuted} /></TouchableOpacity>
            </View>
            <View style={styles.weekRow}>
              {WD.map((d) => <Text key={d} style={styles.weekDay}>{d}</Text>)}
            </View>
            <View style={styles.calendar}>
              {Array.from({ length: pad }).map((_, i) => <View key={`p${i}`} style={styles.cell} />)}
              {days.map((d) => {
                const s = statusFor(d);
                const today = isToday(d);
                return (
                  <View key={d.toISOString()} style={styles.cell}>
                    <View style={[styles.dayCircle, today && { backgroundColor: colors.primary }]}>
                      <Text style={[styles.dayNum, today && { color: '#fff' }, !s && !today && { color: colors.textLight }]}>{format(d, 'd')}</Text>
                    </View>
                    {s ? <View style={[styles.dot, { backgroundColor: dotColor(s) }]} /> : <View style={styles.dot} />}
                  </View>
                );
              })}
            </View>
            <View style={styles.legend}>
              <Legend color={colors.green} label="Present" />
              <Legend color={colors.red} label="Absent" />
              <Legend color={colors.amber} label="Late" />
            </View>
          </Card>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Stat({ value, label, color, bg }) {
  return (
    <View style={[styles.stat, { backgroundColor: bg }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}
function Legend({ color, label }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: radius.md, padding: 10, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  pctRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  pctLabel: { fontSize: 12, color: colors.textMuted },
  pctValue: { fontSize: 12, fontWeight: '700' },
  track: { height: 10, backgroundColor: colors.borderLight, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.redBg, borderRadius: radius.md, padding: 8, marginTop: 8 },
  warnText: { flex: 1, fontSize: 11, color: colors.red },
  monthNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  monthTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  weekRow: { flexDirection: 'row' },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 11, color: colors.textLight, fontWeight: '500', marginBottom: 6 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayNum: { fontSize: 13, fontWeight: '500', color: colors.text },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borderLight },
});

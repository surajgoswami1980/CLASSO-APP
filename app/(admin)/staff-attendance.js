import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { format, addDays, subDays, isToday } from 'date-fns';
import api from '../../src/services/api';
import { AdminHeader } from '../../src/components/admin-ui';
import { Loading, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const STATUS = {
  present: { label: 'Present', color: colors.green, bg: colors.greenBg },
  absent: { label: 'Absent', color: colors.red, bg: colors.redBg },
  late: { label: 'Late', color: colors.amber, bg: colors.amberBg },
  half_day: { label: 'Half day', color: '#EA580C', bg: '#FFEDD5' },
  leave: { label: 'Leave', color: '#2563EB', bg: '#DBEAFE' },
};
const METHOD = { manual: 'Admin', app: 'App', geo: 'Location', face: 'Face', face_geo: 'Face + location', biometric: 'Fingerprint' };
const time = (t) => (t ? format(new Date(t), 'hh:mm a') : null);

// Read-only view of every staff member's attendance for a day. Staff mark themselves
// (location / face / fingerprint); the admin does not mark attendance by hand here.
export default function StaffAttendance() {
  const [day, setDay] = useState(new Date());
  const date = format(day, 'yyyy-MM-dd');

  const q = useQuery({
    queryKey: ['admin-staff-attendance', date],
    queryFn: async () => (await api.get('/attendance/staff/roster', { params: { date } })).data?.data,
  });
  const staff = q.data?.staff || [];
  const count = (s) => staff.filter((x) => x.status === s).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AdminHeader title="Staff Attendance" subtitle="All staff, read-only" />

      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => setDay(subDays(day, 1))} hitSlop={10}><Ionicons name="chevron-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={styles.dateText}>{isToday(day) ? 'Today · ' : ''}{format(day, 'dd MMM yyyy')}</Text>
        <TouchableOpacity disabled={isToday(day)} onPress={() => setDay(addDays(day, 1))} hitSlop={10}>
          <Ionicons name="chevron-forward" size={22} color={isToday(day) ? colors.border : colors.text} />
        </TouchableOpacity>
      </View>

      {q.isLoading ? <Loading /> : staff.length === 0 ? (
        <EmptyState icon="people-outline" title="No staff found" />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}>
          <View style={styles.pills}>
            {[['Total', staff.length, colors.text], ['Present', count('present'), colors.green], ['Absent', count('absent'), colors.red], ['Not marked', staff.filter((x) => !x.status).length, colors.textMuted]].map(([l, n, c]) => (
              <View key={l} style={styles.pill}><Text style={[styles.pillNum, { color: c }]}>{n}</Text><Text style={styles.pillLabel}>{l}</Text></View>
            ))}
          </View>
          {staff.map((s) => {
            const st = STATUS[s.status];
            return (
              <View key={s.user_id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{s.name}</Text>
                  <Text style={styles.sub}>
                    {[s.employee_id, s.designation || s.role].filter(Boolean).join(' · ')}
                  </Text>
                  {s.check_in_time ? (
                    <Text style={styles.sub}>
                      In {time(s.check_in_time)}{s.check_out_time ? ` · Out ${time(s.check_out_time)}` : ''}{s.method ? ` · ${METHOD[s.method] || s.method}` : ''}{s.late_minutes > 0 ? ` · ${s.late_minutes}m late` : ''}
                    </Text>
                  ) : null}
                </View>
                <View style={[styles.badge, { backgroundColor: st ? st.bg : colors.borderLight }]}>
                  <Text style={[styles.badgeText, { color: st ? st.color : colors.textMuted }]}>{st ? st.label : 'Not marked'}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  dateText: { fontSize: 15, fontWeight: '700', color: colors.text },
  pills: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, paddingVertical: 10, alignItems: 'center' },
  pillNum: { fontSize: 18, fontWeight: '800' },
  pillLabel: { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 12 },
  name: { fontSize: 14, fontWeight: '700', color: colors.text },
  sub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  badgeText: { fontSize: 11, fontWeight: '700' },
});
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  addMonths, subMonths, isToday, parseISO,
} from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Card, Loading, ErrorState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOLIDAY = '#E11D48';
const HOLIDAY_BG = '#FFE4E6';
const STAFF_ROLES = ['teacher', 'incharge', 'staff', 'sub_admin', 'school_admin'];
const METHOD = { manual: 'Marked by admin', app: 'App', geo: 'Location', face: 'Face', face_geo: 'Face + location', biometric: 'Fingerprint' };

// Colleges: attendance is per lecture, so students see a per-subject breakdown.
function LectureAttendance() {
  const [month, setMonth] = useState(new Date());
  const m = format(month, 'M');
  const y = format(month, 'yyyy');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['attendance-lecture', m, y],
    queryFn: async () => (await api.get(`/attendance/student/lecture-summary?month=${m}&year=${y}`)).data?.data,
  });
  const subjects = data?.subjects || [];
  const pct = data?.summary?.percentage || 0;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="My Attendance" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => setMonth(subMonths(month, 1))}><Ionicons name="chevron-back" size={22} color={colors.text} /></TouchableOpacity>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{format(month, 'MMMM yyyy')}</Text>
          <TouchableOpacity onPress={() => setMonth(addMonths(month, 1))}><Ionicons name="chevron-forward" size={22} color={colors.text} /></TouchableOpacity>
        </View>
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : (
          <>
            <Card><Text style={{ fontSize: 28, fontWeight: '800', color: pct >= 75 ? colors.green : colors.red }}>{pct}%</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Overall lecture attendance ({data?.summary?.attended || 0} of {data?.summary?.held || 0} lectures)</Text></Card>
            {subjects.length === 0 ? <Text style={{ color: colors.textLight, textAlign: 'center', marginTop: 24 }}>No lectures recorded this month.</Text> : subjects.map((s) => (
              <Card key={s.subject_id}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>{s.subject_name}</Text>
                  <Text style={{ fontWeight: '800', color: s.percentage >= 75 ? colors.green : colors.red }}>{s.percentage}%</Text>
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{s.attended} attended of {s.held} lectures</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export default function MyAttendance() {
  const { user } = useSelector((s) => s.auth);
  const isStudentSide = ['student', 'parent'].includes(user?.role);
  const { data: mode } = useQuery({
    queryKey: ['attendance-mode'],
    enabled: isStudentSide,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => (await api.get('/attendance/mode')).data?.data?.mode,
  });
  return isStudentSide && mode === 'subject' ? <LectureAttendance /> : <DailyAttendance />;
}

function DailyAttendance() {
  const router = useRouter();
  const { user } = useSelector((s) => s.auth);
  const isStaff = STAFF_ROLES.includes(user?.role);
  const [month, setMonth] = useState(new Date());
  const [picked, setPicked] = useState(null);
  const m = format(month, 'M');
  const y = format(month, 'yyyy');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['attendance-monthly', isStaff ? 'staff' : 'student', m, y],
    queryFn: async () => {
      const endpoint = isStaff
        ? `/attendance/staff/my-monthly?month=${m}&year=${y}`
        : `/attendance/student/monthly?month=${m}&year=${y}`;
      const res = await api.get(endpoint);
      return res.data?.data || res.data;
    },
  });

  const { data: upcoming = [] } = useQuery({
    queryKey: ['holidays-upcoming'],
    queryFn: async () => (await api.get('/attendance/holidays/upcoming')).data?.data || [],
    staleTime: 30 * 60 * 1000,
  });

  const records = data?.records || [];
  const holidays = data?.holidays || [];
  const summary = data?.summary || {};
  const total = summary.total_days || 0;
  const pct = summary.percentage ?? (total ? Math.round(((summary.present || 0) / total) * 100) : 0);

  const recByDate = useMemo(() => Object.fromEntries(records.map((r) => [r.date, r])), [records]);
  const offByDate = useMemo(() => Object.fromEntries(holidays.map((h) => [h.date, h])), [holidays]);

  const monthStart = startOfMonth(month);
  const days = eachDayOfInterval({ start: monthStart, end: endOfMonth(month) });
  const startDow = getDay(monthStart);
  const pad = startDow === 0 ? 6 : startDow - 1;
  const dot = (s) => ({ present: colors.green, absent: colors.red, late: colors.amber, half_day: '#F97316', leave: colors.primary }[s] || 'transparent');

  const pickedKey = picked && format(picked, 'yyyy-MM-dd');
  const pickedRec = pickedKey && recByDate[pickedKey];
  const pickedOff = pickedKey && offByDate[pickedKey];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="My Attendance" />
      {isLoading ? <Loading /> : error ? <ErrorState error={error} onRetry={refetch} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          {isStaff && (
            <TouchableOpacity onPress={() => router.push('/(app)/check-in')} activeOpacity={0.85} style={styles.checkBtn}>
              <Ionicons name="finger-print-outline" size={22} color="#fff" />
              <Text style={styles.checkText}>Check in / out</Text>
              <Ionicons name="chevron-forward" size={18} color="#fff" />
            </TouchableOpacity>
          )}

          <Card>
            <View style={styles.statsRow}>
              <Stat value={total} label="Working days" color={colors.primary} bg={colors.primaryLight} />
              <Stat value={summary.present || 0} label="Present" color={colors.green} bg={colors.greenBg} />
              <Stat value={summary.absent || 0} label="Absent" color={colors.red} bg={colors.redBg} />
              <Stat value={summary.late || 0} label="Late" color={colors.amber} bg={colors.amberBg} />
            </View>
            <View style={{ marginTop: 14 }}>
              <View style={styles.pctRow}>
                <Text style={styles.pctLabel}>Attendance this month</Text>
                <Text style={[styles.pctValue, { color: pct >= 75 ? colors.green : colors.red }]}>{pct}%</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: pct >= 75 ? colors.green : pct >= 60 ? colors.amber : colors.red }]} />
              </View>
              {summary.holidays > 0 && (
                <Text style={styles.note}>{summary.holidays} holiday{summary.holidays > 1 ? 's' : ''} this month — not counted.</Text>
              )}
              {!isStaff && total > 0 && pct < 75 && (
                <View style={styles.warn}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                  <Text style={styles.warnText}>Your attendance is below 75%. This may affect exam eligibility.</Text>
                </View>
              )}
            </View>
          </Card>

          <Card>
            <View style={styles.monthNav}>
              <TouchableOpacity onPress={() => { setMonth(subMonths(month, 1)); setPicked(null); }} accessibilityLabel="Previous month">
                <Ionicons name="chevron-back" size={22} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>{format(month, 'MMMM yyyy')}</Text>
              <TouchableOpacity onPress={() => { setMonth(addMonths(month, 1)); setPicked(null); }} accessibilityLabel="Next month">
                <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={styles.weekRow}>
              {WD.map((d) => <Text key={d} style={styles.weekDay}>{d}</Text>)}
            </View>
            <View style={styles.calendar}>
              {Array.from({ length: pad }).map((_, i) => <View key={`p${i}`} style={styles.cell} />)}
              {days.map((d) => {
                const key = format(d, 'yyyy-MM-dd');
                const rec = recByDate[key];
                const off = offByDate[key];
                const today = isToday(d);
                const isHoliday = off?.kind === 'holiday';
                const isPicked = pickedKey === key;
                return (
                  <TouchableOpacity key={key} style={styles.cell} onPress={() => setPicked(isPicked ? null : d)} accessibilityLabel={`${format(d, 'd MMMM')}${off ? `, ${off.title}` : rec ? `, ${rec.status}` : ''}`}>
                    <View style={[
                      styles.dayCircle,
                      isHoliday && { backgroundColor: HOLIDAY_BG },
                      off?.kind === 'weekly_off' && { backgroundColor: colors.borderLight },
                      today && { backgroundColor: colors.primary },
                      isPicked && { borderWidth: 2, borderColor: colors.primary700 },
                    ]}>
                      <Text style={[
                        styles.dayNum,
                        !rec && !off && !today && { color: colors.textLight },
                        isHoliday && { color: HOLIDAY, fontWeight: '700' },
                        off?.kind === 'weekly_off' && { color: colors.textLight },
                        today && { color: '#fff' },
                      ]}>{format(d, 'd')}</Text>
                    </View>
                    <View style={[styles.dot, { backgroundColor: rec ? dot(rec.status) : isHoliday ? HOLIDAY : 'transparent' }]} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {picked && (
              <View style={styles.detail}>
                <Text style={styles.detailDate}>{format(picked, 'EEEE, d MMMM')}</Text>
                {pickedOff ? (
                  <Text style={[styles.detailText, { color: pickedOff.kind === 'holiday' ? HOLIDAY : colors.textMuted }]}>
                    {pickedOff.kind === 'holiday' ? `🎉 ${pickedOff.title}` : 'Weekly off'}
                  </Text>
                ) : pickedRec ? (
                  <>
                    <Text style={[styles.detailText, { color: dot(pickedRec.status) }]}>
                      {pickedRec.status === 'half_day' ? 'Half day' : pickedRec.status[0].toUpperCase() + pickedRec.status.slice(1)}
                      {pickedRec.late_minutes > 0 ? ` · ${pickedRec.late_minutes} min late` : ''}
                    </Text>
                    {pickedRec.check_in_time && (
                      <Text style={styles.detailSub}>
                        In {format(parseISO(pickedRec.check_in_time), 'h:mm a')}
                        {pickedRec.check_out_time ? ` · Out ${format(parseISO(pickedRec.check_out_time), 'h:mm a')}` : ''}
                        {pickedRec.method ? ` · ${METHOD[pickedRec.method] || pickedRec.method}` : ''}
                      </Text>
                    )}
                    {pickedRec.remarks ? <Text style={styles.detailSub}>{pickedRec.remarks}</Text> : null}
                  </>
                ) : (
                  <Text style={styles.detailSub}>No attendance recorded</Text>
                )}
              </View>
            )}

            <View style={styles.legend}>
              <Legend color={colors.green} label="Present" />
              <Legend color={colors.red} label="Absent" />
              <Legend color={colors.amber} label="Late" />
              <Legend color={HOLIDAY} label="Holiday" />
            </View>
          </Card>

          {upcoming.length > 0 && (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Ionicons name="calendar-outline" size={16} color={HOLIDAY} />
                <Text style={styles.monthTitle}>Upcoming holidays</Text>
              </View>
              {upcoming.slice(0, 6).map((h) => (
                <View key={h.id} style={styles.holRow}>
                  <View style={styles.holDate}>
                    <Text style={styles.holMonth}>{format(parseISO(h.start_date), 'MMM')}</Text>
                    <Text style={styles.holDay}>{format(parseISO(h.start_date), 'd')}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.holTitle}>{h.title}</Text>
                    <Text style={styles.holSub}>
                      {h.start_date === h.end_date
                        ? format(parseISO(h.start_date), 'EEEE')
                        : `${format(parseISO(h.start_date), 'd MMM')} – ${format(parseISO(h.end_date), 'd MMM')}`}
                      {h.description ? ` · ${h.description}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          )}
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
  checkBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 14 },
  checkText: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: radius.md, padding: 10, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 10, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  pctRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  pctLabel: { fontSize: 12, color: colors.textMuted },
  pctValue: { fontSize: 12, fontWeight: '700' },
  track: { height: 10, backgroundColor: colors.borderLight, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  note: { fontSize: 11, color: colors.textMuted, marginTop: 8 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.redBg, borderRadius: radius.md, padding: 8, marginTop: 8 },
  warnText: { flex: 1, fontSize: 11, color: colors.red },
  monthNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  monthTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  weekRow: { flexDirection: 'row' },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 11, color: colors.textLight, fontWeight: '500', marginBottom: 6 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dayNum: { fontSize: 13, fontWeight: '500', color: colors.text },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  detail: { marginTop: 10, backgroundColor: colors.bg, borderRadius: radius.md, padding: 12 },
  detailDate: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  detailText: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  detailSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  legend: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 16, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borderLight },
  holRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.borderLight },
  holDate: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: HOLIDAY_BG, alignItems: 'center', justifyContent: 'center' },
  holMonth: { fontSize: 9, fontWeight: '700', color: HOLIDAY, textTransform: 'uppercase' },
  holDay: { fontSize: 16, fontWeight: '800', color: HOLIDAY, lineHeight: 18 },
  holTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  holSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
});

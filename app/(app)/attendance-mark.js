import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { PrimaryButton, Loading } from '../../src/components/ui';
import Picker from '../../src/components/Picker';
import { colors, radius } from '../../src/theme';

const CYCLE = ['present', 'absent', 'late', 'half_day'];
const STATUS_META = {
  present: { icon: 'checkmark-circle', color: colors.green, bg: colors.greenBg },
  absent: { icon: 'close-circle', color: colors.red, bg: colors.redBg },
  late: { icon: 'time', color: colors.amber, bg: colors.amberBg },
  half_day: { icon: 'contrast', color: '#EA580C', bg: '#FFEDD5' },
};

export default function MarkAttendance() {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [students, setStudents] = useState([]);
  const [cls, setCls] = useState('');
  const [sec, setSec] = useState('');
  const [date] = useState(new Date().toISOString().split('T')[0]);
  const [att, setAtt] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [marked, setMarked] = useState(false);
  const [mode, setMode] = useState('daily');
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubject] = useState('');
  const [classesLoaded, setClassesLoaded] = useState(false);
  const lecture = mode === 'subject';

  useEffect(() => {
    api.get('/school/classes').then((r) => setClasses(r.data.data || [])).catch(() => {}).finally(() => setClassesLoaded(true));
    api.get('/attendance/mode').then((r) => setMode(r.data?.data?.mode === 'subject' ? 'subject' : 'daily')).catch(() => {});
  }, []);
  useEffect(() => {
    if (!cls) return;
    setSec(''); setStudents([]); setSubject(''); setSubjects([]);
    api.get(`/school/sections?class_id=${cls}`).then((r) => setSections(r.data.data || [])).catch(() => {});
  }, [cls]);
  useEffect(() => {
    setSubject(''); setSubjects([]);
    if (!sec || !lecture) return;
    api.get(`/attendance/lecture/subjects?class_id=${cls}&section_id=${sec}`)
      .then((r) => setSubjects(r.data.data || [])).catch(() => setSubjects([]));
  }, [cls, sec, lecture]);
  useEffect(() => {
    if (!cls || !sec) return;
    if (lecture && !subject) { setStudents([]); return; }
    setLoading(true);
    const url = lecture
      ? `/attendance/lecture/get?class_id=${cls}&section_id=${sec}&subject_id=${subject}&date=${date}`
      : `/attendance/student/get?class_id=${cls}&section_id=${sec}&date=${date}`;
    api.get(url)
      .then((r) => {
        const d = r.data.data;
        setStudents(d.students || []);
        setMarked(d.is_marked);
        const a = {};
        (d.students || []).forEach((s) => { a[s.student_id] = s.status || 'present'; });
        setAtt(a);
      })
      .catch(() => Toast.show({ type: 'error', text1: 'Failed to load students' }))
      .finally(() => setLoading(false));
  }, [cls, sec, date, subject, lecture]);

  const toggle = (id) => {
    const cur = att[id] || 'present';
    setAtt({ ...att, [id]: CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length] });
  };
  const markAll = (status) => {
    const u = {}; students.forEach((s) => { u[s.student_id] = status; }); setAtt(u);
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      await api.post(lecture ? '/attendance/lecture/mark' : '/attendance/student/mark', {
        class_id: parseInt(cls), section_id: parseInt(sec), date,
        ...(lecture ? { subject_id: parseInt(subject) } : {}),
        attendance: Object.entries(att).map(([student_id, status]) => ({ student_id: parseInt(student_id), status })),
      });
      Toast.show({ type: 'success', text1: 'Attendance saved!' });
      setMarked(true);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to save' });
    } finally { setSubmitting(false); }
  };

  const stats = {
    present: Object.values(att).filter((v) => v === 'present').length,
    absent: Object.values(att).filter((v) => v === 'absent').length,
    late: Object.values(att).filter((v) => v === 'late').length,
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Mark Attendance" />
      <View style={styles.filters}>
        <Picker label="Class" value={cls} onChange={setCls} options={classes.map((c) => ({ label: c.name, value: String(c.id) }))} placeholder="Class" />
        <Picker label="Section" value={sec} onChange={setSec} options={sections.map((s) => ({ label: s.name, value: String(s.id) }))} placeholder="Section" />
      </View>
      {lecture ? (
        <View style={styles.filters}>
          <Picker label="Subject" value={subject} onChange={setSubject} options={subjects.map((s) => ({ label: s.name, value: String(s.id) }))} placeholder="Subject (this lecture)" />
        </View>
      ) : null}
      <Text style={styles.dateText}>Date: {date}{marked ? '  ·  Already marked' : ''}</Text>

      {loading ? <Loading /> : students.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyText}>{classesLoaded && classes.length === 0 ? 'No classes are assigned to you yet. Please ask the admin to assign your classes.' : lecture ? 'Select class, section and subject to load students' : 'Select class and section to load students'}</Text></View>
      ) : (
        <>
          <View style={styles.quickRow}>
            <TouchableOpacity style={[styles.quickBtn, { backgroundColor: colors.greenBg }]} onPress={() => markAll('present')}>
              <Text style={[styles.quickText, { color: colors.green }]}>All Present</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.quickBtn, { backgroundColor: colors.redBg }]} onPress={() => markAll('absent')}>
              <Text style={[styles.quickText, { color: colors.red }]}>All Absent</Text>
            </TouchableOpacity>
            <Text style={styles.counts}>P:{stats.present} A:{stats.absent} L:{stats.late}</Text>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 8 }}>
            {students.map((s) => {
              const st = att[s.student_id] || 'present';
              const meta = STATUS_META[st];
              return (
                <TouchableOpacity key={s.student_id} style={[styles.student, { backgroundColor: meta.bg, borderColor: meta.color + '55' }]} onPress={() => toggle(s.student_id)}>
                  <Text style={styles.roll}>{s.roll_number || '#'}</Text>
                  <Text style={styles.sName}>{s.name || `Student #${s.student_id}`}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={[styles.sStatus, { color: meta.color }]}>{st}</Text>
                    <Ionicons name={meta.icon} size={22} color={meta.color} />
                  </View>
                </TouchableOpacity>
              );
            })}
            <PrimaryButton title={marked ? 'Update Attendance' : 'Save Attendance'} loading={submitting} onPress={submit} style={{ marginTop: 12 }} />
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 4 },
  dateText: { fontSize: 12, color: colors.textMuted, paddingHorizontal: 16, marginBottom: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: colors.textLight, fontSize: 13 },
  quickRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  quickBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  quickText: { fontSize: 12, fontWeight: '600' },
  counts: { marginLeft: 'auto', fontSize: 12, color: colors.textMuted },
  student: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1 },
  roll: { width: 28, fontSize: 13, fontWeight: '600', color: colors.textMuted },
  sName: { flex: 1, fontSize: 14, color: colors.text },
  sStatus: { fontSize: 11, textTransform: 'capitalize' },
});

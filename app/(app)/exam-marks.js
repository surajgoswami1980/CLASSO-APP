import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { PrimaryButton, Loading } from '../../src/components/ui';
import Picker from '../../src/components/Picker';
import { colors, radius } from '../../src/theme';

function grade(pct) {
  if (pct >= 91) return 'A+'; if (pct >= 81) return 'A'; if (pct >= 71) return 'B+';
  if (pct >= 61) return 'B'; if (pct >= 51) return 'C+'; if (pct >= 41) return 'C';
  if (pct >= 33) return 'D'; return 'F';
}

export default function ExamMarks() {
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [absent, setAbsent] = useState({});
  const [exam, setExam] = useState('');
  const [cls, setCls] = useState('');
  const [sec, setSec] = useState('');
  const [subject, setSubject] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/exam/list').then((r) => setExams(r.data.data || [])).catch(() => {});
    api.get('/school/classes').then((r) => setClasses(r.data.data || [])).catch(() => {});
  }, []);
  useEffect(() => {
    if (cls) {
      setSec(''); setSections([]);
      api.get(`/school/sections?class_id=${cls}`).then((r) => setSections(r.data.data || [])).catch(() => {});
    }
  }, [cls]);
  useEffect(() => {
    setSubject(''); setSubjects([]); setStudents([]);
    if (exam && cls) api.get(`/exam/subjects?exam_id=${exam}&class_id=${cls}`).then((r) => setSubjects(r.data.data || [])).catch(() => {});
  }, [exam, cls]);
  useEffect(() => {
    if (!exam || !subject || !cls || !sec) return;
    setLoading(true);
    api.get('/exam/marks/entry-data', { params: { exam_id: exam, exam_subject_id: subject, class_id: cls, section_id: sec } })
      .then((r) => {
        const d = r.data.data;
        setStudents(d.students || []);
        const e = {}; const a = {};
        (d.students || []).forEach((s) => {
          if (s.is_absent) a[s.student_id] = true;
          else if (s.marks_obtained !== null && s.marks_obtained !== undefined) e[s.student_id] = String(Number(s.marks_obtained));
        });
        setMarks(e); setAbsent(a);
      })
      .catch(() => Toast.show({ type: 'error', text1: 'Failed to load' }))
      .finally(() => setLoading(false));
  }, [exam, subject, cls, sec]);

  const setMark = (id, v) => {
    if (v === '' || (!isNaN(v) && Number(v) >= 0 && Number(v) <= maxMarks)) setMarks({ ...marks, [id]: v });
  };
  const toggleAbsent = (id) => setAbsent({ ...absent, [id]: !absent[id] });

  const filledCount = students.filter((s) => absent[s.student_id] || (marks[s.student_id] ?? '') !== '').length;

  const submit = async () => {
    const rows = students
      .filter((s) => absent[s.student_id] || (marks[s.student_id] ?? '') !== '')
      .map((s) => absent[s.student_id]
        ? { student_id: s.student_id, is_absent: true }
        : { student_id: s.student_id, marks_obtained: Number(marks[s.student_id]) });
    if (!rows.length) return Toast.show({ type: 'error', text1: 'Enter at least one mark' });
    setSubmitting(true);
    try {
      await api.post('/exam/marks/enter', { exam_id: parseInt(exam), exam_subject_id: parseInt(subject), marks: rows });
      Toast.show({ type: 'success', text1: `Marks saved for ${rows.length} students` });
    } catch (err) {
      const m = err.response?.data?.message;
      Toast.show({ type: 'error', text1: Array.isArray(m) ? m[0] : (m || 'Failed to save') });
    } finally { setSubmitting(false); }
  };

  const noSubjects = exam && cls && subjects.length === 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Enter Marks" />
      <View style={styles.filters}>
        <Picker label="Exam" value={exam} onChange={setExam} options={exams.map((e) => ({ label: e.name, value: String(e.id) }))} placeholder="Exam" />
        <Picker label="Class" value={cls} onChange={setCls} options={classes.map((c) => ({ label: c.name, value: String(c.id) }))} placeholder="Class" />
      </View>
      <View style={styles.filters}>
        <Picker label="Section" value={sec} onChange={setSec} options={sections.map((s) => ({ label: s.name, value: String(s.id) }))} placeholder="Section" />
        <Picker
          label="Subject" value={subject}
          onChange={(v) => { setSubject(v); const s = subjects.find((x) => String(x.id) === String(v)); if (s) setMaxMarks(Number(s.max_marks) || 100); }}
          options={subjects.map((s) => ({ label: `${s.subject_name} (${Number(s.max_marks)})`, value: String(s.id) }))}
          placeholder="Subject"
        />
      </View>

      {loading ? <Loading /> : noSubjects ? (
        <View style={styles.empty}><Text style={styles.emptyText}>No subjects are set for this class in this exam. Ask the school admin to choose them first.</Text></View>
      ) : students.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyText}>Select exam, class, section & subject</Text></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 6 }}>
          <Text style={styles.maxLabel}>Max Marks: {maxMarks} · Filled: {filledCount}/{students.length}</Text>
          {students.map((s) => {
            const isAbs = !!absent[s.student_id];
            const v = marks[s.student_id] || '';
            const g = isAbs ? 'AB' : v !== '' ? grade((Number(v) / maxMarks) * 100) : '-';
            return (
              <View key={s.student_id} style={[styles.markRow, isAbs && { opacity: 0.7 }]}>
                <Text style={styles.roll}>{s.roll_number || '#'}</Text>
                <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
                <TextInput
                  style={[styles.input, isAbs && { backgroundColor: colors.borderLight }]}
                  keyboardType="numeric"
                  editable={!isAbs}
                  value={isAbs ? '' : v}
                  placeholder="—"
                  placeholderTextColor={colors.textLight}
                  onChangeText={(t) => setMark(s.student_id, t)}
                />
                <TouchableOpacity
                  onPress={() => toggleAbsent(s.student_id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isAbs }}
                  accessibilityLabel={`${s.name} absent`}
                  style={[styles.absBtn, isAbs && { backgroundColor: colors.redBg, borderColor: colors.red }]}
                >
                  <Text style={[styles.absText, isAbs && { color: colors.red }]}>AB</Text>
                </TouchableOpacity>
                <Text style={styles.grade}>{g}</Text>
              </View>
            );
          })}
          <PrimaryButton title="Save Marks" loading={submitting} onPress={submit} color={colors.purple} style={{ marginTop: 12 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyText: { color: colors.textLight, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  maxLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  markRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderLight, paddingHorizontal: 12, paddingVertical: 8 },
  roll: { width: 28, fontSize: 12, color: colors.textMuted },
  name: { flex: 1, fontSize: 13, fontWeight: '500', color: colors.text },
  input: { width: 60, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingVertical: 6, textAlign: 'center', fontSize: 14, color: colors.text },
  absBtn: { minWidth: 34, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm },
  absText: { fontSize: 11, fontWeight: '800', color: colors.textMuted },
  grade: { width: 28, textAlign: 'center', fontSize: 13, fontWeight: '700', color: colors.textMuted },
});

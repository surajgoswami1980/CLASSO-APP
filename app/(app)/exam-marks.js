import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, StyleSheet } from 'react-native';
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
  useEffect(() => { if (cls) { setSec(''); api.get(`/school/sections?class_id=${cls}`).then((r) => setSections(r.data.data || [])).catch(() => {}); } }, [cls]);
  useEffect(() => {
    if (exam && cls) api.get(`/exam/subjects?exam_id=${exam}&class_id=${cls}`).then((r) => setSubjects(r.data.data || [])).catch(() => {});
  }, [exam, cls]);
  useEffect(() => {
    if (!exam || !subject || !cls || !sec) return;
    setLoading(true);
    api.get('/exam/marks/entry-data', { params: { exam_id: exam, exam_subject_id: subject, class_id: cls, section_id: sec } })
      .then((r) => {
        const d = r.data.data;
        setStudents(d.students || []);
        const e = {};
        (d.students || []).forEach((s) => { if (s.marks_obtained !== null && s.marks_obtained !== undefined) e[s.student_id] = String(s.marks_obtained); });
        setMarks(e);
      })
      .catch(() => Toast.show({ type: 'error', text1: 'Failed to load' }))
      .finally(() => setLoading(false));
  }, [exam, subject, cls, sec]);

  const setMark = (id, v) => {
    if (v === '' || (!isNaN(v) && Number(v) >= 0 && Number(v) <= maxMarks)) setMarks({ ...marks, [id]: v });
  };

  const submit = async () => {
    const filled = Object.entries(marks).filter(([, v]) => v !== '');
    if (!filled.length) return Toast.show({ type: 'error', text1: 'Enter at least one mark' });
    setSubmitting(true);
    try {
      await api.post('/exam/marks/enter', {
        exam_id: parseInt(exam), exam_subject_id: parseInt(subject), max_marks: maxMarks,
        marks: filled.map(([student_id, value]) => ({ student_id: parseInt(student_id), marks_obtained: Number(value) })),
      });
      Toast.show({ type: 'success', text1: `Marks saved for ${filled.length} students` });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to save' });
    } finally { setSubmitting(false); }
  };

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
          onChange={(v) => { setSubject(v); const s = subjects.find((x) => String(x.id) === String(v)); if (s) setMaxMarks(s.max_marks || 100); }}
          options={subjects.map((s) => ({ label: `${s.subject_name} (${s.max_marks})`, value: String(s.id) }))}
          placeholder="Subject"
        />
      </View>

      {loading ? <Loading /> : students.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyText}>Select exam, class, section & subject</Text></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 6 }}>
          <Text style={styles.maxLabel}>Max Marks: {maxMarks} · Filled: {Object.values(marks).filter((v) => v !== '').length}/{students.length}</Text>
          {students.map((s) => {
            const v = marks[s.student_id] || '';
            const g = v !== '' ? grade((Number(v) / maxMarks) * 100) : '-';
            return (
              <View key={s.student_id} style={styles.markRow}>
                <Text style={styles.roll}>{s.roll_number || '#'}</Text>
                <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={v}
                  placeholder="—"
                  placeholderTextColor={colors.textLight}
                  onChangeText={(t) => setMark(s.student_id, t)}
                />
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
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: colors.textLight, fontSize: 13 },
  maxLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  markRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderLight, paddingHorizontal: 12, paddingVertical: 8 },
  roll: { width: 28, fontSize: 12, color: colors.textMuted },
  name: { flex: 1, fontSize: 13, fontWeight: '500', color: colors.text },
  input: { width: 64, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingVertical: 6, textAlign: 'center', fontSize: 14, color: colors.text },
  grade: { width: 28, textAlign: 'center', fontSize: 13, fontWeight: '700', color: colors.textMuted },
});

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api, { apiBaseUrl } from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Card, Loading, EmptyState } from '../../src/components/ui';
import Picker from '../../src/components/Picker';
import { colors, radius } from '../../src/theme';

const gradeColor = (g) => {
  if (g === 'A+' || g === 'A') return { color: colors.green, bg: colors.greenBg };
  if (g === 'B+' || g === 'B') return { color: colors.primary, bg: colors.primaryLight };
  if (g === 'C+' || g === 'C') return { color: colors.amber, bg: colors.amberBg };
  if (g === 'D') return { color: '#EA580C', bg: '#FFEDD5' };
  if (g === 'F') return { color: colors.red, bg: colors.redBg };
  return { color: colors.textMuted, bg: colors.borderLight };
};

export default function ExamResults() {
  const { user } = useSelector((s) => s.auth);
  const role = user?.role;
  const isTeacher = role === 'teacher' || role === 'incharge' || role === 'school-admin' || role === 'sub-admin';

  const [exams, setExams] = useState([]);
  const [exam, setExam] = useState('');

  // Teacher class picker
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [cls, setCls] = useState('');
  const [sec, setSec] = useState('');
  const [students, setStudents] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  // The student whose report card is open (teacher drill-in, or self for a student)
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  // Exams list (teachers see all, students see only published)
  useEffect(() => {
    api.get('/exam/list')
      .then((r) => {
        const list = r.data.data || [];
        setExams(isTeacher ? list : list.filter((e) => e.is_published));
      })
      .catch(() => {});
    if (isTeacher) {
      api.get('/school/classes').then((r) => setClasses(r.data.data || [])).catch(() => {});
    }
  }, [isTeacher]);

  // Teacher: load sections when class changes
  useEffect(() => {
    if (!isTeacher || !cls) return;
    setSec(''); setStudents([]); setSelectedStudent(null); setReport(null);
    api.get(`/school/sections?class_id=${cls}`).then((r) => setSections(r.data.data || [])).catch(() => {});
  }, [cls, isTeacher]);

  // Teacher: load the class's students
  useEffect(() => {
    if (!isTeacher || !cls || !sec) return;
    setListLoading(true);
    setSelectedStudent(null); setReport(null);
    api.get('/student/list', { params: { class_id: cls, section_id: sec, status: 'active' } })
      .then((r) => setStudents(r.data.data || r.data.students || []))
      .catch(() => Toast.show({ type: 'error', text1: 'Failed to load students' }))
      .finally(() => setListLoading(false));
  }, [cls, sec, isTeacher]);

  // Resolve which student's report to load.
  const activeStudentId = isTeacher ? selectedStudent?.id : (user?.student_id || user?.id);

  // Load report card when exam (and student) are chosen.
  useEffect(() => {
    if (!exam || !activeStudentId) { setReport(null); return; }
    setLoading(true);
    api.get(`/exam/report-card/${activeStudentId}?exam_id=${exam}`)
      .then((r) => setReport(r.data.data))
      .catch(() => { Toast.show({ type: 'error', text1: 'Failed to load results' }); setReport(null); })
      .finally(() => setLoading(false));
  }, [exam, activeStudentId]);

  const downloadPdf = () => {
    Linking.openURL(`${apiBaseUrl}/exam/report-card/${activeStudentId}/pdf?exam_id=${exam}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Exam Results" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Picker label={null} value={exam} onChange={setExam} placeholder="Select Exam"
          options={exams.map((e) => ({ label: `${e.name} (${e.exam_type})`, value: String(e.id) }))} />

        {/* Teacher: pick a class/section, then a student */}
        {isTeacher && (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Picker label={null} value={cls} onChange={setCls} placeholder="Class"
                  options={classes.map((c) => ({ label: c.name, value: String(c.id) }))} />
              </View>
              <View style={{ flex: 1 }}>
                <Picker label={null} value={sec} onChange={setSec} placeholder="Section"
                  options={sections.map((s) => ({ label: s.name, value: String(s.id) }))} />
              </View>
            </View>

            {/* Student list — tap to view that student's report card */}
            {cls && sec && !selectedStudent && (
              listLoading ? <Loading /> : students.length === 0 ? (
                <EmptyState icon="people-outline" title="No students" subtitle="This class/section has no active students." />
              ) : (
                <Card>
                  <Text style={styles.cardTitle}>Students ({students.length})</Text>
                  {students.map((st) => (
                    <TouchableOpacity key={st.id} style={styles.studentRow}
                      onPress={() => { if (!exam) { Toast.show({ type: 'error', text1: 'Select an exam first' }); return; } setSelectedStudent(st); }}>
                      <View style={styles.rollBadge}><Text style={styles.rollText}>{st.roll_number || '-'}</Text></View>
                      <Text style={styles.studentName}>{st.name || st.user?.name}</Text>
                      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
                    </TouchableOpacity>
                  ))}
                </Card>
              )
            )}

            {/* Back to the student list */}
            {selectedStudent && (
              <TouchableOpacity style={styles.backToList} onPress={() => { setSelectedStudent(null); setReport(null); }}>
                <Ionicons name="arrow-back" size={16} color={colors.primary} />
                <Text style={styles.backToListText}>Back to student list · {selectedStudent.name || selectedStudent.user?.name}</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {/* Report card — shown for a student (own) or a teacher's selected student */}
        {loading ? <Loading /> : report ? (
          <>
            <View style={styles.summary}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View>
                  <Text style={styles.sExam}>{report.exam.name}</Text>
                  <Text style={styles.sPct}>{report.summary.percentage}%</Text>
                </View>
                <View style={[styles.resultBadge, { backgroundColor: report.summary.result === 'PASS' ? 'rgba(34,197,94,0.2)' : report.summary.result === 'PENDING' ? 'rgba(245,158,11,0.25)' : 'rgba(239,68,68,0.2)' }]}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>{report.summary.result}</Text>
                </View>
              </View>
              <View style={styles.sStats}>
                <View><Text style={styles.sStatLabel}>Marks</Text><Text style={styles.sStatVal}>{report.summary.total_marks_obtained}/{report.summary.total_max_marks}</Text></View>
                <View><Text style={styles.sStatLabel}>Grade</Text><Text style={styles.sStatVal}>{report.summary.overall_grade}</Text></View>
                <View><Text style={styles.sStatLabel}>Rank</Text><Text style={styles.sStatVal}>#{report.summary.rank || '-'}</Text></View>
              </View>
            </View>

            <TouchableOpacity style={styles.pdfBtn} onPress={downloadPdf}>
              <Ionicons name="download-outline" size={18} color={colors.primary} />
              <Text style={styles.pdfText}>Download PDF Report Card</Text>
            </TouchableOpacity>

            <Card>
              <Text style={styles.cardTitle}>Subject-wise Performance</Text>
              {report.subjects.map((sub, i) => {
                const gc = gradeColor(sub.grade);
                return (
                  <View key={i} style={styles.subjRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.subjName}>{sub.subject_name}</Text>
                      <Text style={styles.subjMeta}>Max: {sub.max_marks} · Pass: {sub.passing_marks || 33}</Text>
                    </View>
                    <Text style={styles.subjMarks}>{sub.is_absent ? 'AB' : (sub.marks_obtained ?? '-')}</Text>
                    <View style={[styles.gradeBadge, { backgroundColor: gc.bg }]}><Text style={{ color: gc.color, fontSize: 11, fontWeight: '700' }}>{sub.grade}</Text></View>
                    <Ionicons name={sub.marks_obtained === null && !sub.is_absent ? 'remove' : sub.passed ? 'checkmark' : 'close'} size={16} color={sub.marks_obtained === null && !sub.is_absent ? colors.textLight : sub.passed ? colors.green : colors.red} />
                  </View>
                );
              })}
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Class Comparison</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View><Text style={styles.subjMeta}>{isTeacher ? 'Student' : 'You'}</Text><Text style={[styles.sStatVal, { color: colors.primary }]}>{report.summary.percentage}%</Text></View>
                <View style={styles.cmpTrack}><View style={[styles.cmpFill, { width: `${report.summary.percentage}%` }]} /></View>
                <View><Text style={styles.subjMeta}>Avg</Text><Text style={styles.sStatVal}>{report.summary.class_average}%</Text></View>
              </View>
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  summary: { backgroundColor: colors.purple, borderRadius: radius.xl, padding: 20 },
  sExam: { color: '#E9D5FF', fontSize: 13 },
  sPct: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 4 },
  resultBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.md },
  sStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' },
  sStatLabel: { color: '#E9D5FF', fontSize: 11 },
  sStatVal: { color: '#fff', fontSize: 15, fontWeight: '700' },
  pdfBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primaryLight, borderRadius: radius.lg, paddingVertical: 12 },
  pdfText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 10 },
  subjRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  subjName: { fontSize: 13, fontWeight: '600', color: colors.text },
  subjMeta: { fontSize: 11, color: colors.textLight, marginTop: 1 },
  subjMarks: { fontSize: 14, fontWeight: '700', color: colors.text },
  gradeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  cmpTrack: { flex: 1, height: 8, backgroundColor: colors.borderLight, borderRadius: 4, overflow: 'hidden' },
  cmpFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  rollBadge: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  rollText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  studentName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  backToList: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  backToListText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
});

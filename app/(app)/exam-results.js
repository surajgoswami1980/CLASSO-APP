import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api, { apiBaseUrl } from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Card, Loading } from '../../src/components/ui';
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
  const [exams, setExams] = useState([]);
  const [exam, setExam] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/exam/list').then((r) => setExams((r.data.data || []).filter((e) => e.is_published))).catch(() => {});
  }, []);
  useEffect(() => {
    if (!exam) return;
    setLoading(true);
    const sid = user?.student_id || user?.id;
    api.get(`/exam/report-card/${sid}?exam_id=${exam}`)
      .then((r) => setReport(r.data.data))
      .catch(() => { Toast.show({ type: 'error', text1: 'Failed to load results' }); setReport(null); })
      .finally(() => setLoading(false));
  }, [exam]);

  const downloadPdf = () => {
    const sid = user?.student_id || user?.id;
    Linking.openURL(`${apiBaseUrl}/exam/report-card/${sid}/pdf?exam_id=${exam}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Exam Results" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Picker label={null} value={exam} onChange={setExam} placeholder="Select Exam to view results"
          options={exams.map((e) => ({ label: `${e.name} (${e.exam_type})`, value: String(e.id) }))} />

        {loading ? <Loading /> : report ? (
          <>
            <View style={styles.summary}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View>
                  <Text style={styles.sExam}>{report.exam.name}</Text>
                  <Text style={styles.sPct}>{report.summary.percentage}%</Text>
                </View>
                <View style={[styles.resultBadge, { backgroundColor: report.summary.result === 'PASS' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)' }]}>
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
                    <Text style={styles.subjMarks}>{sub.marks_obtained ?? '-'}</Text>
                    <View style={[styles.gradeBadge, { backgroundColor: gc.bg }]}><Text style={{ color: gc.color, fontSize: 11, fontWeight: '700' }}>{sub.grade}</Text></View>
                    <Ionicons name={sub.passed ? 'checkmark' : 'close'} size={16} color={sub.passed ? colors.green : colors.red} />
                  </View>
                );
              })}
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Class Comparison</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View><Text style={styles.subjMeta}>You</Text><Text style={[styles.sStatVal, { color: colors.primary }]}>{report.summary.percentage}%</Text></View>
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
});

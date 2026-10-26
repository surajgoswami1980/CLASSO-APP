import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, Modal, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api, { apiBaseUrl } from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, EmptyState, PrimaryButton, Badge } from '../../src/components/ui';
import Picker from '../../src/components/Picker';
import { pickDocument, uploadFile } from '../../src/services/upload';
import { colors, radius } from '../../src/theme';

const assetUrl = (p) => (!p ? null : (p.startsWith('http') ? p : `${(apiBaseUrl || '').replace(/\/$/, '')}/../storage/${p}`));

export default function Assignments() {
  const { user } = useSelector((s) => s.auth);
  const qc = useQueryClient();
  const role = user?.role;
  const isTeacher = role === 'teacher' || role === 'incharge' || role === 'school-admin' || role === 'sub-admin';
  const isStudent = role === 'student' || role === 'parent';

  const [showForm, setShowForm] = useState(false);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState({ class_id: '', section_id: '', subject_id: '', title: '', topic: '', description: '', due_date: '', max_marks: '100' });

  // Student submit modal
  const [submitFor, setSubmitFor] = useState(null);
  const [submitText, setSubmitText] = useState('');
  const [submitUrl, setSubmitUrl] = useState('');
  const [submitFileName, setSubmitFileName] = useState('');
  const [uploading, setUploading] = useState(false);

  // Teacher grade modal
  const [gradeFor, setGradeFor] = useState(null);

  useEffect(() => {
    if (isTeacher) {
      api.get('/school/classes').then((r) => setClasses(r.data.data || [])).catch(() => {});
      api.get('/school/subjects').then((r) => setSubjects(r.data.data || [])).catch(() => {});
    }
  }, [isTeacher]);
  useEffect(() => {
    if (form.class_id) api.get(`/school/sections?class_id=${form.class_id}`).then((r) => setSections(r.data.data || [])).catch(() => {});
  }, [form.class_id]);

  const { data, isLoading } = useQuery({
    queryKey: ['assignments', role],
    queryFn: async () => (await api.get(isStudent ? '/assignment/student/list' : '/assignment/list')).data?.data || [],
  });

  const createM = useMutation({
    mutationFn: async (d) => (await api.post('/assignment/create', d)).data,
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Assignment created!' }); qc.invalidateQueries({ queryKey: ['assignments'] }); setShowForm(false); setForm({ class_id: '', section_id: '', subject_id: '', title: '', topic: '', description: '', due_date: '', max_marks: '100' }); },
    onError: (e) => Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' }),
  });
  const deleteM = useMutation({
    mutationFn: async (id) => { await api.delete(`/assignment/${id}`); },
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Deleted' }); qc.invalidateQueries({ queryKey: ['assignments'] }); },
  });
  const submitM = useMutation({
    mutationFn: async ({ id, body }) => (await api.post(`/assignment/${id}/submit`, body)).data,
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Submitted!' }); qc.invalidateQueries({ queryKey: ['assignments'] }); setSubmitFor(null); setSubmitText(''); setSubmitUrl(''); setSubmitFileName(''); },
    onError: (e) => Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed to submit' }),
  });

  const pickAndUpload = async () => {
    try {
      const asset = await pickDocument();
      if (!asset) return;
      setUploading(true);
      const result = await uploadFile(asset, 'submissions');
      setSubmitUrl(result.url);
      setSubmitFileName(result.name || asset.name || 'Attached file');
      Toast.show({ type: 'success', text1: 'File attached' });
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || e.message || 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const create = () => {
    if (!form.title || !form.class_id || !form.section_id || !form.due_date) return Toast.show({ type: 'error', text1: 'Fill required fields' });
    createM.mutate({ ...form, class_id: parseInt(form.class_id), section_id: parseInt(form.section_id), subject_id: parseInt(form.subject_id) || 0, max_marks: parseInt(form.max_marks) || 100 });
  };
  const doSubmit = () => {
    if (!submitText.trim() && !submitUrl.trim()) return Toast.show({ type: 'error', text1: 'Add a description or a file link' });
    const type = /\.pdf($|\?)/i.test(submitUrl) ? 'pdf' : (/\.(png|jpe?g|webp)($|\?)/i.test(submitUrl) ? 'image' : (submitUrl ? 'doc' : null));
    submitM.mutate({ id: submitFor.id, body: { description: submitText, attachment_url: submitUrl || null, attachment_type: type } });
  };
  const confirmDelete = (id) => Alert.alert('Delete assignment?', '', [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteM.mutate(id) }]);

  const assignments = data || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Assignments" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {isTeacher && (
          <TouchableOpacity style={styles.createToggle} onPress={() => setShowForm(!showForm)}>
            <Ionicons name={showForm ? 'close' : 'add'} size={18} color="#fff" />
            <Text style={styles.createText}>{showForm ? 'Cancel' : 'Create Assignment'}</Text>
          </TouchableOpacity>
        )}

        {showForm && isTeacher && (
          <View style={styles.form}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Picker label="Class" value={form.class_id} onChange={(v) => setForm({ ...form, class_id: v, section_id: '' })} options={classes.map((c) => ({ label: c.name, value: String(c.id) }))} />
              <Picker label="Section" value={form.section_id} onChange={(v) => setForm({ ...form, section_id: v })} options={sections.map((s) => ({ label: s.name, value: String(s.id) }))} />
            </View>
            <Picker label="Subject" value={form.subject_id} onChange={(v) => setForm({ ...form, subject_id: v })} options={subjects.filter((s) => String(s.class_id) === String(form.class_id)).map((s) => ({ label: s.name, value: String(s.id) }))} />
            <Field label="Title" value={form.title} onChange={(t) => setForm({ ...form, title: t })} />
            <Field label="Topic" value={form.topic} onChange={(t) => setForm({ ...form, topic: t })} />
            <Field label="Description" value={form.description} onChange={(t) => setForm({ ...form, description: t })} multiline />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Due Date (YYYY-MM-DD)" value={form.due_date} onChange={(t) => setForm({ ...form, due_date: t })} half />
              <Field label="Max Marks" value={form.max_marks} onChange={(t) => setForm({ ...form, max_marks: t })} half keyboardType="numeric" />
            </View>
            <PrimaryButton title="Create Assignment" loading={createM.isPending} onPress={create} />
          </View>
        )}

        {isLoading ? <Loading /> : assignments.length === 0 ? (
          <EmptyState icon="document-text-outline" title="No Assignments" subtitle={isTeacher ? 'Create your first assignment' : 'No assignments yet'} />
        ) : assignments.map((a) => {
          const pastDue = new Date(a.due_date) < new Date();
          const sub = a.submission;
          const st = a.effective_status || (sub?.status) || (pastDue ? 'missed' : 'pending');
          const statusMeta = {
            pending: { label: pastDue ? 'Missed' : 'To do', color: pastDue ? colors.red : '#EA580C', bg: pastDue ? colors.redBg : '#FFEDD5' },
            submitted: { label: 'Submitted', color: colors.primary, bg: colors.primaryLight },
            graded: { label: 'Graded', color: colors.green, bg: colors.greenBg },
            missed: { label: 'Missed', color: colors.red, bg: colors.redBg },
          }[st] || { label: st, color: colors.textMuted, bg: colors.borderLight };

          return (
            <View key={a.id} style={styles.item}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{a.title}</Text>
                {a.topic ? <Text style={styles.itemTopic}>{a.topic}</Text> : null}
                {a.description ? <Text style={styles.itemDesc} numberOfLines={2}>{a.description}</Text> : null}
                <View style={styles.itemMeta}>
                  <Ionicons name="calendar-outline" size={13} color={colors.textLight} />
                  <Text style={styles.metaText}>Due {a.due_date ? format(new Date(a.due_date), 'MMM dd, yyyy') : 'N/A'}</Text>
                  {a.max_marks ? <Text style={styles.metaText}>· {a.max_marks} marks</Text> : null}
                </View>
                {a.attachment_url ? (
                  <TouchableOpacity onPress={() => Linking.openURL(assetUrl(a.attachment_url))} style={styles.attachLink}>
                    <Ionicons name="attach-outline" size={14} color={colors.primary} />
                    <Text style={styles.attachText}>View attachment</Text>
                  </TouchableOpacity>
                ) : null}

                {/* Student: marks + submit */}
                {isStudent && (
                  <View style={{ marginTop: 10 }}>
                    {st === 'graded' && sub ? (
                      <View style={styles.marksBox}>
                        <Text style={styles.marksText}>Marks: {sub.marks} / {a.max_marks}</Text>
                        {sub.feedback ? <Text style={styles.feedback}>“{sub.feedback}”</Text> : null}
                      </View>
                    ) : (st === 'submitted') ? (
                      <Text style={styles.submittedNote}>Submitted{sub?.is_late ? ' (late)' : ''} — awaiting marks</Text>
                    ) : (!pastDue) ? (
                      <TouchableOpacity style={styles.submitBtn} onPress={() => { setSubmitFor(a); setSubmitText(sub?.description || ''); setSubmitUrl(sub?.attachment_url || ''); }}>
                        <Ionicons name="cloud-upload-outline" size={15} color="#fff" />
                        <Text style={styles.submitBtnText}>Submit</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={[styles.submittedNote, { color: colors.red }]}>Not submitted — marked 0</Text>
                    )}
                  </View>
                )}
              </View>

              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Badge text={statusMeta.label} color={statusMeta.color} bg={statusMeta.bg} />
                {isTeacher && (
                  <>
                    <TouchableOpacity onPress={() => setGradeFor(a)}><Ionicons name="create-outline" size={18} color={colors.primary} /></TouchableOpacity>
                    <TouchableOpacity onPress={() => confirmDelete(a.id)}><Ionicons name="trash-outline" size={18} color={colors.red} /></TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Student submit modal */}
      <Modal visible={!!submitFor} transparent animationType="fade" onRequestClose={() => setSubmitFor(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Submit: {submitFor?.title}</Text>
            <Field label="Your answer / notes" value={submitText} onChange={setSubmitText} multiline />

            <TouchableOpacity style={styles.attachBtn} onPress={pickAndUpload} disabled={uploading}>
              <Ionicons name={uploading ? 'hourglass-outline' : 'attach-outline'} size={18} color={colors.primary} />
              <Text style={styles.attachBtnText}>
                {uploading ? 'Uploading…' : (submitFileName ? 'Replace attached file' : 'Attach a file (PDF / image)')}
              </Text>
            </TouchableOpacity>
            {submitFileName ? (
              <View style={styles.attachedRow}>
                <Ionicons name="document-attach-outline" size={16} color={colors.success || '#16A34A'} />
                <Text style={styles.attachedName} numberOfLines={1}>{submitFileName}</Text>
                <TouchableOpacity onPress={() => { setSubmitUrl(''); setSubmitFileName(''); }}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            ) : null}

            <Field label="Or paste a file link (optional)" value={submitUrl} onChange={(t) => { setSubmitUrl(t); setSubmitFileName(''); }} />
            <Text style={styles.hint}>Attach a file from your device, paste a shareable link, or just type your answer.</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setSubmitFor(null)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
              <View style={{ flex: 1 }}><PrimaryButton title="Submit" loading={submitM.isPending} onPress={doSubmit} /></View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Teacher grade modal */}
      {gradeFor && <GradeModal assignment={gradeFor} onClose={() => { setGradeFor(null); qc.invalidateQueries({ queryKey: ['assignments'] }); }} />}
    </SafeAreaView>
  );
}

function GradeModal({ assignment, onClose }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['submissions', assignment.id],
    queryFn: async () => (await api.get(`/assignment/${assignment.id}/submissions`)).data?.data,
  });
  const gradeM = useMutation({
    mutationFn: async ({ student_id, marks, feedback }) => (await api.post(`/assignment/${assignment.id}/grade`, { student_id, marks: Number(marks), feedback })).data,
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Marks saved' }); qc.invalidateQueries({ queryKey: ['submissions', assignment.id] }); },
    onError: (e) => Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' }),
  });
  const [marks, setMarks] = useState({});
  const rows = data?.submissions || [];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.modal, { maxHeight: '85%' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.modalTitle}>Grade: {assignment.title}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={22} color={colors.textMuted} /></TouchableOpacity>
          </View>
          {isLoading ? <Loading /> : (
            <ScrollView style={{ marginTop: 8 }}>
              {rows.map((r) => (
                <View key={r.student_id} style={styles.gradeRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gradeName}>{r.student_name}</Text>
                    <Text style={styles.gradeMeta}>{r.status}{r.is_late ? ' · late' : ''}{r.attachment_url ? ' · has file' : ''}</Text>
                    {r.description ? <Text style={styles.gradeDesc} numberOfLines={2}>{r.description}</Text> : null}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <TextInput
                      style={styles.markInput}
                      keyboardType="numeric"
                      defaultValue={r.marks != null ? String(r.marks) : ''}
                      placeholder="0"
                      onChangeText={(t) => setMarks({ ...marks, [r.student_id]: t })}
                    />
                    <TouchableOpacity
                      style={styles.saveMark}
                      onPress={() => gradeM.mutate({ student_id: r.student_id, marks: marks[r.student_id] ?? r.marks ?? 0, feedback: '' })}
                    >
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Field({ label, value, onChange, multiline, half, keyboardType }) {
  return (
    <View style={half ? { flex: 1 } : null}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={[styles.input, multiline && { height: 70, textAlignVertical: 'top' }]} value={value} onChangeText={onChange} multiline={multiline} keyboardType={keyboardType} placeholderTextColor={colors.textLight} />
    </View>
  );
}

const styles = StyleSheet.create({
  createToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 12 },
  createText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  form: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.primaryLight, padding: 16, gap: 10 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text },
  item: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  itemTopic: { fontSize: 12, color: colors.primary, marginTop: 1 },
  itemDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  metaText: { fontSize: 11, color: colors.textLight },
  attachLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  attachText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  marksBox: { backgroundColor: colors.greenBg, borderRadius: radius.md, padding: 8 },
  marksText: { fontSize: 13, fontWeight: '700', color: colors.green },
  feedback: { fontSize: 11, color: colors.textMuted, fontStyle: 'italic', marginTop: 2 },
  submittedNote: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  submitBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8, alignSelf: 'flex-start' },
  submitBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.5)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 20, gap: 10 },
  modalTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  hint: { fontSize: 11, color: colors.textLight },
  attachBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed', borderRadius: radius.md, paddingVertical: 11, justifyContent: 'center' },
  attachBtnText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  attachedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F0FDF4', borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 10 },
  attachedName: { flex: 1, fontSize: 12, color: colors.text },
  cancelBtn: { paddingHorizontal: 18, justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  cancelText: { color: colors.textMuted, fontWeight: '600' },
  gradeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  gradeName: { fontSize: 14, fontWeight: '600', color: colors.text },
  gradeMeta: { fontSize: 11, color: colors.textLight },
  gradeDesc: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  markInput: { width: 54, textAlign: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 6, fontSize: 14, color: colors.text },
  saveMark: { width: 34, height: 34, borderRadius: radius.md, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
});

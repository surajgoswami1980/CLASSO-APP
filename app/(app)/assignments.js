import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, EmptyState, PrimaryButton, Badge } from '../../src/components/ui';
import Picker from '../../src/components/Picker';
import { colors, radius } from '../../src/theme';

export default function Assignments() {
  const { user } = useSelector((s) => s.auth);
  const qc = useQueryClient();
  const role = user?.role;
  const isTeacher = role === 'teacher' || role === 'incharge';
  const isStudent = role === 'student' || role === 'parent';

  const [showForm, setShowForm] = useState(false);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [form, setForm] = useState({ class_id: '', section_id: '', title: '', description: '', due_date: '', max_marks: '100' });

  useEffect(() => {
    if (isTeacher) api.get('/school/classes').then((r) => setClasses(r.data.data || [])).catch(() => {});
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
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Assignment created!' }); qc.invalidateQueries({ queryKey: ['assignments'] }); setShowForm(false); setForm({ class_id: '', section_id: '', title: '', description: '', due_date: '', max_marks: '100' }); },
    onError: (e) => Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' }),
  });
  const deleteM = useMutation({
    mutationFn: async (id) => { await api.delete(`/assignment/${id}`); },
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Deleted' }); qc.invalidateQueries({ queryKey: ['assignments'] }); },
    onError: () => Toast.show({ type: 'error', text1: 'Failed to delete' }),
  });

  const create = () => {
    if (!form.title || !form.class_id || !form.section_id || !form.due_date) return Toast.show({ type: 'error', text1: 'Fill required fields' });
    createM.mutate({ ...form, class_id: parseInt(form.class_id), section_id: parseInt(form.section_id), subject_id: 0, max_marks: parseInt(form.max_marks) || 100 });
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
            <Field label="Title" value={form.title} onChange={(t) => setForm({ ...form, title: t })} />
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
          return (
            <View key={a.id} style={styles.item}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{a.title}</Text>
                {a.description ? <Text style={styles.itemDesc} numberOfLines={2}>{a.description}</Text> : null}
                <View style={styles.itemMeta}>
                  <Ionicons name="calendar-outline" size={13} color={colors.textLight} />
                  <Text style={styles.metaText}>Due {a.due_date ? format(new Date(a.due_date), 'MMM dd, yyyy') : 'N/A'}</Text>
                  {a.max_marks ? <Text style={styles.metaText}>· {a.max_marks} marks</Text> : null}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Badge text={pastDue ? 'Past Due' : 'Active'} color={pastDue ? colors.textMuted : '#EA580C'} bg={pastDue ? colors.borderLight : '#FFEDD5'} />
                {isTeacher && (
                  <TouchableOpacity onPress={() => confirmDelete(a.id)}><Ionicons name="trash-outline" size={18} color={colors.red} /></TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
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
  itemTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  itemDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  metaText: { fontSize: 11, color: colors.textLight },
});

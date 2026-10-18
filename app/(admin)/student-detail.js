import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import { Loading, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function StudentDetail() {
  const { id, name } = useLocalSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const [editCat, setEditCat] = useState(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const q = useQuery({
    queryKey: ['admin-student-fees', id],
    queryFn: async () => (await api.get(`/fee/category/student/${id}/profile`)).data?.data || [],
    enabled: !!id,
  });
  const rows = q.data || [];

  const openEdit = (f) => {
    setEditCat(f);
    setAmount(String(f.effective_amount));
    setReason(f.override_reason || '');
  };

  const save = async () => {
    if (!editCat) return;
    setSaving(true);
    try {
      await api.post('/fee/category/student/override', {
        student_id: Number(id),
        fee_category_id: editCat.fee_category_id,
        amount: Number(amount),
        reason: reason || undefined,
      });
      Toast.show({ type: 'success', text1: 'Fee updated' });
      setEditCat(null);
      qc.invalidateQueries({ queryKey: ['admin-student-fees', id] });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Could not update' });
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{name || 'Student'}</Text>
        <View style={{ width: 22 }} />
      </View>

      {q.isLoading ? <Loading /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Text style={styles.sectionLabel}>Fee Categories</Text>
          {rows.length === 0 ? (
            <EmptyState icon="cash-outline" title="No fee categories" subtitle="Configure class plans first." />
          ) : rows.map((f) => (
            <View key={f.fee_category_id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{f.category_name}</Text>
                <Text style={styles.sub}>
                  Class: {money(f.class_amount)}
                  {f.is_overridden ? `  ·  Override: ${money(f.effective_amount)}` : ''}
                </Text>
                {f.override_reason ? <Text style={styles.reason}>{f.override_reason}</Text> : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={[styles.amt, f.is_overridden && { color: colors.amber }]}>{money(f.effective_amount)}</Text>
                <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(f)}>
                  <Text style={styles.editText}>Adjust</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          <Text style={styles.note}>Adjustments apply to future generated invoices.</Text>
        </ScrollView>
      )}

      <Modal visible={!!editCat} transparent animationType="fade" onRequestClose={() => setEditCat(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Adjust {editCat?.category_name}</Text>
            <Text style={styles.label}>New Amount (₹)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={amount} onChangeText={setAmount} />
            <Text style={styles.label}>Reason (optional)</Text>
            <TextInput style={styles.input} value={reason} onChangeText={setReason} placeholder="e.g. Sibling discount" placeholderTextColor={colors.textLight} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity style={styles.cancel} onPress={() => setEditCat(null)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} disabled={saving} onPress={save}><Text style={styles.saveText}>{saving ? 'Saving…' : 'Save'}</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1, textAlign: 'center' },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  reason: { fontSize: 11, color: colors.amber, marginTop: 2 },
  amt: { fontSize: 15, fontWeight: '800', color: colors.text },
  editBtn: { backgroundColor: colors.primaryLight, borderRadius: radius.md, paddingVertical: 6, paddingHorizontal: 12 },
  editText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  note: { fontSize: 11, color: colors.textLight, marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 20 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginTop: 10, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: colors.text },
  cancel: { flex: 1, alignItems: 'center', paddingVertical: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg },
  cancelText: { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  saveBtn: { flex: 1, alignItems: 'center', paddingVertical: 12, backgroundColor: colors.primary, borderRadius: radius.lg },
  saveText: { fontSize: 14, color: '#fff', fontWeight: '700' },
});

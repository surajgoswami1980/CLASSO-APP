import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import { Loading, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function FeeClass() {
  const { class_id, name } = useLocalSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const [payInvoice, setPayInvoice] = useState(null);
  const [saving, setSaving] = useState(false);

  const q = useQuery({
    queryKey: ['admin-pending-students', class_id],
    queryFn: async () => (await api.get(`/fee/category/pending/students/${class_id}`)).data?.data || [],
    enabled: !!class_id,
  });
  const rows = q.data || [];

  const pay = async (method) => {
    if (!payInvoice) return;
    setSaving(true);
    try {
      await api.post(`/fee/payment/offline/${payInvoice.id}`, { payment_method: method });
      Toast.show({ type: 'success', text1: 'Payment recorded' });
      setPayInvoice(null);
      qc.invalidateQueries({ queryKey: ['admin-pending-students', class_id] });
      qc.invalidateQueries({ queryKey: ['admin-pending-summary'] });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Could not record payment' });
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={styles.headerTitle}>{name || 'Class'} — Pending</Text>
        <View style={{ width: 22 }} />
      </View>

      {q.isLoading ? <Loading /> : rows.length === 0 ? (
        <EmptyState icon="checkmark-done-outline" title="No pending invoices" />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 10 }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}
        >
          {rows.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{r.student_name}</Text>
                <Text style={styles.sub}>Roll {r.roll_number || '—'} · {r.category_name || r.title || 'Fee'}</Text>
                <Text style={styles.inv}>{r.invoice_number}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={styles.amt}>{money(r.total_amount)}</Text>
                <TouchableOpacity style={styles.payBtn} onPress={() => setPayInvoice(r)}>
                  <Text style={styles.payText}>Record Payment</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal visible={!!payInvoice} transparent animationType="fade" onRequestClose={() => setPayInvoice(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Record Manual Payment</Text>
            <Text style={styles.sheetSub}>{payInvoice?.student_name} · {money(payInvoice?.total_amount)}</Text>
            <View style={{ gap: 10, marginTop: 16 }}>
              <TouchableOpacity style={styles.method} disabled={saving} onPress={() => pay('cash')}>
                <Ionicons name="cash-outline" size={18} color={colors.green} />
                <Text style={styles.methodText}>Cash</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.method} disabled={saving} onPress={() => pay('cheque')}>
                <Ionicons name="document-text-outline" size={18} color={colors.primary} />
                <Text style={styles.methodText}>Cheque</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.cancel} onPress={() => setPayInvoice(null)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  inv: { fontSize: 10, color: colors.textLight, marginTop: 2 },
  amt: { fontSize: 15, fontWeight: '800', color: colors.red },
  payBtn: { backgroundColor: colors.green, borderRadius: radius.md, paddingVertical: 6, paddingHorizontal: 10 },
  payText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 20 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  sheetSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 14 },
  methodText: { fontSize: 14, fontWeight: '600', color: colors.text },
  cancel: { marginTop: 14, alignItems: 'center', paddingVertical: 10 },
  cancelText: { fontSize: 14, color: colors.textMuted },
});

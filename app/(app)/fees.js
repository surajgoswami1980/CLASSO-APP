import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, EmptyState, Badge } from '../../src/components/ui';
import RazorpayCheckout from '../../src/components/RazorpayCheckout';
import { colors, radius } from '../../src/theme';

export default function Fees() {
  const { user, school } = useSelector((s) => s.auth);
  const [paying, setPaying] = useState(null);
  const [order, setOrder] = useState(null);
  const [activeInvoice, setActiveInvoice] = useState(null);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['student-invoices'],
    queryFn: async () => {
      const sid = user?.student_id || user?.id;
      const res = await api.get(`/fee/invoice/student/${sid}`);
      return res.data?.data || [];
    },
  });

  const invoices = data || [];
  const totalPending = invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + Number(i.total_amount), 0);
  const totalPaid = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + Number(i.total_amount), 0);

  const payNow = async (invoice) => {
    setPaying(invoice.id);
    try {
      const res = await api.post('/fee/payment/initiate', {
        invoice_id: invoice.id, payment_method: 'upi',
        name: user?.name || '', email: user?.email || '', phone: user?.phone || '',
      });
      setActiveInvoice(invoice);
      setOrder(res.data.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to start payment' });
    } finally { setPaying(null); }
  };

  const onPaid = async (resp) => {
    setOrder(null);
    try {
      await api.post('/fee/payment/verify', {
        razorpay_order_id: resp.razorpay_order_id,
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_signature: resp.razorpay_signature,
      });
      Toast.show({ type: 'success', text1: 'Payment successful!' });
      refetch();
    } catch {
      Toast.show({ type: 'error', text1: 'Verification failed. Contact school.' });
    }
  };

  const statusMeta = (s) => ({
    paid: { label: 'Paid', color: colors.green, bg: colors.greenBg },
    overdue: { label: 'Overdue', color: colors.red, bg: colors.redBg },
    pending: { label: 'Pending', color: colors.amber, bg: colors.amberBg },
  }[s] || { label: s, color: colors.textMuted, bg: colors.borderLight });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Fee & Payments" />
      {isLoading ? <Loading /> : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 12 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          <View style={styles.summaryRow}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Total Pending</Text>
              <Text style={[styles.summaryVal, { color: colors.red }]}>₹{totalPending.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Total Paid</Text>
              <Text style={[styles.summaryVal, { color: colors.green }]}>₹{totalPaid.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          {invoices.length === 0 ? (
            <EmptyState icon="card-outline" title="No fee invoices" subtitle="You're all settled 🎉" />
          ) : invoices.map((inv) => {
            const meta = statusMeta(inv.status);
            return (
              <View key={inv.id} style={styles.invoice}>
                <View style={styles.invHeader}>
                  <Text style={styles.invNo}>{inv.invoice_number}</Text>
                  <Badge text={meta.label} color={meta.color} bg={meta.bg} />
                </View>
                <View style={styles.invBody}>
                  <View>
                    <Text style={styles.invDue}>Due: {new Date(inv.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                    {inv.late_fee > 0 ? <Text style={styles.lateFee}>+ ₹{inv.late_fee} late fee</Text> : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.invAmount}>₹{Number(inv.total_amount).toLocaleString('en-IN')}</Text>
                    {inv.status !== 'paid' && (
                      <TouchableOpacity style={styles.payBtn} onPress={() => payNow(inv)} disabled={paying === inv.id}>
                        <Ionicons name="card-outline" size={14} color="#fff" />
                        <Text style={styles.payText}>{paying === inv.id ? 'Processing…' : 'Pay Now'}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      <RazorpayCheckout
        visible={!!order}
        order={order}
        schoolName={school?.name}
        description={activeInvoice ? `Fee - ${activeInvoice.invoice_number}` : 'Fee Payment'}
        onSuccess={onPaid}
        onClose={(type) => { setOrder(null); if (type === 'dismiss') Toast.show({ type: 'info', text1: 'Payment cancelled' }); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryBox: { flex: 1, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  summaryLabel: { fontSize: 11, color: colors.textMuted, textTransform: 'uppercase' },
  summaryVal: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  invoice: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  invHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  invNo: { fontSize: 13, fontWeight: '600', color: colors.text },
  invBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  invDue: { fontSize: 12, color: colors.textMuted },
  lateFee: { fontSize: 11, color: colors.red, marginTop: 2 },
  invAmount: { fontSize: 18, fontWeight: '800', color: colors.text },
  payBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8, marginTop: 8 },
  payText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});

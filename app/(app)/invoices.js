import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { apiBaseUrl } from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

// Soft neumorphic surface for the app portal.
const NEU_BG = '#EAEEF4';

const SOURCE = {
  fee: { label: 'Fees', icon: 'card-outline', color: colors.primary },
  event: { label: 'Events', icon: 'ticket-outline', color: colors.purple },
  store: { label: 'Store', icon: 'bag-outline', color: colors.teal },
};

export default function Invoices() {
  const [filter, setFilter] = useState('all');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['my-invoices'],
    queryFn: async () => {
      const res = await api.get('/invoices/my');
      return res.data?.data || [];
    },
  });

  const invoices = data || [];
  const shown = filter === 'all' ? invoices : invoices.filter((i) => i.source === filter);
  const totalPaid = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + Number(i.amount), 0);
  const totalDue = invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + Number(i.amount), 0);

  const openDoc = async (inv) => {
    // Open the printable invoice in the device browser. The token is passed as
    // a query param since the browser can't send the Authorization header.
    const token = await AsyncStorage.getItem('erp_token');
    Linking.openURL(`${apiBaseUrl}/invoices/${inv.source}/${inv.id}/document?t=${encodeURIComponent(token || '')}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: NEU_BG }} edges={['top']}>
      <ScreenHeader title="My Invoices" />
      {isLoading ? <Loading /> : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 14 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          <View style={styles.summaryRow}>
            <View style={styles.neuCard}>
              <Text style={styles.sumLabel}>Total Paid</Text>
              <Text style={[styles.sumVal, { color: colors.green }]}>₹{totalPaid.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.neuCard}>
              <Text style={styles.sumLabel}>Pending</Text>
              <Text style={[styles.sumVal, { color: colors.amber }]}>₹{totalDue.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {['all', 'fee', 'event', 'store'].map((f) => (
              <TouchableOpacity key={f} onPress={() => setFilter(f)}
                style={[styles.pill, filter === f ? styles.pillActive : null]}>
                <Text style={[styles.pillText, filter === f ? { color: colors.primary } : null]}>
                  {f === 'all' ? 'All' : SOURCE[f].label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {shown.length === 0 ? (
            <EmptyState icon="receipt-outline" title="No invoices yet" subtitle="Your fees, events and store invoices appear here." />
          ) : shown.map((inv) => {
            const m = SOURCE[inv.source] || SOURCE.fee;
            return (
              <View key={`${inv.source}-${inv.id}`} style={styles.invoice}>
                <View style={[styles.iconWrap, { backgroundColor: m.color + '18' }]}>
                  <Ionicons name={m.icon} size={20} color={m.color} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.title} numberOfLines={1}>{inv.title}</Text>
                  <Text style={styles.invNo}>{inv.invoice_number}</Text>
                  <Text style={styles.meta}>
                    {inv.issued_at ? new Date(inv.issued_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''} · {inv.meta}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.amount}>₹{Number(inv.amount).toLocaleString('en-IN')}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: inv.status === 'paid' ? colors.greenBg : colors.amberBg }]}>
                    <Text style={[styles.statusText, { color: inv.status === 'paid' ? colors.green : colors.amber }]}>{inv.status === 'paid' ? 'Paid' : 'Due'}</Text>
                  </View>
                  {inv.status === 'paid' && (
                    <TouchableOpacity onPress={() => openDoc(inv)} style={styles.docBtn}>
                      <Ionicons name="download-outline" size={13} color={colors.primary} />
                      <Text style={styles.docText}>Invoice</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: 12 },
  neuCard: {
    flex: 1, backgroundColor: NEU_BG, borderRadius: radius.xl, padding: 16,
    shadowColor: '#c2c9d6', shadowOffset: { width: 6, height: 6 }, shadowOpacity: 0.9, shadowRadius: 10, elevation: 4,
    borderWidth: 1, borderColor: '#ffffff',
  },
  sumLabel: { fontSize: 11, color: colors.textLight, textTransform: 'uppercase' },
  sumVal: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  pill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: NEU_BG,
    shadowColor: '#c2c9d6', shadowOffset: { width: 3, height: 3 }, shadowOpacity: 0.8, shadowRadius: 5, elevation: 2,
  },
  pillActive: { backgroundColor: '#e3e9f2' },
  pillText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  invoice: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: NEU_BG, borderRadius: radius.xl, padding: 14,
    shadowColor: '#c2c9d6', shadowOffset: { width: 6, height: 6 }, shadowOpacity: 0.9, shadowRadius: 10, elevation: 4,
    borderWidth: 1, borderColor: '#ffffff',
  },
  iconWrap: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  invNo: { fontSize: 11, color: colors.textLight, fontFamily: 'monospace' },
  meta: { fontSize: 11, color: colors.textLight, marginTop: 2 },
  amount: { fontSize: 17, fontWeight: '800', color: colors.text },
  statusBadge: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  statusText: { fontSize: 10, fontWeight: '700' },
  docBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 },
  docText: { fontSize: 11, fontWeight: '700', color: colors.primary },
});

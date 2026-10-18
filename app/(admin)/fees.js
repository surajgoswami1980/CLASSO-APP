import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { AdminHeader } from '../../src/components/admin-ui';
import { Loading, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminFees() {
  const router = useRouter();
  const q = useQuery({
    queryKey: ['admin-pending-summary'],
    queryFn: async () => (await api.get('/fee/category/pending/by-class')).data?.data || [],
  });
  const rows = q.data || [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AdminHeader title="Pending Fees" subtitle="Class-wise dues" />
      {q.isLoading ? <Loading /> : rows.length === 0 ? (
        <EmptyState icon="checkmark-done-outline" title="No pending dues" subtitle="All clear!" />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 10 }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}
        >
          {rows.map((c) => (
            <TouchableOpacity
              key={c.class_id}
              style={styles.row}
              onPress={() => router.push(`/(admin)/fee-class?class_id=${c.class_id}&name=${encodeURIComponent(c.class_name)}`)}
            >
              <View style={styles.icon}><Ionicons name="school-outline" size={20} color={colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{c.class_name}</Text>
                <Text style={styles.sub}>{c.students_with_dues} students · {c.pending_invoices} invoices</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.amt}>{money(c.pending_amount)}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  icon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  amt: { fontSize: 15, fontWeight: '800', color: colors.red },
});

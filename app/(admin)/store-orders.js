import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Image } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import { AdminHeader } from '../../src/components/admin-ui';
import { Loading, EmptyState, Badge } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const TABS = [['purchased', 'To Collect'], ['completed', 'Collected'], ['', 'All']];

export default function StoreOrders() {
  const qc = useQueryClient();
  const [tab, setTab] = useState('purchased');
  const [busy, setBusy] = useState(null);

  const q = useQuery({
    queryKey: ['admin-orders', tab],
    queryFn: async () => (await api.get(`/store/admin/orders${tab ? `?status=${tab}` : ''}`)).data?.data || [],
  });
  const rows = q.data || [];

  const collect = async (o) => {
    setBusy(o.id);
    try {
      await api.post(`/store/admin/orders/${o.id}/collect`);
      Toast.show({ type: 'success', text1: 'Marked as collected' });
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Could not update' });
    } finally { setBusy(null); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AdminHeader title="Store Orders" subtitle="Mark paid orders as collected" />
      <View style={styles.tabs}>
        {TABS.map(([k, label]) => (
          <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {q.isLoading ? <Loading /> : rows.length === 0 ? (
        <EmptyState icon="bag-handle-outline" title="No orders" />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10 }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}
        >
          {rows.map((o) => (
            <View key={o.id} style={styles.card}>
              <View style={styles.img}>
                {o.image_url ? <Image source={{ uri: o.image_url }} style={{ width: '100%', height: '100%' }} /> : <Ionicons name="bag-outline" size={20} color={colors.border} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{o.item_name}</Text>
                <Text style={styles.sub}>{o.buyer_name || '—'} · {o.buyer_phone || ''}</Text>
                <Text style={styles.inv}>{o.order_number}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={styles.amt}>{money(o.total_amount)}</Text>
                {o.status === 'completed' ? (
                  <Badge text="Collected" color={colors.green} bg={colors.greenBg} />
                ) : o.status === 'purchased' ? (
                  <TouchableOpacity style={styles.collectBtn} disabled={busy === o.id} onPress={() => collect(o)}>
                    <Text style={styles.collectText}>{busy === o.id ? '…' : 'Mark Collected'}</Text>
                  </TouchableOpacity>
                ) : (
                  <Badge text={String(o.status).replace('_', ' ')} color={colors.textMuted} bg={colors.borderLight} />
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: '#fff' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 12 },
  img: { width: 46, height: 46, borderRadius: radius.md, backgroundColor: colors.borderLight, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 14, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  inv: { fontSize: 10, color: colors.textLight, marginTop: 1 },
  amt: { fontSize: 14, fontWeight: '800', color: colors.text },
  collectBtn: { backgroundColor: colors.green, borderRadius: radius.md, paddingVertical: 6, paddingHorizontal: 10 },
  collectText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});

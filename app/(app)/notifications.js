import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, ErrorState, EmptyState, Badge } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const ICON = { assignment: '📝', attendance: '📋', exam: '📊', fee: '💰', event: '🎉' };

export default function Notifications() {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['notifications-all'],
    queryFn: async () => (await api.get('/notification/list')).data?.data || [],
  });

  const markRead = useMutation({
    mutationFn: async (id) => { await api.put(`/notification/${id}/read`); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['notifications-all'] }); qc.invalidateQueries({ queryKey: ['notifications-unread'] }); },
  });

  const notifications = data?.notifications || (Array.isArray(data) ? data : []) || [];
  const unread = notifications.filter((n) => !n.is_read && !n.read_at).length;

  const timeAgo = (d) => { try { return formatDistanceToNow(parseISO(d), { addSuffix: true }); } catch { return ''; } };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Notifications" showBack={false} showBell={false} />
      {isLoading ? <Loading /> : error ? <ErrorState error={error} onRetry={refetch} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}>
          <View style={styles.head}>
            <Text style={styles.headTitle}>All Notifications</Text>
            {unread > 0 ? <Badge text={`${unread} new`} color={colors.primary} bg={colors.primaryLight} /> : null}
          </View>
          {notifications.length === 0 ? (
            <EmptyState icon="notifications-outline" title="No Notifications" subtitle="You're all caught up! 🎉" />
          ) : notifications.map((n, idx) => {
            const isRead = n.is_read || n.read_at;
            const id = n._id || n.id || idx;
            return (
              <TouchableOpacity key={id} style={[styles.item, !isRead && styles.itemUnread]} onPress={() => { if (!isRead && (n._id || n.id)) markRead.mutate(n._id || n.id); }}>
                <View style={[styles.icon, { backgroundColor: !isRead ? colors.primaryLight : colors.borderLight }]}>
                  <Text style={{ fontSize: 18 }}>{ICON[n.type || n.category] || '📢'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[styles.title, !isRead && { fontWeight: '700' }]} numberOfLines={1}>{n.title}</Text>
                    {!isRead ? <View style={styles.dot} /> : null}
                  </View>
                  <Text style={styles.body} numberOfLines={2}>{n.message || n.body || n.description}</Text>
                  <Text style={styles.time}>{timeAgo(n.created_at || n.createdAt || n.sent_at)}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  item: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  itemUnread: { borderColor: colors.primaryLight, backgroundColor: '#EFF6FF' },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 13, fontWeight: '500', color: colors.text },
  body: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  time: { fontSize: 11, color: colors.textLight, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});

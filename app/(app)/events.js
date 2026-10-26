import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, ErrorState, EmptyState, Badge } from '../../src/components/ui';
import RazorpayCheckout from '../../src/components/RazorpayCheckout';
import { colors, radius } from '../../src/theme';

const CAT = {
  sports: { color: '#EA580C', bg: '#FFEDD5' }, cultural: { color: '#DB2777', bg: '#FCE7F3' },
  academic: { color: colors.primary, bg: colors.primaryLight }, trip: { color: colors.teal, bg: colors.tealBg },
  competition: { color: colors.purple, bg: colors.purpleBg }, general: { color: colors.textMuted, bg: colors.borderLight },
};

export default function Events() {
  const { school, user } = useSelector((s) => s.auth);
  const role = user?.role;
  // Teachers/staff can only VIEW events (read-only). Students register/pay.
  const isStaff = role === 'teacher' || role === 'incharge' || role === 'staff' || role === 'school-admin' || role === 'sub-admin';
  const [registering, setRegistering] = useState(null);
  const [order, setOrder] = useState(null);
  const [activeEvent, setActiveEvent] = useState(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['events', role],
    queryFn: async () => {
      // Staff hit the admin list (teacher-allowed); students hit the student list.
      const url = isStaff ? '/event/admin/list' : '/event/list';
      const res = await api.get(url);
      return res.data?.data || res.data?.events || [];
    },
  });
  const events = data || [];

  const register = async (event) => {
    setRegistering(event.id);
    try {
      const res = await api.post('/event/register', { event_id: event.id });
      const result = res.data?.data;
      if (result?.paid) { setActiveEvent(event); setOrder(result); }
      else { Toast.show({ type: 'success', text1: 'Registered!' }); refetch(); }
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Registration failed' });
    } finally { setRegistering(null); }
  };

  const onPaid = async (resp) => {
    setOrder(null);
    try {
      await api.post('/event/payment/verify', {
        razorpay_order_id: resp.razorpay_order_id,
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_signature: resp.razorpay_signature,
      });
      Toast.show({ type: 'success', text1: 'Payment successful! Registered.' });
      refetch();
    } catch { Toast.show({ type: 'error', text1: 'Verification failed.' }); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Events" />
      {isLoading ? <Loading /> : error ? <ErrorState error={error} onRetry={refetch} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}>
          {events.length === 0 ? (
            <EmptyState icon="calendar-outline" title="No upcoming events" subtitle="Check back soon!" />
          ) : events.map((e) => {
            const c = CAT[e.category] || CAT.general;
            const full = e.capacity && e.registrations >= e.capacity && !e.is_registered;
            return (
              <View key={e.id} style={styles.card}>
                <View style={styles.badges}>
                  <Badge text={e.category} color={c.color} bg={c.bg} />
                  {e.is_paid ? <Badge text={`₹${e.fee}`} color={colors.amber} bg={colors.amberBg} /> : <Badge text="Free" color={colors.green} bg={colors.greenBg} />}
                </View>
                <Text style={styles.title}>{e.title}</Text>
                {e.description ? <Text style={styles.desc} numberOfLines={2}>{e.description}</Text> : null}
                <View style={{ gap: 6, marginTop: 10 }}>
                  <Meta icon="calendar-outline" text={e.start_at ? format(new Date(e.start_at), 'EEE, dd MMM yyyy · h:mm a') : '—'} />
                  {e.venue ? <Meta icon="location-outline" text={e.venue} /> : null}
                  <Meta icon="people-outline" text={`${e.registrations} registered${e.capacity ? ` / ${e.capacity}` : ''}`} />
                </View>
                {/* Staff see a read-only list; only students can register/pay. */}
                {!isStaff && (
                  <View style={{ marginTop: 12 }}>
                    {e.is_registered ? (
                      <View style={styles.registered}>
                        <Ionicons name="checkmark-circle" size={16} color={colors.green} />
                        <Text style={styles.registeredText}>{e.my_payment_status === 'pending' ? 'Payment pending' : 'Registered'}</Text>
                      </View>
                    ) : full ? (
                      <View style={styles.fullBadge}><Text style={styles.fullText}>Event Full</Text></View>
                    ) : (
                      <TouchableOpacity style={styles.regBtn} onPress={() => register(e)} disabled={registering === e.id}>
                        <Ionicons name="ticket-outline" size={16} color="#fff" />
                        <Text style={styles.regText}>{registering === e.id ? 'Processing…' : e.is_paid ? `Register · ₹${e.fee}` : 'Register'}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                {isStaff && e.status ? (
                  <View style={{ marginTop: 12 }}>
                    <Badge text={e.status} color={colors.primary} bg={colors.primaryLight} />
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      )}

      <RazorpayCheckout visible={!!order} order={order} schoolName={school?.name}
        description={activeEvent ? `Event: ${activeEvent.title}` : 'Event'} onSuccess={onPaid}
        onClose={(t) => { setOrder(null); if (t === 'dismiss') Toast.show({ type: 'info', text1: 'Payment cancelled' }); }} />
    </SafeAreaView>
  );
}

function Meta({ icon, text }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name={icon} size={14} color={colors.textMuted} />
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderLight, padding: 16 },
  badges: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  desc: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  registered: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.greenBg, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8 },
  registeredText: { color: colors.green, fontSize: 13, fontWeight: '600' },
  fullBadge: { alignSelf: 'flex-start', backgroundColor: colors.borderLight, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8 },
  fullText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  regBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10 },
  regText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});

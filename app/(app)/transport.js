import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, ErrorState, EmptyState, Card } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

export default function Transport() {
  const { user } = useSelector((s) => s.auth);
  const isTeacher = user?.role === 'teacher' || user?.role === 'incharge';

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['transport', isTeacher],
    queryFn: async () => (await api.get(isTeacher ? '/transport/route/list' : '/transport/my')).data?.data,
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Transport" />
      {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} message="Failed to load transport info" /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          {isTeacher ? (
            Array.isArray(data) && data.length > 0 ? data.map((r) => (
              <View key={r.id} style={styles.routeCard}>
                <View style={styles.routeIcon}><Ionicons name="bus" size={20} color={colors.teal} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.routeName}>{r.name}</Text>
                  <Text style={styles.routeSub}>{r.vehicle_number ? `${r.vehicle_number} · cap. ${r.capacity}` : 'No vehicle assigned'}</Text>
                  <Text style={styles.routeSub}>{r.driver_name || 'No driver'} {r.driver_phone ? `· ${r.driver_phone}` : ''}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    <View style={styles.pill}><Text style={styles.pillText}>{r.stop_count} stops</Text></View>
                    <View style={[styles.pill, { backgroundColor: colors.tealBg }]}><Text style={[styles.pillText, { color: colors.teal }]}>{r.student_count} students</Text></View>
                  </View>
                </View>
              </View>
            )) : <EmptyState icon="bus-outline" title="No routes configured yet" />
          ) : (
            data ? (
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                <View style={styles.hero}>
                  <View style={styles.heroIcon}><Ionicons name="bus" size={24} color="#fff" /></View>
                  <View>
                    <Text style={styles.heroLabel}>Your Route</Text>
                    <Text style={styles.heroTitle}>{data.route_name}</Text>
                  </View>
                </View>
                <View style={{ padding: 16, gap: 14 }}>
                  <InfoLine icon="location-outline" label="Your stop" value={data.stop_name} />
                  <View style={styles.pairRow}>
                    <InfoLine icon="time-outline" label="Pickup" value={data.pickup_time?.slice(0, 5) || '—'} half />
                    <InfoLine icon="time-outline" label="Drop" value={data.drop_time?.slice(0, 5) || '—'} half />
                  </View>
                  <View style={styles.pairRow}>
                    <InfoLine icon="person-outline" label="Driver" value={data.driver_name || 'Not assigned'} half />
                    <InfoLine icon="call-outline" label="Contact" value={data.driver_phone || '—'} half />
                  </View>
                  {(data.conductor_name || data.conductor_phone) && (
                    <View style={styles.pairRow}>
                      <InfoLine icon="person-outline" label="Conductor" value={data.conductor_name || 'Not assigned'} half />
                      <InfoLine icon="call-outline" label="Contact" value={data.conductor_phone || '—'} half />
                    </View>
                  )}
                  {data.vehicle_number ? <InfoLine icon="bus-outline" label="Vehicle" value={`${data.vehicle_number} (${data.vehicle_type})`} /> : null}
                </View>
              </Card>
            ) : <EmptyState icon="bus-outline" title="No route assigned" subtitle="Contact your school office if you need transport." />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function InfoLine({ icon, label, value, half }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, half && { flex: 1 }]}>
      <Ionicons name={icon} size={16} color={colors.textMuted} />
      <View>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  routeCard: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  routeIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.tealBg, alignItems: 'center', justifyContent: 'center' },
  routeName: { fontSize: 14, fontWeight: '600', color: colors.text },
  routeSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  pill: { backgroundColor: colors.borderLight, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.teal, padding: 18 },
  heroIcon: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  heroLabel: { color: '#CCFBF1', fontSize: 12 },
  heroTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  pairRow: { flexDirection: 'row', gap: 12 },
  infoLabel: { fontSize: 11, color: colors.textMuted },
  infoValue: { fontSize: 13, fontWeight: '600', color: colors.text },
});

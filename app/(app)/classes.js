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

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const LABEL = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday' };

export default function Classes() {
  const { user } = useSelector((s) => s.auth);
  const teacherId = user?.teacher_id;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['teacher-workload', teacherId],
    queryFn: async () => (await api.get(`/teacher/${teacherId}/workload`)).data?.data,
    enabled: !!teacherId,
  });

  const periods = data?.periods || [];
  const byDay = DAYS.reduce((acc, d) => { acc[d] = periods.filter((p) => p.day_of_week === d); return acc; }, {});

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="My Classes" />
      {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} message="Failed to load your classes" /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Card style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.statIcon, { backgroundColor: colors.primaryLight }]}><Ionicons name="time-outline" size={20} color={colors.primary} /></View>
              <View><Text style={styles.statVal}>{data?.total_periods_per_week ?? '—'}</Text><Text style={styles.statLabel}>Periods / Week</Text></View>
            </Card>
            <Card style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.statIcon, { backgroundColor: colors.tealBg }]}><Ionicons name="people-outline" size={20} color={colors.teal} /></View>
              <View><Text style={styles.statVal}>{data?.distinct_classes ?? '—'}</Text><Text style={styles.statLabel}>Classes Taught</Text></View>
            </Card>
          </View>

          {periods.length === 0 ? (
            <EmptyState icon="school-outline" title="No classes assigned" subtitle="Check back once your timetable is published." />
          ) : DAYS.map((day) => byDay[day].length > 0 && (
            <Card key={day}>
              <Text style={styles.dayTitle}>{LABEL[day]}</Text>
              {byDay[day].sort((a, b) => a.period_number - b.period_number).map((p, i) => (
                <View key={i} style={styles.period}>
                  <View style={styles.pBadge}><Text style={styles.pBadgeText}>P{p.period_number}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subject}>{p.subject_name || 'Subject'}</Text>
                    <Text style={styles.classSub}>Class {p.class_name} {p.section_name ? `- ${p.section_name}` : ''}</Text>
                  </View>
                  <Text style={styles.time}>{p.start_time?.slice(0, 5)}</Text>
                </View>
              ))}
            </Card>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  statIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  statVal: { fontSize: 20, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textMuted },
  dayTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 8 },
  period: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.bg, borderRadius: radius.md, padding: 10, marginBottom: 8 },
  pBadge: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.tealBg, alignItems: 'center', justifyContent: 'center' },
  pBadgeText: { fontSize: 12, fontWeight: '700', color: colors.teal },
  subject: { fontSize: 13, fontWeight: '600', color: colors.text },
  classSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  time: { fontSize: 11, color: colors.textLight },
});

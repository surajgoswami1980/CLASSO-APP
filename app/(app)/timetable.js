import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDay } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, ErrorState, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Timetable() {
  const todayIdx = (() => { const d = getDay(new Date()); return d === 0 ? 5 : d - 1; })();
  const [selectedDay, setSelectedDay] = useState(todayIdx);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['weekly-timetable'],
    queryFn: async () => {
      const res = await api.get('/timetable/week');
      const periods = res.data?.data || res.data || [];
      return periods.reduce((byDay, p) => {
        (byDay[p.day_of_week] = byDay[p.day_of_week] || []).push(p);
        return byDay;
      }, {});
    },
  });

  const weekly = data || {};
  const selectedName = DAY_FULL[selectedDay];
  const periods = weekly[selectedName] || weekly[DAYS[selectedDay]] || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Timetable" />
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {DAYS.map((d, i) => (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDay(i)}
              style={[styles.dayTab, selectedDay === i && styles.dayTabActive, i === todayIdx && selectedDay !== i && styles.dayTabToday]}
            >
              <Text style={[styles.dayText, selectedDay === i && styles.dayTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} message="Couldn't load timetable" /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
          <Text style={styles.dayHeading}>{selectedName} · {periods.length} {periods.length === 1 ? 'period' : 'periods'}</Text>
          {periods.length === 0 ? (
            <EmptyState icon="calendar-outline" title="No Classes Scheduled" subtitle="Enjoy your day off! 🎉" />
          ) : (
            periods.map((p, i) => {
              const isBreak = (p.subject || p.subject_name || '').toLowerCase() === 'break';
              return (
                <View key={i} style={[styles.periodCard, isBreak && styles.breakCard]}>
                  <View style={styles.pBadge}><Text style={styles.pBadgeText}>{isBreak ? '☕' : `P${i + 1}`}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subject}>{p.subject_name || p.subject}</Text>
                    {!isBreak && (
                      <View style={styles.metaRow}>
                        <Ionicons name="person-outline" size={12} color={colors.textMuted} />
                        <Text style={styles.meta}>{p.teacher_name || p.teacher}</Text>
                        {p.room ? (
                          <>
                            <Ionicons name="location-outline" size={12} color={colors.textMuted} />
                            <Text style={styles.meta}>{p.room}</Text>
                          </>
                        ) : null}
                      </View>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.time}>{p.start_time}</Text>
                    <Text style={styles.timeSub}>to {p.end_time}</Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dayTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  dayTabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayTabToday: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  dayText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  dayTextActive: { color: '#fff' },
  dayHeading: { fontSize: 15, fontWeight: '700', color: colors.text },
  periodCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  breakCard: { borderStyle: 'dashed', borderColor: colors.border },
  pBadge: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  pBadgeText: { fontWeight: '700', color: colors.primary700, fontSize: 13 },
  subject: { fontSize: 14, fontWeight: '600', color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  meta: { fontSize: 12, color: colors.textMuted, marginRight: 6 },
  time: { fontSize: 12, color: colors.textMuted },
  timeSub: { fontSize: 10, color: colors.textLight },
});

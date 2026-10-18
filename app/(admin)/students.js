import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { AdminHeader } from '../../src/components/admin-ui';
import { Loading, EmptyState } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

export default function AdminStudents() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const q = useQuery({
    queryKey: ['admin-students', debounced],
    queryFn: async () => {
      const res = await api.get('/student/list', { params: { search: debounced || undefined, limit: 50 } });
      return res.data?.data || [];
    },
  });
  const rows = q.data || [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AdminHeader title="Students" subtitle="Search & view profiles" />
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.textLight} />
        <TextInput
          style={styles.search}
          placeholder="Search name, roll, phone…"
          placeholderTextColor={colors.textLight}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {q.isLoading ? <Loading /> : rows.length === 0 ? (
        <EmptyState icon="people-outline" title="No students found" />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10 }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}
        >
          {rows.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={styles.row}
              onPress={() => router.push(`/(admin)/student-detail?id=${s.id}&name=${encodeURIComponent(s.name)}`)}
            >
              <View style={styles.avatar}><Text style={styles.avatarText}>{(s.name || 'S').charAt(0).toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{s.name}</Text>
                <Text style={styles.sub}>{s.class_name || '—'} {s.section_name ? `· ${s.section_name}` : ''} · Roll {s.roll_number || '—'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', margin: 16, marginBottom: 8, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  search: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});

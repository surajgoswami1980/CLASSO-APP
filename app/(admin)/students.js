import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { AdminHeader } from '../../src/components/admin-ui';
import { Loading, EmptyState } from '../../src/components/ui';
import Picker from '../../src/components/Picker';
import { colors, radius } from '../../src/theme';

export default function AdminStudents() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [page, setPage] = useState(1);

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);
  React.useEffect(() => { setPage(1); }, [debounced, classId, sectionId]);

  const classesQ = useQuery({ queryKey: ['admin-classes'], queryFn: async () => (await api.get('/school/classes', { params: { all: 1 } })).data?.data || [] });
  const sectionsQ = useQuery({
    queryKey: ['admin-sections', classId],
    enabled: !!classId,
    queryFn: async () => (await api.get('/school/sections', { params: { class_id: classId, all: 1 } })).data?.data || [],
  });

  const q = useQuery({
    queryKey: ['admin-students', debounced, classId, sectionId, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.get('/student/list', {
        params: { search: debounced || undefined, class_id: classId || undefined, section_id: sectionId || undefined, page, limit: 20 },
      });
      return { rows: res.data?.data || [], total: res.data?.total || 0, pages: res.data?.total_pages || 1 };
    },
  });
  const rows = q.data?.rows || [];
  const pages = q.data?.pages || 1;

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

      <View style={styles.filterRow}>
        <Picker value={classId} onChange={(v) => { setClassId(v); setSectionId(''); }} placeholder="All classes" options={[{ label: 'All classes', value: '' }, ...(classesQ.data || []).map((c) => ({ label: c.name, value: String(c.id) }))]} />
        <Picker value={sectionId} onChange={setSectionId} placeholder="All sections" options={[{ label: 'All sections', value: '' }, ...(sectionsQ.data || []).map((s) => ({ label: s.name, value: String(s.id) }))]} />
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
          {pages > 1 ? (
            <View style={styles.pager}>
              <TouchableOpacity disabled={page <= 1} onPress={() => setPage(page - 1)}><Text style={[styles.pagerBtn, page <= 1 && { opacity: 0.35 }]}>Previous</Text></TouchableOpacity>
              <Text style={styles.sub}>Page {page} of {pages}</Text>
              <TouchableOpacity disabled={page >= pages} onPress={() => setPage(page + 1)}><Text style={[styles.pagerBtn, page >= pages && { opacity: 0.35 }]}>Next</Text></TouchableOpacity>
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  pagerBtn: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', margin: 16, marginBottom: 8, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  search: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});

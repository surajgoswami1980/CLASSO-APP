import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, ErrorState, EmptyState, Card } from '../../src/components/ui';
import { colors, radius } from '../../src/theme';

export default function Library() {
  const [tab, setTab] = useState('my');
  const [search, setSearch] = useState('');

  const my = useQuery({
    queryKey: ['my-books'],
    queryFn: async () => (await api.get('/library/my-books')).data?.data || { books: [], summary: {} },
  });
  const catalog = useQuery({
    queryKey: ['library-books', search],
    queryFn: async () => (await api.get('/library/book/list', { params: { search: search || undefined, limit: 50 } })).data?.data || [],
    enabled: tab === 'catalog',
  });

  const books = my.data?.books || [];
  const summary = my.data?.summary || {};
  const list = catalog.data || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Library" />
      <View style={styles.tabs}>
        {[['my', 'My Books'], ['catalog', 'Browse Catalog']].map(([k, label]) => (
          <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'my' ? (
        my.isLoading ? <Loading /> : my.error ? <ErrorState onRetry={my.refetch} message="Failed to load your books" /> : (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            <View style={styles.summaryRow}>
              <SummaryBox value={summary.total_issued ?? 0} label="Issued" color={colors.primary} />
              <SummaryBox value={summary.overdue ?? 0} label="Overdue" color={colors.red} />
              <SummaryBox value={`₹${Number(summary.outstanding_fine ?? 0).toFixed(0)}`} label="Fine Due" color={colors.amber} />
            </View>
            {Number(summary.outstanding_fine) > 0 && (
              <View style={styles.warn}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.amber} />
                <Text style={styles.warnText}>Outstanding fine of ₹{Number(summary.outstanding_fine).toFixed(2)}. Please settle at the library counter.</Text>
              </View>
            )}
            {books.length === 0 ? (
              <EmptyState icon="book-outline" title="No issued books" subtitle="You don't have any issued books right now." />
            ) : books.map((b) => (
              <BookRow key={b.id} title={b.book_title} author={b.book_author}
                badge={b.status === 'returned' ? 'Returned' : b.is_overdue ? 'Overdue' : 'Issued'}
                badgeColor={b.status === 'returned' ? colors.textMuted : b.is_overdue ? colors.red : colors.primary}
                sub={`Due ${b.due_date ? format(new Date(b.due_date), 'dd MMM yyyy') : '—'}`}
                extra={Number(b.current_fine) > 0 ? `Fine ₹${Number(b.current_fine).toFixed(2)}${b.fine_paid ? ' (paid)' : ''}` : null} />
            ))}
          </ScrollView>
        )
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={colors.textLight} />
            <TextInput style={styles.searchInput} placeholder="Search by title, author, ISBN..." placeholderTextColor={colors.textLight} value={search} onChangeText={setSearch} />
          </View>
          {catalog.isLoading ? <Loading /> : list.length === 0 ? (
            <EmptyState icon="book-outline" title={search ? 'No matches' : 'No books yet'} />
          ) : list.map((b) => (
            <BookRow key={b.id} title={b.title} author={b.author}
              badge={b.available_copies > 0 ? `${b.available_copies} available` : 'All issued'}
              badgeColor={b.available_copies > 0 ? colors.green : colors.red}
              sub={b.category || ''} />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function SummaryBox({ value, label, color }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', padding: 14 }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color }}>{value}</Text>
      <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>{label}</Text>
    </Card>
  );
}
function BookRow({ title, author, badge, badgeColor, sub, extra }) {
  return (
    <View style={styles.book}>
      <View style={styles.bookIcon}><Ionicons name="book" size={22} color={colors.teal} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.bookTitle} numberOfLines={1}>{title}</Text>
        <Text style={styles.bookAuthor}>{author || 'Unknown author'}</Text>
        <View style={styles.bookBadges}>
          <View style={[styles.pill, { backgroundColor: badgeColor + '22' }]}><Text style={{ color: badgeColor, fontSize: 11, fontWeight: '600' }}>{badge}</Text></View>
          {sub ? <Text style={styles.bookSub}>{sub}</Text> : null}
          {extra ? <View style={[styles.pill, { backgroundColor: colors.redBg }]}><Text style={{ color: colors.red, fontSize: 11, fontWeight: '600' }}>{extra}</Text></View> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 4 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: '#fff' },
  summaryRow: { flexDirection: 'row', gap: 10 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.amberBg, borderRadius: radius.md, padding: 10 },
  warnText: { flex: 1, fontSize: 11, color: colors.amber },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
  book: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 14 },
  bookIcon: { width: 44, height: 56, borderRadius: radius.md, backgroundColor: colors.tealBg, alignItems: 'center', justifyContent: 'center' },
  bookTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  bookAuthor: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  bookBadges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  bookSub: { fontSize: 11, color: colors.textMuted },
});

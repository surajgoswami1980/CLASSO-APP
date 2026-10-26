import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Loading, EmptyState, PrimaryButton } from '../../src/components/ui';
import FaceCapture from '../../src/components/FaceCapture';
import { colors, radius } from '../../src/theme';

/**
 * Shared-device KIOSK screen (free engine). The tablet is signed in as a
 * school admin. Staff: pick their name → (optional PIN) → show a live face
 * (guided capture) → entry/exit is marked. Liveness is confirmed on-device;
 * there is no cloud face-match, so this is free to run.
 */
export default function Kiosk() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null); // { user_id, name }
  const [pin, setPin] = useState('');
  const [action, setAction] = useState('in'); // in | out
  const [capturing, setCapturing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['kiosk-roster'],
    queryFn: async () => (await api.get('/attendance/kiosk/roster')).data?.data || [],
  });

  const roster = data || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter((r) => (r.name || '').toLowerCase().includes(q) || String(r.employee_id || '').includes(q));
  }, [roster, search]);

  const startCapture = (type) => {
    if (!selected) return Toast.show({ type: 'error', text1: 'Pick your name first' });
    setAction(type);
    setCapturing(true);
  };

  const onCaptured = async ({ straight }) => {
    setCapturing(false);
    setSubmitting(true);
    try {
      const url = action === 'in' ? '/attendance/kiosk/check-in' : '/attendance/kiosk/check-out';
      const res = await api.post(url, {
        user_id: selected.user_id,
        pin: pin || undefined,
        liveness_ok: true,
        selfie: straight,
      });
      Toast.show({ type: 'success', text1: res.data?.data?.message || 'Done' });
      // Reset for the next person.
      setSelected(null); setPin(''); setSearch('');
      refetch();
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Attendance Kiosk" showBack showBell={false} />

      {isLoading ? <Loading /> : (
        <View style={{ flex: 1 }}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search your name…"
              placeholderTextColor={colors.textLight}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
            {filtered.length === 0 ? (
              <EmptyState icon="people-outline" title="No one found" subtitle="Try a different name." />
            ) : filtered.map((p) => {
              const isSel = selected?.user_id === p.user_id;
              return (
                <TouchableOpacity key={p.user_id} style={[styles.row, isSel && styles.rowActive]} onPress={() => { setSelected(p); setPin(''); }}>
                  <View style={styles.avatar}><Text style={styles.avatarText}>{p.name?.[0]?.toUpperCase() || '?'}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{p.name}</Text>
                    {p.designation ? <Text style={styles.sub}>{p.designation}{p.department ? ` · ${p.department}` : ''}</Text> : null}
                  </View>
                  {isSel ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : <Ionicons name="chevron-forward" size={18} color={colors.textLight} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Action bar when someone is selected */}
      {selected && (
        <View style={styles.actionBar}>
          <Text style={styles.selName}>Marking for: <Text style={{ fontWeight: '800' }}>{selected.name}</Text></Text>
          <TextInput
            style={styles.pinInput}
            placeholder="PIN (if set)"
            placeholderTextColor={colors.textLight}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={10}
            value={pin}
            onChangeText={(t) => setPin(t.replace(/\D/g, ''))}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <TouchableOpacity style={[styles.actBtn, { backgroundColor: colors.green }]} disabled={submitting} onPress={() => startCapture('in')}>
                <Ionicons name="log-in-outline" size={18} color="#fff" />
                <Text style={styles.actText}>Check In</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <TouchableOpacity style={[styles.actBtn, { backgroundColor: colors.amber }]} disabled={submitting} onPress={() => startCapture('out')}>
                <Ionicons name="log-out-outline" size={18} color="#fff" />
                <Text style={styles.actText}>Check Out</Text>
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity onPress={() => { setSelected(null); setPin(''); }}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      <FaceCapture
        visible={capturing}
        mode="verify"
        direction="left"
        onDone={onCaptured}
        onClose={() => setCapturing(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 16, marginBottom: 0, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 12 },
  rowActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.primary, fontWeight: '800', fontSize: 18 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  actionBar: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border, padding: 16, gap: 12 },
  selName: { fontSize: 14, color: colors.text },
  pinInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: colors.text },
  actBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.md, paddingVertical: 13 },
  actText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  cancel: { textAlign: 'center', color: colors.textMuted, fontSize: 13, marginTop: 2 },
});

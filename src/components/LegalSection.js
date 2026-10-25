import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, TextInput, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import Toast from 'react-native-toast-message';
import api from '../services/api';
import { colors, radius } from '../theme';
import { websiteUrl } from '../config';

const LINKS = [
  { label: 'Privacy Policy', path: '/privacy', icon: 'shield-checkmark-outline' },
  { label: 'Terms of Service', path: '/terms', icon: 'document-text-outline' },
  { label: 'Refund Policy', path: '/refund-policy', icon: 'card-outline' },
];

/**
 * "Legal & privacy" card for the profile screens, with in-app account deletion
 * (required by the App Store, guideline 5.1.1(v), and Google Play's account deletion policy).
 */
export default function LegalSection({ onDeleted }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  const openUrl = (path) => WebBrowser.openBrowserAsync(`${websiteUrl}${path}`).catch(() => {});

  const submit = async () => {
    setBusy(true);
    try {
      const res = await api.post('/auth/delete-account', { reason: reason.trim() || undefined });
      setOpen(false);
      Toast.show({ type: 'success', text1: 'Deletion requested', text2: res.data?.message || 'We will confirm with your school within 30 days.' });
      onDeleted?.();
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Could not send request. Try again.' });
    } finally { setBusy(false); }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Legal & privacy</Text>
      {LINKS.map((l) => (
        <TouchableOpacity key={l.path} style={styles.row} onPress={() => openUrl(l.path)} accessibilityRole="link">
          <Ionicons name={l.icon} size={18} color={colors.textMuted} />
          <Text style={styles.rowText}>{l.label}</Text>
          <Ionicons name="open-outline" size={16} color={colors.textLight} />
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={[styles.row, { borderBottomWidth: 0 }]} onPress={() => { setTyped(''); setReason(''); setOpen(true); }} accessibilityRole="button">
        <Ionicons name="trash-outline" size={18} color={colors.red} />
        <Text style={[styles.rowText, { color: colors.red }]}>Delete account</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.iconWrap}><Ionicons name="trash-outline" size={22} color={colors.red} /></View>
            <Text style={styles.sheetTitle}>Delete your account?</Text>
            <Text style={styles.sheetText}>
              We'll verify the request with your school, then permanently delete your account, profile and linked devices within 30 days. Your school may keep records it is legally required to keep, such as attendance registers and fee receipts.
            </Text>
            <TextInput
              style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
              placeholder="Reason (optional)"
              placeholderTextColor={colors.textLight}
              value={reason}
              onChangeText={setReason}
              multiline
              maxLength={500}
            />
            <Text style={styles.label}>Type DELETE to confirm</Text>
            <TextInput style={styles.input} value={typed} onChangeText={setTyped} autoCapitalize="characters" placeholder="DELETE" placeholderTextColor={colors.textLight} />
            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancel} onPress={() => setOpen(false)} disabled={busy}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.danger, typed.trim() !== 'DELETE' && { opacity: 0.5 }]} disabled={typed.trim() !== 'DELETE' || busy} onPress={submit}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.dangerText}>Delete account</Text>}
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => openUrl('/data-deletion')}><Text style={styles.more}>What gets deleted?</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, paddingHorizontal: 14, paddingTop: 12 },
  title: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  rowText: { flex: 1, fontSize: 14, color: colors.text },
  backdrop: { flex: 1, backgroundColor: 'rgba(6,29,64,0.55)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 20 },
  iconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.redBg, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  sheetText: { fontSize: 13, lineHeight: 19, color: colors.textMuted, marginTop: 6, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text, marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancel: { flex: 1, paddingVertical: 13, alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.borderLight },
  cancelText: { fontWeight: '700', color: colors.textMuted },
  danger: { flex: 1, paddingVertical: 13, alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.red },
  dangerText: { fontWeight: '700', color: '#fff' },
  more: { textAlign: 'center', color: colors.primary, fontSize: 12, fontWeight: '600', marginTop: 14 },
});

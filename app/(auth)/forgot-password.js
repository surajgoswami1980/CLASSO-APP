import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { colors, radius, shadows, typography } from '../../src/theme';
import { PrimaryButton, FadeInView } from '../../src/components/ui';
import AuthShell from '../../src/components/AuthShell';
import QuiloLogo from '../../src/components/QuiloLogo';

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ school_code: '', identifier: '' });

  const submit = async () => {
    if (!form.school_code.trim() || !form.identifier.trim()) {
      return Toast.show({ type: 'error', text1: 'Please fill all fields' });
    }
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', {
        school_code: form.school_code.trim(),
        identifier: form.identifier.trim(),
      });
      setSent(true);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Something went wrong' });
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <FadeInView>
        <View style={styles.brand}>
          <View style={styles.logoWrap}><QuiloLogo size={54} /></View>
          <Text style={styles.eyebrow}>ACCOUNT RECOVERY</Text>
        </View>
        <View style={styles.card}>
        {sent ? (
          <View style={{ alignItems: 'center' }}>
            <Ionicons name="mail-outline" size={44} color={colors.green} />
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.sub}>If an account matches, we've sent a reset link. It expires in 30 minutes.</Text>
            <Link href="/(auth)/login" style={styles.link}>← Back to Sign In</Link>
          </View>
        ) : (
          <>
            <Text style={styles.title}>Forgot Password?</Text>
            <Text style={styles.sub}>Enter your school code and account to get a reset link.</Text>
            <Text style={styles.label}>School Code</Text>
            <TextInput
              style={[styles.input, { textAlign: 'center', letterSpacing: 3, fontWeight: '700' }]}
              autoCapitalize="characters"
              value={form.school_code}
              onChangeText={(t) => setForm({ ...form, school_code: t.toUpperCase() })}
            />
            <Text style={styles.label}>Email / Phone / ID</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="none"
              value={form.identifier}
              onChangeText={(t) => setForm({ ...form, identifier: t })}
            />
            <PrimaryButton title="Send Reset Link" loading={loading} onPress={submit} style={{ marginTop: 16 }} />
            <Link href="/(auth)/login" style={styles.link}>← Back to Sign In</Link>
          </>
        )}
        </View>
      </FadeInView>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', marginBottom: 20 },
  logoWrap: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  eyebrow: { marginTop: 12, fontSize: 10, lineHeight: 14, letterSpacing: 1.5, fontWeight: '800', color: colors.primary },
  card: { backgroundColor: colors.card, borderRadius: radius.xxl, borderWidth: 1, borderColor: colors.borderLight, padding: 24, ...shadows.raised },
  title: { ...typography.title, color: colors.navy, textAlign: 'center' },
  sub: { ...typography.bodySmall, color: colors.textMuted, textAlign: 'center', marginTop: 7, marginBottom: 12 },
  label: { fontSize: 12, lineHeight: 17, fontWeight: '700', color: colors.textMuted, marginBottom: 7, marginTop: 12 },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, color: colors.text, backgroundColor: colors.surfaceMuted },
  link: { color: colors.primary, fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 18 },
});

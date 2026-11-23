import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { colors, radius, shadows, typography } from '../../src/theme';
import { PrimaryButton, FadeInView } from '../../src/components/ui';
import AuthShell from '../../src/components/AuthShell';
import QuiloLogo from '../../src/components/QuiloLogo';

// Reachable via deep link schoolerp://reset-password?token=...
export default function ResetPassword() {
  const router = useRouter();
  const { token } = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [pwd, setPwd] = useState({ new: '', confirm: '' });

  const submit = async () => {
    if (pwd.new.length < 6) return Toast.show({ type: 'error', text1: 'Min 6 characters' });
    if (pwd.new !== pwd.confirm) return Toast.show({ type: 'error', text1: 'Passwords do not match' });
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, new_password: pwd.new });
      setDone(true);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Link invalid or expired' });
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <FadeInView>
        <View style={styles.brand}>
          <View style={styles.logoWrap}><QuiloLogo size={54} /></View>
          <Text style={styles.eyebrow}>SECURE YOUR ACCOUNT</Text>
        </View>
        <View style={styles.card}>
        {!token ? (
          <Text style={styles.sub}>This reset link is missing or malformed.</Text>
        ) : done ? (
          <View style={{ alignItems: 'center' }}>
            <Ionicons name="checkmark-circle-outline" size={44} color={colors.green} />
            <Text style={styles.title}>Password reset!</Text>
            <Text style={styles.sub}>You can now sign in with your new password.</Text>
            <PrimaryButton title="Go to Sign In" onPress={() => router.replace('/(auth)/login')} style={{ marginTop: 16, alignSelf: 'stretch' }} />
          </View>
        ) : (
          <>
            <Text style={styles.title}>Reset Your Password</Text>
            <Text style={styles.label}>New Password</Text>
            <TextInput style={styles.input} secureTextEntry value={pwd.new} onChangeText={(t) => setPwd({ ...pwd, new: t })} />
            <Text style={styles.label}>Confirm Password</Text>
            <TextInput style={styles.input} secureTextEntry value={pwd.confirm} onChangeText={(t) => setPwd({ ...pwd, confirm: t })} />
            <PrimaryButton title="Reset Password" loading={loading} onPress={submit} style={{ marginTop: 16 }} />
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
  sub: { ...typography.bodySmall, color: colors.textMuted, textAlign: 'center', marginTop: 7 },
  label: { fontSize: 12, lineHeight: 17, fontWeight: '700', color: colors.textMuted, marginBottom: 7, marginTop: 14 },
  input: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, color: colors.text, backgroundColor: colors.surfaceMuted },
});

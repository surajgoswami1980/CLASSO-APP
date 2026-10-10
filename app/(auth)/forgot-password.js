import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import { Link } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { colors, radius } from '../../src/theme';
import { PrimaryButton } from '../../src/components/ui';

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
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.bg },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 24 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  sub: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 6, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text },
  link: { color: colors.primary, fontSize: 13, textAlign: 'center', marginTop: 16 },
});

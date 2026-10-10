import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { colors, radius } from '../../src/theme';
import { PrimaryButton } from '../../src/components/ui';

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
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.bg },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 24 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  sub: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text },
});

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ImageBackground,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { useDispatch } from 'react-redux';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import api from '../../src/services/api';
import { setCredentials } from '../../src/store/slices/authSlice';
import { registerPushToken } from '../../src/services/push';
import { colors, radius } from '../../src/theme';
import { PrimaryButton } from '../../src/components/ui';
import QuiloLogo from '../../src/components/QuiloLogo';
import * as WebBrowser from 'expo-web-browser';
import { websiteUrl } from '../../src/config';

export default function Login() {
  const router = useRouter();
  const dispatch = useDispatch();

  const [step, setStep] = useState(1); // 1 school, 2 creds, 3 otp
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState(null);

  const [mode, setMode] = useState('password'); // password | otp
  const [otpConfig, setOtpConfig] = useState({ otp_login_enabled: false, channels: [] });
  const [otpChannel, setOtpChannel] = useState('email');
  const [otpMeta, setOtpMeta] = useState(null);
  const [otp, setOtp] = useState('');

  const [form, setForm] = useState({ school_code: '', identifier: '', password: '' });
  const [superMode, setSuperMode] = useState(false); // platform super-admin login

  // Account picker (shared number → multiple siblings)
  const [accounts, setAccounts] = useState(null);
  const [selectionToken, setSelectionToken] = useState('');

  const routeByRole = (user) => {
    // Register this device for push (fire-and-forget; never blocks login).
    registerPushToken();
    const r = user.role;
    if (r === 'school_admin' || r === 'school-admin' || r === 'sub_admin' || r === 'super-admin' || r === 'super_admin') {
      router.replace('/(admin)/dashboard');
    } else if (r === 'teacher' || r === 'incharge' || r === 'staff') {
      router.replace('/(app)/teacher');
    } else {
      router.replace('/(app)/dashboard');
    }
  };

  // Either sign in with the returned session, or show the account picker.
  const finishAuth = (data) => {
    if (data?.multiple) {
      setAccounts(data.accounts || []);
      setSelectionToken(data.selection_token);
      setStep(4);
      return;
    }
    const { access_token, refresh_token, user, school } = data;
    dispatch(setCredentials({ user, school, access_token, refresh_token }));
    Toast.show({ type: 'success', text1: `Welcome, ${user.name}!` });
    routeByRole(user);
  };

  const selectAccount = async (userId) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/select-account', { selection_token: selectionToken, user_id: userId });
      finishAuth(res.data.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Could not sign in to that account' });
    } finally { setLoading(false); }
  };

  const superAdminLogin = async () => {
    if (!form.identifier || !form.password) return Toast.show({ type: 'error', text1: 'Enter email & password' });
    setLoading(true);
    try {
      // admin-login accepts school_admin / sub_admin (and super_admin) by
      // email/phone without a school code.
      const res = await api.post('/auth/admin-login', {
        identifier: form.identifier.trim(),
        password: form.password,
      });
      const { access_token, refresh_token, user, school } = res.data.data;
      dispatch(setCredentials({ user, school: school || null, access_token, refresh_token }));
      Toast.show({ type: 'success', text1: `Welcome, ${user.name}!` });
      routeByRole(user);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Login failed' });
    } finally { setLoading(false); }
  };

  const lookupSchool = async () => {
    if (!form.school_code.trim()) return Toast.show({ type: 'error', text1: 'Enter school code' });
    setLoading(true);
    try {
      const res = await api.post('/auth/lookup-school', { school_code: form.school_code.trim() });
      setSchoolInfo(res.data.data);
      try {
        const otpRes = await api.post('/auth/otp/availability', { school_code: form.school_code.trim() });
        const cfg = otpRes.data.data || { otp_login_enabled: false, channels: [] };
        setOtpConfig(cfg);
        if (cfg.channels?.length) setOtpChannel(cfg.channels[0]);
      } catch { setOtpConfig({ otp_login_enabled: false, channels: [] }); }
      setMode('password');
      setStep(2);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'School not found' });
    } finally { setLoading(false); }
  };

  const loginPassword = async () => {
    if (!form.identifier || !form.password) return Toast.show({ type: 'error', text1: 'Fill all fields' });
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        school_code: form.school_code.trim(),
        identifier: form.identifier.trim(),
        password: form.password,
      });
      finishAuth(res.data.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Login failed' });
    } finally { setLoading(false); }
  };

  const requestOtp = async () => {
    if (!form.identifier.trim()) return Toast.show({ type: 'error', text1: 'Enter email or mobile' });
    setLoading(true);
    try {
      const res = await api.post('/auth/otp/request', {
        school_code: form.school_code.trim(),
        identifier: form.identifier.trim(),
        channel: otpChannel,
      });
      const data = res.data.data || {};
      setOtpMeta(data);
      setOtp('');
      setStep(3);
      Toast.show({ type: 'success', text1: data.dev_otp ? `Dev OTP: ${data.dev_otp}` : `OTP sent to ${data.masked || otpChannel}` });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Could not send OTP' });
    } finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    if (!otp.trim()) return Toast.show({ type: 'error', text1: 'Enter the OTP' });
    setLoading(true);
    try {
      const res = await api.post('/auth/otp/verify', {
        school_code: form.school_code.trim(),
        identifier: form.identifier.trim(),
        otp: otp.trim(),
      });
      finishAuth(res.data.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Invalid OTP' });
    } finally { setLoading(false); }
  };

  return (
    <ImageBackground source={require('../../assets/background.png')} resizeMode="cover" style={{ flex: 1 }}>
      {/* Soft white veil so the form stays readable over the artwork. */}
      <View style={styles.veil} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {schoolInfo ? (
          <View style={styles.brand}>
            <View style={styles.logo}><Text style={styles.logoText}>{schoolInfo.name?.[0]}</Text></View>
            <Text style={styles.schoolName}>{schoolInfo.name}</Text>
            {schoolInfo.board_affiliation ? <Text style={styles.sub}>{schoolInfo.board_affiliation}</Text> : null}
          </View>
        ) : (
          <View style={styles.brand}>
            <View style={styles.logoPlain}><QuiloLogo size={64} /></View>
            <Text style={styles.title}>MyClasses</Text>
            <Text style={styles.sub}>Manage Today. Build Brighter Tomorrows.</Text>
            <Text style={styles.sub}>Enter your school code to continue</Text>
          </View>
        )}

        <View style={styles.card}>
          {step === 1 && !superMode && (
            <>
              <Text style={styles.label}>School Code</Text>
              <TextInput
                style={[styles.input, styles.code]}
                autoCapitalize="characters"
                placeholder="e.g., DAV123"
                placeholderTextColor={colors.textLight}
                value={form.school_code}
                onChangeText={(t) => setForm({ ...form, school_code: t.toUpperCase() })}
              />
              <PrimaryButton title="Continue" loading={loading} onPress={lookupSchool} style={{ marginTop: 16 }} />
              <TouchableOpacity onPress={() => { setSuperMode(true); setForm({ ...form, identifier: '', password: '' }); }}>
                <Text style={[styles.backLink, { color: colors.primary, marginTop: 18 }]}>Admin login (email) →</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 1 && superMode && (
            <>
              <View style={styles.brandRow}><Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} /><Text style={styles.superTitle}>Admin Login</Text></View>
              <Text style={styles.label}>Email or Phone</Text>
              <TextInput
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="admin@school.com"
                placeholderTextColor={colors.textLight}
                value={form.identifier}
                onChangeText={(t) => setForm({ ...form, identifier: t })}
              />
              <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
              <View style={styles.pwdRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  secureTextEntry={!showPassword}
                  placeholder="Enter password"
                  placeholderTextColor={colors.textLight}
                  value={form.password}
                  onChangeText={(t) => setForm({ ...form, password: t })}
                />
                <TouchableOpacity style={styles.eye} onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <PrimaryButton title="Sign In" loading={loading} onPress={superAdminLogin} style={{ marginTop: 16 }} />
              <TouchableOpacity onPress={() => setSuperMode(false)}>
                <Text style={styles.backLink}>← Back to school login</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 2 && (
            <>
              {otpConfig.otp_login_enabled && (
                <View style={styles.toggle}>
                  {['password', 'otp'].map((m) => (
                    <TouchableOpacity key={m} style={[styles.toggleBtn, mode === m && styles.toggleActive]} onPress={() => setMode(m)}>
                      <Text style={[styles.toggleText, mode === m && styles.toggleTextActive]}>{m === 'password' ? 'Password' : 'OTP'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.label}>ID / Email / Phone</Text>
              <TextInput
                style={styles.input}
                autoCapitalize="none"
                placeholder="Employee ID, Email, or Phone"
                placeholderTextColor={colors.textLight}
                value={form.identifier}
                onChangeText={(t) => setForm({ ...form, identifier: t })}
              />

              {mode === 'password' ? (
                <>
                  <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
                  <View style={styles.pwdRow}>
                    <TextInput
                      style={[styles.input, { flex: 1, marginBottom: 0 }]}
                      secureTextEntry={!showPassword}
                      placeholder="Enter password"
                      placeholderTextColor={colors.textLight}
                      value={form.password}
                      onChangeText={(t) => setForm({ ...form, password: t })}
                    />
                    <TouchableOpacity style={styles.eye} onPress={() => setShowPassword(!showPassword)}>
                      <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                  <Link href="/(auth)/forgot-password" style={styles.forgot}>Forgot password?</Link>
                  <PrimaryButton title="Sign In" loading={loading} onPress={loginPassword} style={{ marginTop: 16 }} />
                </>
              ) : (
                <>
                  {otpConfig.channels?.length > 1 && (
                    <View style={[styles.toggle, { marginTop: 14 }]}>
                      {otpConfig.channels.includes('email') && (
                        <TouchableOpacity style={[styles.toggleBtn, otpChannel === 'email' && styles.toggleActive]} onPress={() => setOtpChannel('email')}>
                          <Text style={[styles.toggleText, otpChannel === 'email' && styles.toggleTextActive]}>Email</Text>
                        </TouchableOpacity>
                      )}
                      {otpConfig.channels.includes('mobile') && (
                        <TouchableOpacity style={[styles.toggleBtn, otpChannel === 'mobile' && styles.toggleActive]} onPress={() => setOtpChannel('mobile')}>
                          <Text style={[styles.toggleText, otpChannel === 'mobile' && styles.toggleTextActive]}>Mobile</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                  <PrimaryButton title="Send OTP" loading={loading} onPress={requestOtp} style={{ marginTop: 16 }} />
                </>
              )}

              <TouchableOpacity onPress={() => { setStep(1); setSchoolInfo(null); }}>
                <Text style={styles.backLink}>← Change School</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 3 && (
            <>
              <Text style={styles.otpTitle}>Enter OTP</Text>
              <Text style={styles.sub}>Sent to {otpMeta?.masked || otpChannel}</Text>
              <TextInput
                style={[styles.input, styles.otpInput]}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="______"
                placeholderTextColor={colors.textLight}
                value={otp}
                onChangeText={(t) => setOtp(t.replace(/\D/g, ''))}
              />
              <PrimaryButton title="Verify & Sign In" loading={loading} onPress={verifyOtp} style={{ marginTop: 8 }} />
              <View style={styles.otpActions}>
                <TouchableOpacity onPress={() => setStep(2)}><Text style={styles.backLink}>← Back</Text></TouchableOpacity>
                <TouchableOpacity onPress={requestOtp}><Text style={[styles.backLink, { color: colors.primary }]}>Resend OTP</Text></TouchableOpacity>
              </View>
            </>
          )}

          {step === 4 && (
            <>
              <Text style={styles.otpTitle}>Choose an account</Text>
              <Text style={styles.sub}>This number is linked to more than one account. Pick who to sign in as.</Text>
              <View style={{ gap: 10, marginTop: 14 }}>
                {(accounts || []).map((a) => (
                  <TouchableOpacity key={a.user_id} style={styles.acctRow} disabled={loading} onPress={() => selectAccount(a.user_id)}>
                    <View style={styles.acctAvatar}><Text style={styles.acctAvatarText}>{a.name?.[0]?.toUpperCase() || '?'}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.acctName} numberOfLines={1}>{a.name}</Text>
                      {a.masked_phone ? <Text style={styles.acctSub}>{a.masked_phone}</Text> : null}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity onPress={() => { setStep(1); setSchoolInfo(null); setAccounts(null); setSelectionToken(''); }}>
                <Text style={styles.backLink}>← Start over</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
        <Text style={styles.legal}>
          By signing in you agree to our{' '}
          <Text style={styles.legalLink} onPress={() => WebBrowser.openBrowserAsync(`${websiteUrl}/terms`).catch(() => {})}>Terms</Text>
          {' '}and{' '}
          <Text style={styles.legalLink} onPress={() => WebBrowser.openBrowserAsync(`${websiteUrl}/privacy`).catch(() => {})}>Privacy Policy</Text>.
        </Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  veil: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(244,248,254,0.82)' },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brand: { alignItems: 'center', marginBottom: 20 },
  logo: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  logoPlain: { marginBottom: 8 },
  logoText: { color: '#fff', fontSize: 24, fontWeight: '800' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  schoolName: { fontSize: 18, fontWeight: '700', color: colors.text },
  sub: { fontSize: 13, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 22 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text, marginBottom: 4, backgroundColor: '#fff' },
  code: { textAlign: 'center', letterSpacing: 4, fontWeight: '700' },
  pwdRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eye: { padding: 8 },
  forgot: { color: colors.primary, fontSize: 12, marginTop: 8, textAlign: 'right' },
  backLink: { color: colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 14 },
  toggle: { flexDirection: 'row', backgroundColor: colors.borderLight, borderRadius: radius.lg, padding: 4, marginBottom: 14 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radius.md },
  toggleActive: { backgroundColor: '#fff' },
  toggleText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  toggleTextActive: { color: colors.primary },
  otpTitle: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  otpInput: { textAlign: 'center', fontSize: 24, letterSpacing: 12, fontWeight: '700', marginTop: 14 },
  otpActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  acctRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 12 },
  acctAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  acctAvatarText: { color: colors.primary, fontWeight: '800', fontSize: 16 },
  acctName: { fontSize: 14, fontWeight: '700', color: colors.text },
  acctSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  superTitle: { fontSize: 15, fontWeight: '700', color: colors.primary },
  legal: { fontSize: 11, color: colors.textLight, textAlign: 'center', marginTop: 16, lineHeight: 16 },
  legalLink: { color: colors.primary, fontWeight: '600' },
});

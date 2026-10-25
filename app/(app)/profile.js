import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSelector, useDispatch } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import api from '../../src/services/api';
import ScreenHeader from '../../src/components/ScreenHeader';
import { Card, PrimaryButton } from '../../src/components/ui';
import { logout, setCredentials } from '../../src/store/slices/authSlice';
import { colors, radius } from '../../src/theme';
import LegalSection from '../../src/components/LegalSection';

export default function Profile() {
  const router = useRouter();
  const dispatch = useDispatch();
  const qc = useQueryClient();
  const { user, school, token, refreshToken } = useSelector((s) => s.auth);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [pwd, setPwd] = useState({ current: '', new: '', confirm: '' });

  const { data: profileData } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => (await api.get('/auth/me')).data?.data || (await api.get('/auth/me')).data,
  });

  useEffect(() => {
    if (profileData) setEditForm({ name: profileData.name || '', phone: profileData.phone || '' });
  }, [profileData]);

  const updateM = useMutation({
    mutationFn: async (d) => (await api.post('/auth/update-profile', d)).data?.data,
    onSuccess: (d) => {
      Toast.show({ type: 'success', text1: 'Profile updated!' });
      qc.invalidateQueries({ queryKey: ['user-profile'] });
      setEditing(false);
      dispatch(setCredentials({ user: { ...user, name: d.name, phone: d.phone, avatar: d.avatar }, school, access_token: token, refresh_token: refreshToken }));
    },
    onError: (e) => Toast.show({ type: 'error', text1: e.response?.data?.message || 'Update failed' }),
  });

  const p = profileData || user || {};
  const name = p.name || 'User';
  const role = p.role || user?.role || 'student';
  const isStudent = role === 'student' || role === 'parent';
  const isTeacher = role === 'teacher' || role === 'incharge';

  const changePwd = async () => {
    if (pwd.new !== pwd.confirm) return Toast.show({ type: 'error', text1: 'Passwords do not match' });
    if (pwd.new.length < 6) return Toast.show({ type: 'error', text1: 'Min 6 characters' });
    try {
      await api.post('/auth/change-password', { old_password: pwd.current, new_password: pwd.new });
      Toast.show({ type: 'success', text1: 'Password changed!' });
      setPwd({ current: '', new: '', confirm: '' }); setShowPwd(false);
    } catch (e) {
      Toast.show({ type: 'error', text1: e.response?.data?.message || 'Failed' });
    }
  };

  const doLogout = () => { dispatch(logout()); router.replace('/(auth)/login'); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Profile" showBack={false} showBell={false} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        {/* Avatar header */}
        <View style={styles.avatarCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text></View>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.role}>{role}{p.class_name ? ` | Class ${p.class_name}` : ''}{p.section_name ? ` - ${p.section_name}` : ''}</Text>
          {!editing && (
            <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
              <Ionicons name="create-outline" size={18} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        {editing && (
          <Card>
            <Text style={styles.sectionTitle}>Edit Profile</Text>
            <Text style={styles.label}>Full Name</Text>
            <TextInput style={styles.input} value={editForm.name} onChangeText={(t) => setEditForm({ ...editForm, name: t })} />
            <Text style={styles.label}>Phone</Text>
            <TextInput style={styles.input} value={editForm.phone} onChangeText={(t) => setEditForm({ ...editForm, phone: t })} keyboardType="phone-pad" />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <PrimaryButton title="Save Changes" loading={updateM.isPending} onPress={() => { if (!editForm.name.trim()) return Toast.show({ type: 'error', text1: 'Name required' }); updateM.mutate({ name: editForm.name.trim(), phone: editForm.phone.trim() }); }} style={{ flex: 1 }} />
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Personal info */}
        <Card>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <InfoRow icon="person-circle-outline" label="Full Name" value={name} />
          {isStudent && p.class_name ? <InfoRow icon="school-outline" label="Class & Section" value={`${p.class_name} ${p.section_name ? `- ${p.section_name}` : ''}`} /> : null}
          {isStudent && p.roll_number ? <InfoRow icon="id-card-outline" label="Roll Number" value={p.roll_number} /> : null}
          {isStudent && p.admission_number ? <InfoRow icon="id-card-outline" label="Admission No" value={p.admission_number} /> : null}
          {isTeacher && p.employee_id ? <InfoRow icon="id-card-outline" label="Employee ID" value={p.employee_id} /> : null}
          {isTeacher && p.designation ? <InfoRow icon="school-outline" label="Designation" value={p.designation} /> : null}
          {isTeacher && p.department ? <InfoRow icon="business-outline" label="Department" value={p.department} /> : null}
        </Card>

        {/* Contact */}
        <Card>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          {p.email ? <InfoRow icon="mail-outline" label="Email" value={p.email} /> : null}
          {p.phone ? <InfoRow icon="call-outline" label="Phone" value={p.phone} /> : null}
          {p.parent_name ? <InfoRow icon="people-outline" label="Parent Name" value={p.parent_name} /> : null}
          {p.parent_phone ? <InfoRow icon="call-outline" label="Parent Phone" value={p.parent_phone} /> : null}
        </Card>

        {/* School */}
        <Card>
          <Text style={styles.sectionTitle}>School Information</Text>
          <InfoRow icon="business-outline" label="School" value={school?.name || 'School'} />
          {school?.address ? <InfoRow icon="location-outline" label="Address" value={school.address} /> : null}
          {school?.phone ? <InfoRow icon="call-outline" label="School Phone" value={school.phone} /> : null}
        </Card>

        {/* Change password */}
        <Card>
          <TouchableOpacity style={styles.pwdToggle} onPress={() => setShowPwd(!showPwd)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="key-outline" size={16} color={colors.amber} />
              <Text style={styles.sectionTitle}>Change Password</Text>
            </View>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>{showPwd ? 'Cancel' : 'Change'}</Text>
          </TouchableOpacity>
          {showPwd && (
            <View style={{ marginTop: 10 }}>
              <TextInput style={styles.input} placeholder="Current Password" secureTextEntry placeholderTextColor={colors.textLight} value={pwd.current} onChangeText={(t) => setPwd({ ...pwd, current: t })} />
              <TextInput style={styles.input} placeholder="New Password" secureTextEntry placeholderTextColor={colors.textLight} value={pwd.new} onChangeText={(t) => setPwd({ ...pwd, new: t })} />
              <TextInput style={styles.input} placeholder="Confirm New Password" secureTextEntry placeholderTextColor={colors.textLight} value={pwd.confirm} onChangeText={(t) => setPwd({ ...pwd, confirm: t })} />
              <PrimaryButton title="Update Password" onPress={changePwd} style={{ marginTop: 4 }} />
            </View>
          )}
        </Card>

        <LegalSection onDeleted={doLogout} />

        <TouchableOpacity style={styles.logout} onPress={doLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.red} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={colors.textLight} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue} numberOfLines={1}>{value || 'N/A'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarCard: { backgroundColor: colors.primary, borderRadius: radius.xl, alignItems: 'center', padding: 24, position: 'relative' },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '800' },
  name: { color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 10 },
  role: { color: '#DBEAFE', fontSize: 13, textTransform: 'capitalize' },
  editBtn: { position: 'absolute', top: 16, right: 16, backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: radius.md },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginTop: 10, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text, marginBottom: 8 },
  cancelBtn: { paddingHorizontal: 18, justifyContent: 'center', backgroundColor: colors.borderLight, borderRadius: radius.lg },
  cancelText: { color: colors.textMuted, fontWeight: '600' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  infoLabel: { fontSize: 11, color: colors.textMuted },
  infoValue: { fontSize: 13, fontWeight: '600', color: colors.text },
  pwdToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.redBg, borderRadius: radius.lg, paddingVertical: 14 },
  logoutText: { color: colors.red, fontWeight: '600', fontSize: 14 },
});

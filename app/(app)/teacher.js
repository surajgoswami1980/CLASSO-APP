import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader from '../../src/components/ScreenHeader';
import { colors, radius } from '../../src/theme';

const MODULES = [
  { href: '/(app)/attendance-mark', label: 'Mark Attendance', desc: 'Mark daily student attendance', icon: 'checkmark-done-outline', color: '#16A34A', bg: '#DCFCE7' },
  { href: '/(app)/exam-marks', label: 'Enter Marks', desc: 'Upload exam & assessment marks', icon: 'school-outline', color: '#7C3AED', bg: '#F3E8FF' },
  { href: '/(app)/assignments', label: 'Assignments', desc: 'Create & manage homework', icon: 'document-text-outline', color: '#EA580C', bg: '#FFEDD5' },
  { href: '/(app)/classes', label: 'My Classes', desc: 'Your weekly schedule by day', icon: 'calendar-outline', color: '#2563EB', bg: '#DBEAFE' },
  { href: '/(app)/notifications', label: 'Notifications', desc: 'View notices', icon: 'notifications-outline', color: '#DC2626', bg: '#FEE2E2' },
  { href: '/(app)/transport', label: 'Transport', desc: 'View transport routes', icon: 'bus-outline', color: '#0891B2', bg: '#CFFAFE' },
];

export default function TeacherDashboard() {
  const router = useRouter();
  const { user } = useSelector((s) => s.auth);
  const name = user?.name || 'Teacher';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title={null} showBack={false} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={styles.welcome}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text></View>
          <View>
            <Text style={styles.hi}>Welcome,</Text>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.sub}>{user?.designation || 'Teacher Portal'}</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Quick Actions</Text>
        <View style={{ gap: 12 }}>
          {MODULES.map((m) => (
            <TouchableOpacity key={m.href} style={styles.module} onPress={() => router.push(m.href)}>
              <View style={[styles.modIcon, { backgroundColor: m.bg }]}>
                <Ionicons name={m.icon} size={24} color={m.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modTitle}>{m.label}</Text>
                <Text style={styles.modDesc}>{m.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  welcome: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderLight, padding: 18, marginBottom: 20 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.primary700, fontSize: 24, fontWeight: '800' },
  hi: { fontSize: 13, color: colors.textMuted },
  name: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted },
  sectionLabel: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12 },
  module: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 16 },
  modIcon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  modTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  modDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});

import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { colors, shadows } from '../../src/theme';

// One tab navigator, but the set of VISIBLE tabs differs by role. To avoid
// the role-based "flash" (student tabs briefly appearing for a teacher and
// vice-versa) we:
//   1. Wait for auth hydration before rendering any tabs.
//   2. Give the Tabs navigator a `key` that changes with the role, so Expo
//      Router rebuilds the bar cleanly instead of re-toggling `href` on the
//      same mounted screens (which is what caused the flash).
export default function AppLayout() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((s) => s.auth);

  useEffect(() => {
    if (hydrated && !isAuthenticated) router.replace('/(auth)/login');
  }, [hydrated, isAuthenticated]);

  const role = user?.role;
  // Office staff share the teacher shell (home, attendance, check-in).
  const isTeacher = role === 'teacher' || role === 'incharge' || role === 'staff';

  const screen = (name, title, icon, visible, href) => (
    <Tabs.Screen
      name={name}
      options={{
        title,
        href: visible ? (href || `/(app)/${name}`) : null,
        tabBarItemStyle: visible ? undefined : { display: 'none' },
        tabBarIcon: ({ color, focused }) => (
          <View style={[styles.tabIcon, focused && styles.tabIconActive]}>
            <Ionicons name={icon} size={21} color={color} />
          </View>
        ),
      }}
    />
  );

  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <Tabs
      // Rebuild the navigator when the role changes so the bar is correct from
      // the first paint (prevents cross-role tab flashing).
      key={isTeacher ? 'teacher-tabs' : 'student-tabs'}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarHideOnKeyboard: true,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      {/* Home — student vs teacher dashboard */}
      {screen('dashboard', 'Home', 'home-outline', !isTeacher)}
      {screen('teacher', 'Home', 'home-outline', isTeacher)}

      {/* Shared/role tabs — bottom bar is capped at 5 visible tabs per role.
          Student:  Home · Attendance · Timetable · Results · Profile
          Teacher:  Home · Attendance · Results   · Alerts  · Profile
          Anything else is reached from the dashboard cards (hidden below). */}
      {screen('attendance-my', 'Attendance', 'checkmark-done-outline', true)}
      {screen('timetable', 'Timetable', 'calendar-outline', !isTeacher)}
      {/* Results tab for everyone (teacher = whole class, student = own). */}
      {screen('exam-results', 'Results', 'ribbon-outline', true)}
      {/* Alerts is a tab only for teachers; students open it from the dashboard. */}
      {screen('notifications', 'Alerts', 'notifications-outline', isTeacher)}
      {screen('profile', 'Profile', 'person-circle-outline', true)}

      {/* Hidden (pushed from dashboards) — never shown in the tab bar */}
      {screen('store', 'Store', 'bag-outline', false)}
      {screen('events', 'Events', 'ticket-outline', false)}
      {screen('library', 'Library', 'book-outline', false)}
      {screen('fees', 'Fees', 'card-outline', false)}
      {screen('invoices', 'Invoices', 'receipt-outline', false)}
      {screen('transport', 'Transport', 'bus-outline', false)}
      {screen('assignments', 'Assignments', 'document-text-outline', false)}
      {screen('classes', 'Classes', 'easel-outline', false)}
      {screen('attendance-mark', 'Mark', 'create-outline', false)}
      {screen('check-in', 'Check in', 'finger-print-outline', false)}
      {screen('exam-marks', 'Marks', 'school-outline', false)}
    </Tabs>
  );
}


const styles = StyleSheet.create({
  tabBar: {
    height: 72,
    paddingTop: 7,
    paddingBottom: 9,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    ...shadows.raised,
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.08,
    elevation: 12,
  },
  tabItem: { paddingHorizontal: 2 },
  tabLabel: { fontSize: 10, lineHeight: 14, fontWeight: '700', marginTop: 1 },
  tabIcon: {
    width: 38,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: { backgroundColor: colors.primaryLight },
});
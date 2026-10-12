import React, { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';

// Students: Home · Timetable · Attendance · Store · Alerts · Profile
// Teachers: Home · Attendance · Events · Alerts · Profile
// Every screen in this group is declared exactly once; `href` toggles whether
// it appears in the tab bar for the current role (null = hidden, pushed route).
export default function AppLayout() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((s) => s.auth);

  useEffect(() => {
    if (hydrated && !isAuthenticated) router.replace('/(auth)/login');
  }, [hydrated, isAuthenticated]);

  const role = user?.role;
  const isTeacher = role === 'teacher' || role === 'incharge';

  const screen = (name, title, icon, visible, href) => (
    <Tabs.Screen
      name={name}
      options={{
        title,
        href: visible ? (href || `/(app)/${name}`) : null,
        tabBarIcon: ({ color, size }) => <Ionicons name={icon} size={size} color={color} />,
      }}
    />
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      {/* Home — student vs teacher dashboard */}
      {screen('dashboard', 'Home', 'home-outline', !isTeacher)}
      {screen('teacher', 'Home', 'home-outline', isTeacher)}

      {/* Shared/role tabs */}
      {screen('attendance-my', 'Attendance', 'checkmark-done-outline', true)}
      {screen('timetable', 'Timetable', 'calendar-outline', !isTeacher)}
      {screen('store', 'Store', 'bag-outline', !isTeacher)}
      {screen('events', 'Events', 'ticket-outline', isTeacher)}
      {screen('notifications', 'Alerts', 'notifications-outline', true)}
      {screen('profile', 'Profile', 'person-circle-outline', true)}

      {/* Hidden (pushed from dashboards) */}
      {screen('library', 'Library', 'book-outline', false)}
      {screen('fees', 'Fees', 'card-outline', false)}
      {screen('transport', 'Transport', 'bus-outline', false)}
      {screen('assignments', 'Assignments', 'document-text-outline', false)}
      {screen('classes', 'Classes', 'easel-outline', false)}
      {screen('attendance-mark', 'Mark', 'create-outline', false)}
      {screen('exam-marks', 'Marks', 'school-outline', false)}
      {screen('exam-results', 'Results', 'ribbon-outline', false)}
    </Tabs>
  );
}

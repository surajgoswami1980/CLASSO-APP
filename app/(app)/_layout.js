import React, { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';

// Student/parent get a bottom tab bar (Home, Timetable, Attendance, Library,
// Alerts, Profile). Teachers get Home + Alerts + Profile. All other module
// screens are plain routes inside this group, pushed via router.push and
// hidden from the tab bar (href: null).
export default function AppLayout() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((s) => s.auth);

  useEffect(() => {
    if (hydrated && !isAuthenticated) router.replace('/(auth)/login');
  }, [hydrated, isAuthenticated]);

  const role = user?.role;
  const isTeacher = role === 'teacher' || role === 'incharge';

  const tab = (name, title, icon) => (
    <Tabs.Screen
      name={name}
      options={{
        title,
        tabBarIcon: ({ color, size }) => <Ionicons name={icon} size={size} color={color} />,
      }}
    />
  );

  const hidden = (name) => <Tabs.Screen name={name} options={{ href: null }} />;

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
      {/* Student home */}
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          href: isTeacher ? null : '/(app)/dashboard',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      {/* Teacher home */}
      <Tabs.Screen
        name="teacher"
        options={{
          title: 'Home',
          href: isTeacher ? '/(app)/teacher' : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />

      {!isTeacher && tab('timetable', 'Timetable', 'calendar-outline')}
      {!isTeacher && tab('attendance-my', 'Attendance', 'checkmark-done-outline')}
      {!isTeacher && tab('library', 'Library', 'book-outline')}

      {tab('notifications', 'Alerts', 'notifications-outline')}
      {tab('profile', 'Profile', 'person-circle-outline')}

      {/* Hidden routes (pushed from dashboards) */}
      {isTeacher && hidden('timetable')}
      {isTeacher && hidden('attendance-my')}
      {isTeacher && hidden('library')}
      {hidden('fees')}
      {hidden('transport')}
      {hidden('events')}
      {hidden('assignments')}
      {hidden('classes')}
      {hidden('attendance-mark')}
      {hidden('exam-marks')}
      {hidden('exam-results')}
    </Tabs>
  );
}

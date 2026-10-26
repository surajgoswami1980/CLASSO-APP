import React, { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';

// School admin / sub-admin bottom tabs: Dashboard · Fees · Students · Store · Profile
export default function AdminLayout() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((s) => s.auth);

  useEffect(() => {
    if (hydrated && !isAuthenticated) router.replace('/(auth)/login');
  }, [hydrated, isAuthenticated]);

  const tab = (name, title, icon) => (
    <Tabs.Screen
      name={name}
      options={{ title, tabBarIcon: ({ color, size }) => <Ionicons name={icon} size={size} color={color} /> }}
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
      {tab('dashboard', 'Home', 'grid-outline')}
      {tab('fees', 'Fees', 'cash-outline')}
      {tab('students', 'Students', 'people-outline')}
      {tab('store-orders', 'Orders', 'bag-handle-outline')}
      {tab('profile', 'Profile', 'person-circle-outline')}
      {/* Hidden (pushed) */}
      <Tabs.Screen name="fee-class" options={{ href: null }} />
      <Tabs.Screen name="student-detail" options={{ href: null }} />
      <Tabs.Screen name="check-in" options={{ href: null }} />
      <Tabs.Screen name="kiosk" options={{ href: null }} />
    </Tabs>
  );
}

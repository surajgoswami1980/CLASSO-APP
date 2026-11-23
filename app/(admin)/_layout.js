import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { colors, shadows } from '../../src/theme';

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
      options={{
        title,
        tabBarIcon: ({ color, focused }) => (
          <View style={[styles.tabIcon, focused && styles.tabIconActive]}>
            <Ionicons name={icon} size={21} color={color} />
          </View>
        ),
      }}
    />
  );

  return (
    <Tabs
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
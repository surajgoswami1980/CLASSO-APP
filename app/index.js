import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { colors } from '../src/theme';

// Splash/redirect gate. Waits for auth hydration, then routes by role.
export default function Index() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((s) => s.auth);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    const role = user?.role;
    if (role === 'school_admin' || role === 'sub_admin') {
      router.replace('/(admin)/dashboard');
    } else if (role === 'teacher' || role === 'incharge' || role === 'staff') {
      router.replace('/(app)/teacher');
    } else {
      router.replace('/(app)/dashboard');
    }
  }, [hydrated, isAuthenticated, user]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

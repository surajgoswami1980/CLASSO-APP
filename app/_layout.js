import React, { useEffect, useState } from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider, useDispatch } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import Toast from 'react-native-toast-message';
import { store } from '../src/store/store';
import { loadPersistedAuth } from '../src/store/slices/authSlice';
import { colors } from '../src/theme';

// Keep the native splash visible until we're ready to show our own.
SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: 1 } },
});

function Boot({ children }) {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(loadPersistedAuth());
  }, [dispatch]);
  return children;
}

function FullScreenSplash() {
  return (
    <View style={styles.splashContainer}>
      <Image
        source={require('../assets/splash.png')}
        style={styles.splashImage}
        resizeMode="cover"
      />
    </View>
  );
}

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Hide the native splash as soon as our JS is mounted, then show
    // our own full-screen splash for a short, controlled duration.
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <Boot>
              <StatusBar style="dark" backgroundColor={colors.card} />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade_from_bottom' }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(app)" />
                <Stack.Screen name="(admin)" />
              </Stack>
              <Toast />
              {showSplash && <FullScreenSplash />}
            </Boot>
          </SafeAreaProvider>
        </QueryClientProvider>
      </Provider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.navy900,
    zIndex: 9999,
  },
  splashImage: {
    width: '100%',
    height: '100%',
  },
});

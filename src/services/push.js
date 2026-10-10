import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import api from './api';

// Foreground notifications still show a banner/alert.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Ask for permission, obtain the device push token, and register it with the
 * API so the backend can target this device. Safe to call repeatedly (the
 * API upserts). No-op on simulators / when permission is denied.
 *
 * NOTE: real push requires a Firebase/FCM config in a dev/production build.
 * In Expo Go this will often return no token — that's expected; in-app
 * notifications still work. The token is only sent to the backend if obtained.
 */
export async function registerPushToken() {
  try {
    if (!Device.isDevice) return; // no push on simulators

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    // Prefer the native device (FCM/APNs) token so our firebase-admin backend
    // can send directly. Falls back silently if unavailable.
    let token = null;
    try {
      const devicePush = await Notifications.getDevicePushTokenAsync();
      token = devicePush?.data || null;
    } catch {
      // ignore — may require a dev build with FCM configured
    }

    // As a fallback (e.g. Expo push), try the Expo token too.
    if (!token) {
      try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        const expoPush = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
        token = expoPush?.data || null;
      } catch {
        // ignore
      }
    }

    if (!token) return;

    await api.post('/notification/register-token', {
      token,
      platform: Platform.OS,
    });
  } catch {
    // Never let push registration break the app flow.
  }
}

export async function unregisterPushToken() {
  try {
    const devicePush = await Notifications.getDevicePushTokenAsync().catch(() => null);
    const token = devicePush?.data;
    if (token) await api.post('/notification/unregister-token', { token });
  } catch {
    // ignore
  }
}

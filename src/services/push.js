import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import api from './api';

// expo-notifications' remote-push APIs were removed from Expo Go in SDK 53.
// Importing/using it there throws, which would crash any screen that touches
// push. We therefore load it lazily and treat it as optional: in Expo Go push
// is simply a no-op; in a dev/production build it works normally.
const isExpoGo = Constants.appOwnership === 'expo';

let Notifications = null;
function getNotifications() {
  if (isExpoGo) return null;
  if (Notifications) return Notifications;
  try {
    // eslint-disable-next-line global-require
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
    return Notifications;
  } catch {
    return null;
  }
}

/**
 * Ask for permission, obtain the device push token, and register it with the
 * API so the backend can target this device. Safe to call repeatedly (the
 * API upserts). No-op on simulators, in Expo Go, or when permission denied.
 */
export async function registerPushToken() {
  try {
    const N = getNotifications();
    if (!N) return; // Expo Go or module unavailable — push disabled.
    if (!Device.isDevice) return; // no push on simulators

    const { status: existing } = await N.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      const req = await N.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') return;

    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: N.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    // Prefer the native device (FCM/APNs) token so our firebase-admin backend
    // can send directly. Falls back silently if unavailable.
    let token = null;
    try {
      const devicePush = await N.getDevicePushTokenAsync();
      token = devicePush?.data || null;
    } catch {
      // ignore — may require a dev build with FCM configured
    }

    // As a fallback (e.g. Expo push), try the Expo token too.
    if (!token) {
      try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        const expoPush = await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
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
    const N = getNotifications();
    if (!N) return;
    const devicePush = await N.getDevicePushTokenAsync().catch(() => null);
    const token = devicePush?.data;
    if (token) await api.post('/notification/unregister-token', { token });
  } catch {
    // ignore
  }
}

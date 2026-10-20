import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import * as Device from 'expo-device';

const KEY = 'erp_device_id';

/**
 * Stable per-install device id used to bind self-attendance to one phone.
 * Android: ANDROID_ID (per app signing key + user). iOS: identifierForVendor.
 * Falls back to a random id persisted in storage.
 */
export async function getDeviceInfo() {
  let id = null;
  try {
    id = Platform.OS === 'android' ? Application.getAndroidId() : await Application.getIosIdForVendorAsync();
  } catch {}
  if (!id) {
    id = await AsyncStorage.getItem(KEY);
    if (!id) {
      id = `gen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      await AsyncStorage.setItem(KEY, id);
    }
  }
  return {
    device_id: `${Platform.OS}:${id}`,
    device_name: [Device.manufacturer, Device.modelName].filter(Boolean).join(' ') || 'Phone',
    platform: Platform.OS,
  };
}

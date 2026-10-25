import Constants from 'expo-constants';

// Standalone API-URL resolver. Kept dependency-free (only expo-constants) so
// it can be imported from anywhere — api.js, UI components, services — without
// dragging in axios or the Redux store and risking a circular import (which
// previously made `apiBaseUrl` resolve to a module object → "[object Object]").

// Port the NestJS API listens on.
const API_PORT = 7002;

// Pull the LAN host the Expo dev server is served from (the IP your phone
// already connected to for the JS bundle), then point the API at the same host.
function resolveHostFromExpo() {
  let hostUri = null;
  try {
    hostUri =
      Constants.expoConfig?.hostUri ||
      Constants.expoGoConfig?.hostUri ||
      Constants.manifest2?.extra?.expoClient?.hostUri ||
      (typeof Constants.manifest === 'object' ? Constants.manifest?.hostUri : null) ||
      (typeof Constants.manifest === 'object' ? Constants.manifest?.debuggerHost : null);
  } catch {
    hostUri = null;
  }
  if (!hostUri || typeof hostUri !== 'string') return null;
  const host = hostUri.replace(/^\w+:\/\//, '').split(':')[0];
  if (!host) return null;
  return `http://${host}:${API_PORT}`;
}

function resolve() {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (typeof envUrl === 'string' && envUrl) return envUrl;

  const extra = Constants.expoConfig?.extra?.apiUrl;
  if (typeof extra === 'string' && extra) return extra;

  const auto = resolveHostFromExpo();
  if (auto) return auto;

  // Android emulator loopback fallback.
  return `http://10.0.2.2:${API_PORT}`;
}

// Always a plain string.
export const apiBaseUrl = String(resolve());

// Public website (privacy policy, terms, account deletion pages).
export const websiteUrl = String(
  process.env.EXPO_PUBLIC_WEBSITE_URL || Constants.expoConfig?.extra?.websiteUrl || 'https://myclasses.app',
).replace(/\/+$/, '');

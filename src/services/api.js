import axios from 'axios';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store/store';
import { logout } from '../store/slices/authSlice';

// On Android emulator, localhost of the host machine is 10.0.2.2.
// Override via app.json > expo.extra.apiUrl or EXPO_PUBLIC_API_URL.
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  Constants.expoConfig?.extra?.apiUrl ||
  'http://10.0.2.2:7002';

export const apiBaseUrl = API_URL;

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

// Attach token from AsyncStorage on every request.
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('erp_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {}
  return config;
});

// Refresh-token on 401, mirroring the web client.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    if (status === 401 && !error.config._retry) {
      error.config._retry = true;
      try {
        const refreshToken = await AsyncStorage.getItem('erp_refresh_token');
        if (refreshToken) {
          const res = await axios.post(`${API_URL}/auth/refresh-token`, {
            refresh_token: refreshToken,
          });
          const newToken = res.data.data.access_token;
          await AsyncStorage.setItem('erp_token', newToken);
          error.config.headers.Authorization = `Bearer ${newToken}`;
          return api(error.config);
        }
      } catch (e) {
        store.dispatch(logout());
      }
      store.dispatch(logout());
    }
    return Promise.reject(error);
  },
);

export default api;

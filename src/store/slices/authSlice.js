import { createSlice } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

const initialState = {
  user: null,
  school: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  hydrated: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, school, access_token, refresh_token } = action.payload;
      state.user = user;
      state.school = school;
      state.token = access_token;
      state.refreshToken = refresh_token;
      state.isAuthenticated = true;
      // Persist (fire-and-forget).
      AsyncStorage.multiSet([
        ['erp_token', access_token || ''],
        ['erp_refresh_token', refresh_token || ''],
        ['erp_user', JSON.stringify(user || null)],
        ['erp_school', JSON.stringify(school || null)],
      ]).catch(() => {});
    },
    logout: (state) => {
      state.user = null;
      state.school = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      AsyncStorage.multiRemove([
        'erp_token',
        'erp_refresh_token',
        'erp_user',
        'erp_school',
      ]).catch(() => {});
    },
    // Hydrate from AsyncStorage at app start. Payload is the parsed object.
    hydrateAuth: (state, action) => {
      const data = action.payload;
      state.hydrated = true;
      if (data?.token && data?.user) {
        state.token = data.token;
        state.refreshToken = data.refreshToken;
        state.user = data.user;
        state.school = data.school;
        state.isAuthenticated = true;
      }
    },
  },
});

export const { setCredentials, logout, hydrateAuth } = authSlice.actions;

// Thunk helper to read persisted auth and dispatch hydrateAuth.
export const loadPersistedAuth = () => async (dispatch) => {
  try {
    const entries = await AsyncStorage.multiGet([
      'erp_token',
      'erp_refresh_token',
      'erp_user',
      'erp_school',
    ]);
    const map = Object.fromEntries(entries);
    dispatch(
      hydrateAuth({
        token: map.erp_token || null,
        refreshToken: map.erp_refresh_token || null,
        user: map.erp_user ? JSON.parse(map.erp_user) : null,
        school: map.erp_school ? JSON.parse(map.erp_school) : null,
      }),
    );
  } catch {
    dispatch(hydrateAuth({}));
  }
};

export default authSlice.reducer;

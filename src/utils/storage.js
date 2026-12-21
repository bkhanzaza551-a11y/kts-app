import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  TOKEN: '@kts_token',
  USER: '@kts_user',
  ONBOARDED: '@kts_onboarded',
  THEME: '@kts_theme',
  CURRENCY: '@kts_currency',
  FX_RATES: '@kts_fx_rates',
  TOUR_COMPLETED: '@kts_tour_completed',
  PENDING_REFERRAL_CODE: '@kts_pending_referral_code',
  // Install-scoped: keep this across account logout/reset to prevent replay.
  INSTALL_REFERRAL_CAPTURED: '@kts_install_referral_captured',
};

const profilePromptKey = (userId) => `@kts_profile_prompt_count_${String(userId)}`;

export const storage = {
  getToken: () => AsyncStorage.getItem(KEYS.TOKEN),
  setToken: (token) => AsyncStorage.setItem(KEYS.TOKEN, token),
  removeToken: () => AsyncStorage.removeItem(KEYS.TOKEN),

  getUser: async () => {
    const json = await AsyncStorage.getItem(KEYS.USER);
    return json ? JSON.parse(json) : null;
  },
  setUser: (user) => user ? AsyncStorage.setItem(KEYS.USER, JSON.stringify(user)) : AsyncStorage.removeItem(KEYS.USER),
  removeUser: () => AsyncStorage.removeItem(KEYS.USER),

  isOnboarded: async () => {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
    return val === 'true';
  },
  setOnboarded: () => AsyncStorage.setItem(KEYS.ONBOARDED, 'true'),

  hasSeenTour: async () => {
    const val = await AsyncStorage.getItem(KEYS.TOUR_COMPLETED);
    return val === 'true';
  },
  setTourCompleted: () => AsyncStorage.setItem(KEYS.TOUR_COMPLETED, 'true'),
  resetTour: () => AsyncStorage.removeItem(KEYS.TOUR_COMPLETED),

  getProfilePromptCount: async (userId) => {
    const value = await AsyncStorage.getItem(profilePromptKey(userId));
    const count = Number.parseInt(value || '0', 10);
    return Number.isFinite(count) && count > 0 ? count : 0;
  },
  incrementProfilePromptCount: async (userId) => {
    const key = profilePromptKey(userId);
    const value = await AsyncStorage.getItem(key);
    const current = Number.parseInt(value || '0', 10);
    const next = (Number.isFinite(current) && current > 0 ? current : 0) + 1;
    await AsyncStorage.setItem(key, String(next));
    return next;
  },

  getPendingReferralCode: () => AsyncStorage.getItem(KEYS.PENDING_REFERRAL_CODE),
  hasCapturedInstallReferral: async () => (await AsyncStorage.getItem(KEYS.INSTALL_REFERRAL_CAPTURED)) === 'true',
  setInstallReferralCaptured: () => AsyncStorage.setItem(KEYS.INSTALL_REFERRAL_CAPTURED, 'true'),
  setPendingReferralCode: (code) => AsyncStorage.setItem(KEYS.PENDING_REFERRAL_CODE, code),
  clearPendingReferralCode: () => AsyncStorage.removeItem(KEYS.PENDING_REFERRAL_CODE),

  getTheme: () => AsyncStorage.getItem(KEYS.THEME),
  setTheme: (mode) => AsyncStorage.setItem(KEYS.THEME, mode),

  getCurrency: async () => {
    const val = await AsyncStorage.getItem(KEYS.CURRENCY);
    return val || 'USD';
  },
  setCurrency: (currency) => AsyncStorage.setItem(KEYS.CURRENCY, currency),
  getFxRates: async () => {
    const json = await AsyncStorage.getItem(KEYS.FX_RATES);
    return json ? JSON.parse(json) : null;
  },
  setFxRates: (payload) => AsyncStorage.setItem(KEYS.FX_RATES, JSON.stringify(payload)),

  clearAuth: () => AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.USER]),

  clearAll: () => AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.USER, KEYS.ONBOARDED, KEYS.CURRENCY, KEYS.FX_RATES, KEYS.THEME, KEYS.TOUR_COMPLETED, KEYS.PENDING_REFERRAL_CODE]),
};

export default storage;

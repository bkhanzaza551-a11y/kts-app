import { configureStore } from '@reduxjs/toolkit';
import authReducer, {
  googleLogin,
  register,
  loadProfile,
} from '../src/store/authSlice';
import { authApi } from '../src/api/auth';
import { storage } from '../src/utils/storage';
import { captureInstallReferral } from '../src/services/referralAttribution';
import { NativeModules } from 'react-native';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: { InstallReferrer: { getInstallReferrer: jest.fn() } },
}));
jest.mock('../src/api/auth', () => ({
  authApi: {
    googleAuth: jest.fn(),
    register: jest.fn(),
    getProfile: jest.fn(),
  },
}));
jest.mock('../src/utils/storage', () => ({
  storage: {
    getPendingReferralCode: jest.fn(),
    setPendingReferralCode: jest.fn(),
    hasCapturedInstallReferral: jest.fn(),
    setInstallReferralCaptured: jest.fn(),
    clearPendingReferralCode: jest.fn(),
    setToken: jest.fn(),
    setUser: jest.fn(),
  },
}));

beforeEach(() => {
  jest.resetAllMocks();
  storage.getPendingReferralCode.mockResolvedValue(null);
  storage.hasCapturedInstallReferral.mockResolvedValue(false);
  NativeModules.InstallReferrer.getInstallReferrer.mockResolvedValue(null);
  authApi.googleAuth.mockResolvedValue({
    data: { data: { token: 'test-token', user: { id: 1 } } },
  });
  authApi.register.mockResolvedValue({
    data: {
      data: { requires_email_verification: true, email: 'test@example.test' },
    },
  });
});
const makeStore = () => configureStore({ reducer: { auth: authReducer } });

test('Google signup from the login screen forwards the captured partner code', async () => {
  storage.getPendingReferralCode.mockResolvedValue('KTS-PARTNER-001');
  await makeStore().dispatch(googleLogin({ id_token: 'google-test-token' }));
  expect(authApi.googleAuth).toHaveBeenCalledWith({
    id_token: 'google-test-token',
    referral_code: 'KTS-PARTNER-001',
  });
});
test('email signup preserves the install referral even before form state loads', async () => {
  storage.getPendingReferralCode.mockResolvedValue('KTS-PARTNER-001');
  await makeStore().dispatch(
    register({
      name: 'Test',
      email: 'test@example.test',
      referral_code: undefined,
    }),
  );
  expect(authApi.register).toHaveBeenCalledWith(
    expect.objectContaining({ referral_code: 'KTS-PARTNER-001' }),
  );
});
test('an explicit manual code is normalized and retained', async () => {
  storage.getPendingReferralCode.mockResolvedValue('KTS-OTHER-001');
  await makeStore().dispatch(
    googleLogin({
      id_token: 'google-test-token',
      referral_code: ' kts-chosen-002 ',
    }),
  );
  expect(authApi.googleAuth).toHaveBeenCalledWith({
    id_token: 'google-test-token',
    referral_code: 'KTS-CHOSEN-002',
  });
});
test('a completed install capture is not replayed after successful signup clears pending data', async () => {
  storage.hasCapturedInstallReferral.mockResolvedValue(true);
  expect(await captureInstallReferral()).toBeNull();
  expect(
    NativeModules.InstallReferrer.getInstallReferrer,
  ).not.toHaveBeenCalled();
});
test('successful capture saves the code and marks that install as read', async () => {
  NativeModules.InstallReferrer.getInstallReferrer.mockResolvedValue(
    'referral_code=KTS-PARTNER-001',
  );
  expect(await captureInstallReferral()).toBe('KTS-PARTNER-001');
  expect(storage.setPendingReferralCode).toHaveBeenCalledWith(
    'KTS-PARTNER-001',
  );
  expect(storage.setInstallReferralCaptured).toHaveBeenCalled();
});
test('temporary Play service failure stays retryable', async () => {
  NativeModules.InstallReferrer.getInstallReferrer.mockRejectedValue(
    new Error('Unavailable'),
  );
  expect(await captureInstallReferral()).toBeNull();
  expect(storage.setInstallReferralCaptured).not.toHaveBeenCalled();
});
test('install to Google signup to app relaunch preserves attribution exactly once', async () => {
  let pending = null,
    captured = false;
  storage.getPendingReferralCode.mockImplementation(async () => pending);
  storage.setPendingReferralCode.mockImplementation(async (value) => {
    pending = value;
  });
  storage.hasCapturedInstallReferral.mockImplementation(async () => captured);
  storage.setInstallReferralCaptured.mockImplementation(async () => {
    captured = true;
  });
  storage.clearPendingReferralCode.mockImplementation(async () => {
    pending = null;
  });
  NativeModules.InstallReferrer.getInstallReferrer.mockResolvedValue(
    'referral_code=KTS-INSTALL-001',
  );
  await captureInstallReferral();
  const store = makeStore();
  await store.dispatch(googleLogin({ id_token: 'google-test-token' }));
  expect(store.getState().auth.isLoggedIn).toBe(true);
  expect(authApi.googleAuth).toHaveBeenCalledWith({
    id_token: 'google-test-token',
    referral_code: 'KTS-INSTALL-001',
  });
  expect(pending).toBeNull();
  expect(await captureInstallReferral()).toBeNull();
  expect(
    NativeModules.InstallReferrer.getInstallReferrer,
  ).toHaveBeenCalledTimes(1);
});
test('failed signup retains the pending referral for retry', async () => {
  storage.getPendingReferralCode.mockResolvedValue('KTS-PARTNER-001');
  authApi.googleAuth.mockRejectedValue(new Error('Temporary network failure'));
  const store = makeStore();
  const result = await store.dispatch(
    googleLogin({ id_token: 'google-test-token' }),
  );
  expect(result.type).toBe(googleLogin.rejected.type);
  expect(store.getState().auth.isLoggedIn).toBe(false);
  expect(storage.clearPendingReferralCode).not.toHaveBeenCalled();
});

test('profile refresh applies newly approved partner roles to an existing mobile session', async () => {
  const approved = {
    id: 7,
    name: 'Partner Test',
    roles: [{ slug: 'user' }, { slug: 'partner' }],
  };
  authApi.getProfile.mockResolvedValue({ data: { data: { user: approved } } });
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        ...authReducer(undefined, { type: '@@INIT' }),
        user: { id: 7, roles: [{ slug: 'user' }] },
        isLoggedIn: true,
      },
    },
  });
  await store.dispatch(loadProfile());
  expect(
    store.getState().auth.user.roles.some((role) => role.slug === 'partner'),
  ).toBe(true);
  expect(storage.setUser).toHaveBeenCalledWith(approved);
  expect(store.getState().auth.isLoggedIn).toBe(true);
});

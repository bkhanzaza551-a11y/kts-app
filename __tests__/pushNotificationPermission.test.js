const mockCheck = jest.fn();
const mockRequest = jest.fn();
const mockAlert = jest.fn();
const mockOpenSettings = jest.fn();
const mockRequestFirebasePermission = jest.fn();

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 33 },
  Alert: { alert: mockAlert },
  Linking: { openSettings: mockOpenSettings },
  NativeModules: {},
  PermissionsAndroid: {
    PERMISSIONS: { POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS' },
    RESULTS: { GRANTED: 'granted', DENIED: 'denied', NEVER_ASK_AGAIN: 'never_ask_again' },
    check: mockCheck,
    request: mockRequest,
  },
}));
jest.mock('@react-native-firebase/messaging', () => ({
  default: () => ({ requestPermission: mockRequestFirebasePermission }),
}));
jest.mock('../src/store', () => ({ store: { dispatch: jest.fn() } }));
jest.mock('../src/store/notificationSlice', () => ({ fetchNotifications: jest.fn(), fetchUnreadCount: jest.fn() }));
jest.mock('../src/store/signalSlice', () => ({ fetchSignals: jest.fn() }));
jest.mock('../src/store/authSlice', () => ({ loadProfile: jest.fn() }));
jest.mock('../src/api/client', () => ({ post: jest.fn() }));

const { requestNotificationPermission } = require('../src/services/pushNotification');

describe('Android notification permission', () => {
  beforeEach(() => jest.clearAllMocks());

  test('shows the Android 13 permission prompt and accepts the grant', async () => {
    mockCheck.mockResolvedValue(false);
    mockRequest.mockResolvedValue('granted');
    await expect(requestNotificationPermission()).resolves.toBe(true);
    expect(mockRequest).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS', expect.any(Object));
    expect(mockRequestFirebasePermission).not.toHaveBeenCalled();
  });

  test('offers app settings whenever permission remains blocked', async () => {
    mockCheck.mockResolvedValue(false);
    mockRequest.mockResolvedValue('never_ask_again');
    await expect(requestNotificationPermission()).resolves.toBe(false);
    expect(mockAlert).toHaveBeenCalledWith('Enable notifications', expect.stringContaining('currently blocked'), expect.any(Array));
  });
});

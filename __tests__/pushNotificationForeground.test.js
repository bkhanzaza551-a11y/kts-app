const mockDisplay = jest.fn();
const mockDispatch = jest.fn();
const mockNavigate = jest.fn();
const mockUnsubscribeForeground = jest.fn();
const mockUnsubscribeOpened = jest.fn();
const mockUnsubscribeTokenRefresh = jest.fn();
let mockForegroundHandler;

const mockMessagingInstance = {
  onMessage: jest.fn(handler => {
    mockForegroundHandler = handler;
    return mockUnsubscribeForeground;
  }),
  onNotificationOpenedApp: jest.fn(() => mockUnsubscribeOpened),
  getInitialNotification: jest.fn(() => Promise.resolve(null)),
  onTokenRefresh: jest.fn(() => mockUnsubscribeTokenRefresh),
};

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 33 },
  Alert: { alert: jest.fn() },
  Linking: { openSettings: jest.fn() },
  NativeModules: { KtsNotification: { display: mockDisplay } },
  PermissionsAndroid: {
    PERMISSIONS: { POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS' },
    RESULTS: { GRANTED: 'granted' },
    check: jest.fn(),
    request: jest.fn(),
  },
}));
jest.mock('@react-native-firebase/messaging', () => ({
  default: () => mockMessagingInstance,
}));
jest.mock('../src/store', () => ({ store: { dispatch: mockDispatch } }));
jest.mock('../src/store/notificationSlice', () => ({
  fetchNotifications: jest.fn(() => ({ type: 'notifications/fetch' })),
  fetchUnreadCount: jest.fn(() => ({ type: 'notifications/unread' })),
}));
jest.mock('../src/store/signalSlice', () => ({
  fetchSignals: jest.fn(() => ({ type: 'signals/fetch' })),
}));
jest.mock('../src/store/authSlice', () => ({ loadProfile: jest.fn() }));
jest.mock('../src/api/client', () => ({ post: jest.fn() }));

const { setupNotificationListeners } = require('../src/services/pushNotification');

describe('foreground push delivery', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockForegroundHandler = undefined;
  });

  test('posts a real Android top-bar notification and refreshes in-app state', async () => {
    const cleanup = setupNotificationListeners({ navigate: mockNavigate });

    expect(mockMessagingInstance.onMessage).toHaveBeenCalledTimes(1);
    await mockForegroundHandler({
      notification: { title: 'Admin alert', body: 'Sent from Super Admin panel' },
      data: { type: 'system_announcement', notification_id: '55' },
    });

    expect(mockDisplay).toHaveBeenCalledWith('Admin alert', 'Sent from Super Admin panel');
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'notifications/fetch' });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'notifications/unread' });

    cleanup();
    expect(mockUnsubscribeForeground).toHaveBeenCalledTimes(1);
    expect(mockUnsubscribeOpened).toHaveBeenCalledTimes(1);
    expect(mockUnsubscribeTokenRefresh).toHaveBeenCalledTimes(1);
  });
});

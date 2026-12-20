import { Platform, Alert, Linking, NativeModules, PermissionsAndroid } from 'react-native';
import { store } from '../store';
import { fetchNotifications, fetchUnreadCount } from '../store/notificationSlice';
import { fetchSignals } from '../store/signalSlice';
import { loadProfile } from '../store/authSlice';
import client from '../api/client';

let messaging = null;

const navigateFromNotification = (navigation, data = {}) => {
  if (data.type === 'partner_approved') {
    store.dispatch(loadProfile());
  } else if (data.type === 'bot_access_approved' || data.screen === 'BotDetail') {
    const botId = Number(data.bot_id || 0);
    navigation?.navigate('Bots', botId ? { screen: 'BotDetail', params: { botId } } : { screen: 'BotList' });
  } else if (data.type === 'account_request_rejected' || data.screen === 'Demo') {
    navigation?.navigate('Bots', { screen: 'Demo' });
  } else if (data.signal_id) {
    navigation?.navigate('Markets', { screen: 'SignalDetail', params: { signalId: data.signal_id } });
  } else {
    navigation?.navigate('Markets');
  }
};

try {
  const fm = require('@react-native-firebase/messaging');
  messaging = fm.default || fm;
} catch (e) {
  console.log('[Push] Firebase Messaging not available:', e.message);
}

export async function requestNotificationPermission() {
  // Android 13+ needs runtime permission first
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    try {
      const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
      const alreadyGranted = await PermissionsAndroid.check(permission);
      if (!alreadyGranted) {
        const granted = await PermissionsAndroid.request(permission, {
          title: 'KTS Markets Notifications',
          message: 'KTS Markets needs notification permission to send you trading signals, alerts, and updates.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        });
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('[Push] Android POST_NOTIFICATIONS denied');
          Alert.alert(
            'Enable notifications',
            'Notifications are currently blocked. Open KTS Markets app settings and allow notifications to receive signals and account updates.',
            [
              { text: 'Not now', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ],
          );
          return false;
        }
      }
    } catch (e) {
      console.log('[Push] Android permission error:', e);
    }
  }

  if (!messaging) {
    console.log('[Push] Firebase messaging not initialized');
    return false;
  }

  // Android permission is controlled by POST_NOTIFICATIONS. Firebase's
  // requestPermission is an Apple authorization API and must not decide the
  // Android result.
  if (Platform.OS === 'android') {
    return true;
  }

  try {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === 1 || // AUTHORIZED
      authStatus === 2;   // PROVISIONAL

    console.log('[Push] Permission status:', authStatus, 'enabled:', enabled);
    return enabled;
  } catch (e) {
    console.log('[Push] Firebase permission error:', e);
    return false;
  }
}

export async function getFCMToken() {
  if (!messaging) {
    console.log('[Push] No messaging instance');
    return null;
  }

  try {
    if (Platform.OS === 'ios' && messaging().registerDeviceForRemoteMessages) {
      await messaging().registerDeviceForRemoteMessages();
    }
    const token = await messaging().getToken();
    console.log('[Push] FCM Token:', token ? token.substring(0, 20) + '...' : 'null');
    return token;
  } catch (e) {
    console.log('[Push] FCM token error:', e);
    return null;
  }
}

export async function registerDeviceWithBackend() {
  try {
    const fcmToken = await getFCMToken();
    if (!fcmToken) {
      console.log('[Push] No FCM token, skipping registration');
      return;
    }

    await client.post('/device/register', {
      fcm_token: fcmToken,
      platform: Platform.OS,
      device_name: Platform.OS === 'android' ? 'Android Device' : 'iOS Device',
      os_version: Platform.Version.toString(),
    });

    console.log('[Push] Device registered successfully');
  } catch (e) {
    console.log('[Push] Device registration error:', e.message || e);
  }
}

export function setupNotificationListeners(navigation) {
  if (!messaging) {
    console.log('[Push] No messaging, skipping listeners');
    return () => {};
  }

  console.log('[Push] Setting up notification listeners');

  // Foreground messages
  const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
    console.log('[Push] Foreground notification:', JSON.stringify(remoteMessage).substring(0, 200));

    const title = remoteMessage.notification?.title || remoteMessage.data?.title;
    const body = remoteMessage.notification?.body || remoteMessage.data?.body;
    const data = remoteMessage.data || {};

    // Refresh notifications & unread count
    store.dispatch(fetchNotifications());
    store.dispatch(fetchUnreadCount());

    // If signal-related, refresh signals list
    if (data.type === 'signal_new' || data.type === 'signal_closed') {
      store.dispatch(fetchSignals());
    }

    const openNotificationDestination = () => navigateFromNotification(navigation, data);

    // Firebase does not show Android notification messages while the app is in
    // the foreground, so post a real system-tray notification ourselves.
    if (title && body) {
      if (Platform.OS === 'android' && NativeModules.KtsNotification?.display) {
        try {
          await NativeModules.KtsNotification.display(title, body);
        } catch (notificationError) {
          console.log('[Push] Foreground system notification error:', notificationError);
          Alert.alert(title, body, [{ text: 'Open', onPress: openNotificationDestination }]);
        }
      } else {
        Alert.alert(title, body, [{ text: 'Open', onPress: openNotificationDestination }]);
      }
    }
  });

  // Background/quit tap handler
  const unsubscribeOpened = messaging().onNotificationOpenedApp(remoteMessage => {
    console.log('[Push] Notification opened:', remoteMessage);
    const data = remoteMessage.data || {};

    navigateFromNotification(navigation, data);
  });

  // Quit state tap handler
  let isActive = true;
  messaging().getInitialNotification().then(remoteMessage => {
    if (remoteMessage && isActive) {
      console.log('[Push] Quit state notification:', remoteMessage);
      const data = remoteMessage.data || {};
      setTimeout(() => {
        navigateFromNotification(navigation, data);
      }, 2000);
    }
  });

  // Token refresh
  const unsubscribeTokenRefresh = messaging().onTokenRefresh(async newToken => {
    console.log('[Push] Token refreshed');
    try {
      await client.post('/device/register', {
        fcm_token: newToken,
        platform: Platform.OS,
        device_name: Platform.OS === 'android' ? 'Android Device' : 'iOS Device',
        os_version: Platform.Version.toString(),
      });
    } catch (e) {
      console.log('[Push] Token refresh error:', e);
    }
  });

  return () => {
    isActive = false;
    unsubscribeForeground();
    unsubscribeOpened();
    unsubscribeTokenRefresh();
  };
}

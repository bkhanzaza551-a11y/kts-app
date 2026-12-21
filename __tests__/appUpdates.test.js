import { NativeModules, Platform, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkForAppUpdate, dismissAppUpdate, openAppUpdate, UPDATE_REMINDER_DELAY } from '../src/services/appUpdates';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' }, NativeModules: { AppUpdates: { checkForUpdate: jest.fn() } }, Linking: { openURL: jest.fn() },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
beforeEach(() => {
  jest.resetAllMocks(); Platform.OS = 'android';
  NativeModules.AppUpdates.checkForUpdate.mockResolvedValue({ available: true, versionCode: 30, installedVersionCode: 25 });
  AsyncStorage.getItem.mockResolvedValue(null); AsyncStorage.setItem.mockResolvedValue(); Linking.openURL.mockResolvedValue();
});

it('returns only an available higher Play version', async () => {
  expect(await checkForAppUpdate()).toEqual({ versionCode: 30 });
  NativeModules.AppUpdates.checkForUpdate.mockResolvedValue({ available: false, versionCode: 30, installedVersionCode: 25 });
  expect(await checkForAppUpdate()).toBeNull();
  NativeModules.AppUpdates.checkForUpdate.mockResolvedValue({ available: true, versionCode: 25, installedVersionCode: 25 });
  expect(await checkForAppUpdate()).toBeNull();
});
it('suppresses a dismissed version for 24 hours but shows a newer version immediately', async () => {
  AsyncStorage.getItem.mockResolvedValue(JSON.stringify({ versionCode: 30, at: Date.now() }));
  expect(await checkForAppUpdate()).toBeNull();
  NativeModules.AppUpdates.checkForUpdate.mockResolvedValue({ available: true, versionCode: 31, installedVersionCode: 25 });
  expect(await checkForAppUpdate()).toEqual({ versionCode: 31 });
});
it('offers the same update after the reminder cooldown', async () => {
  AsyncStorage.getItem.mockResolvedValue(JSON.stringify({ versionCode: 30, at: Date.now() - UPDATE_REMINDER_DELAY - 1 }));
  expect(await checkForAppUpdate()).toEqual({ versionCode: 30 });
});
it('silently tolerates offline Play Store checks and damaged preferences', async () => {
  NativeModules.AppUpdates.checkForUpdate.mockRejectedValueOnce(new Error('Play not available'));
  expect(await checkForAppUpdate()).toBeNull();
  AsyncStorage.getItem.mockResolvedValue('broken-json');
  expect(await checkForAppUpdate()).toEqual({ versionCode: 30 });
});
it('does not attempt an Android Play request on iOS', async () => {
  Platform.OS = 'ios'; expect(await checkForAppUpdate()).toBeNull();
  expect(NativeModules.AppUpdates.checkForUpdate).not.toHaveBeenCalled();
});
it('opens the Play Store and falls back to its HTTPS page', async () => {
  expect(await openAppUpdate()).toBe(true);
  expect(Linking.openURL).toHaveBeenCalledWith('market://details?id=com.ktsmarkets');
  Linking.openURL.mockRejectedValueOnce(new Error('No store app'));
  expect(await openAppUpdate()).toBe(true);
  expect(Linking.openURL).toHaveBeenLastCalledWith('https://play.google.com/store/apps/details?id=com.ktsmarkets');
});
it('reports store-opening failure and tolerates dismissal storage failure', async () => {
  Linking.openURL.mockRejectedValue(new Error('No handler'));
  expect(await openAppUpdate()).toBe(false);
  AsyncStorage.setItem.mockRejectedValue(new Error('Disk full'));
  await expect(dismissAppUpdate(30)).resolves.toBeUndefined();
});

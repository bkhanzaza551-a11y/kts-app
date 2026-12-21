import { Linking, NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DISMISSED_KEY = '@kts_app_update_dismissed';
export const UPDATE_REMINDER_DELAY = 24 * 60 * 60 * 1000;

export const checkForAppUpdate = async () => {
  if (Platform.OS !== 'android' || !NativeModules.AppUpdates) { return null; }
  try {
    const result = await NativeModules.AppUpdates.checkForUpdate();
    if (!result?.available || !Number.isInteger(result.versionCode) || !Number.isInteger(result.installedVersionCode) ||
        result.versionCode <= result.installedVersionCode) { return null; }
    let dismissed = null;
    try { dismissed = JSON.parse(await AsyncStorage.getItem(DISMISSED_KEY)); } catch (_) { /* Check still works if storage is unavailable. */ }
    if (dismissed?.versionCode === result.versionCode && Number.isFinite(dismissed.at) &&
        Date.now() >= dismissed.at && Date.now() - dismissed.at < UPDATE_REMINDER_DELAY) { return null; }
    return { versionCode: result.versionCode };
  } catch (_) {
    // Network / Play Store availability must never prevent app use.
    return null;
  }
};

export const dismissAppUpdate = async versionCode => {
  try { await AsyncStorage.setItem(DISMISSED_KEY, JSON.stringify({ versionCode, at: Date.now() })); }
  catch (_) { /* A failed preference write must not trap users in the popup. */ }
};

export const openAppUpdate = async () => {
  try { await Linking.openURL('market://details?id=com.ktsmarkets'); return true; }
  catch (storeError) {
    try { await Linking.openURL('https://play.google.com/store/apps/details?id=com.ktsmarkets'); return true; }
    catch (browserError) { return false; }
  }
};

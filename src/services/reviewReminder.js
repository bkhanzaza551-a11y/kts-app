import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDER_SCHEDULED_KEY = '@kts_review_reminder_scheduled';
const REVIEW_STATE_KEY = '@kts_review_prompt_state';
const REMINDER_DELAY_MS = 24 * 60 * 60 * 1000;

export const scheduleReviewReminderNotification = async () => {
  if (Platform.OS !== 'android' || !NativeModules.ReviewReminder) {
    return false;
  }

  try {
    const [scheduled, reviewStateValue] = await Promise.all([
      AsyncStorage.getItem(REMINDER_SCHEDULED_KEY),
      AsyncStorage.getItem(REVIEW_STATE_KEY),
    ]);
    const reviewState = reviewStateValue ? JSON.parse(reviewStateValue) : {};

    if (scheduled === 'true' || reviewState.storeOpenedAt) {
      return false;
    }

    await NativeModules.ReviewReminder.schedule(REMINDER_DELAY_MS);
    await AsyncStorage.setItem(REMINDER_SCHEDULED_KEY, 'true');
    return true;
  } catch (error) {
    console.log('[Review] Unable to schedule rating reminder:', error.message || error);
    return false;
  }
};
export const cancelReviewReminderNotification = async () => {
  if (Platform.OS !== 'android' || !NativeModules.ReviewReminder) {
    return;
  }

  try {
    await NativeModules.ReviewReminder.cancel();
  } catch (error) {
    console.log('[Review] Unable to cancel rating reminder:', error.message || error);
  }
};

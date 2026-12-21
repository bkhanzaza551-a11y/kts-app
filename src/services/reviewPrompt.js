import { DeviceEventEmitter } from 'react-native';

export const REVIEW_PROMPT_EVENT = 'kts:review-prompt-requested';

export const requestReviewPrompt = (reason = 'app_usage') => {
  DeviceEventEmitter.emit(REVIEW_PROMPT_EVENT, { reason });
};

import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer, { logout, sessionExpired, accountDeleted } from './authSlice';
import { setLogoutCallback } from '../api/client';
import signalReducer from './signalSlice';
import chatReducer from './chatSlice';
import botReducer from './botSlice';
import paymentReducer from './paymentSlice';
import educationReducer from './educationSlice';
import notificationReducer from './notificationSlice';
import notificationSettingsReducer from './notificationSettingsSlice';
import aiChatReducer from './aiChatSlice';
import supportChatReducer from './supportChatSlice';
import appSettingsReducer from './appSettingsSlice';

const appReducer = combineReducers({
  auth: authReducer,
  signals: signalReducer,
  chat: chatReducer,
  bots: botReducer,
  payments: paymentReducer,
  education: educationReducer,
  notifications: notificationReducer,
  notificationSettings: notificationSettingsReducer,
  aiChat: aiChatReducer,
  supportChat: supportChatReducer,
  appSettings: appSettingsReducer,
});

export const rootReducer = (state, action) => {
  if (
    action.type === logout.fulfilled.type ||
    action.type === sessionExpired.type ||
    action.type === accountDeleted.type
  ) {
    const resetState = appReducer(undefined, action);
    return {
      ...resetState,
      auth: {
        ...resetState.auth,
        isOnboarded: state?.auth?.isOnboarded ?? false,
      },
      appSettings: state?.appSettings ?? resetState.appSettings,
    };
  }

  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      immutableCheck: { warnAfter: 500 },
      serializableCheck: { warnAfter: 500 },
    }),
});

setLogoutCallback(() => {
  store.dispatch(sessionExpired());
});

export default store;

import axios from 'axios';
import { storage } from '../utils/storage';

const API_BASE = 'https://kts-backend.vercel.app/api/v1';

let logoutCallback = null;
let isHandlingUnauthorized = false;
let lastRejectedToken = null;

export const setLogoutCallback = (cb) => {
  logoutCallback = cb;
};

const client = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

client.interceptors.request.use(async (config) => {
  const token = await storage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    config.__ktsAuthToken = token;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const currentRoute = error.config?.url || '';
      const requestToken = error.config?.__ktsAuthToken;
      const isAuthRequest = [
        '/login',
        '/register',
        '/google-auth',
        '/logout',
        '/verify-otp',
        '/verify-email-otp',
        '/resend-email-otp',
        '/verify-security-code',
        '/forgot-password',
        '/reset-password',
      ]
        .some(route => currentRoute.includes(route));

      if (requestToken && requestToken !== lastRejectedToken && !isAuthRequest && !isHandlingUnauthorized) {
        isHandlingUnauthorized = true;
        lastRejectedToken = requestToken;
        try {
          await storage.clearAuth();
          if (logoutCallback) {
            logoutCallback();
          }
        } finally {
          isHandlingUnauthorized = false;
        }
      }
    }

    let message = 'Network connection issue. Please check your internet and try again.';
    if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.response?.data?.data?.response) {
      message = error.response.data.data.response;
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      message = 'Request timed out. Please try again.';
    } else if (error.message && !error.message.includes('Network Error')) {
      message = error.message;
    }

    return Promise.reject(new Error(message));
  }
);

export default client;

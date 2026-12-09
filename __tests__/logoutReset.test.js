jest.mock('../src/utils/storage', () => ({
  storage: {
    setToken: jest.fn(),
    setUser: jest.fn(),
    clearAuth: jest.fn(() => Promise.resolve()),
  },
}));

import { rootReducer } from '../src/store';
import {
  login,
  logout,
  sessionExpired,
  verifySecurityCode,
  cancelLoginOtp,
  cancelSecurityChallenge,
  accountDeleted,
} from '../src/store/authSlice';

describe('logout state isolation', () => {
  test('clears user-scoped Redux data and preserves local preferences', () => {
    const initial = rootReducer(undefined, { type: '@@INIT' });
    const populated = {
      ...initial,
      auth: { ...initial.auth, isLoggedIn: true, isOnboarded: true, token: 'secret-token', securityChallengeToken: 'private-challenge' },
      chat: { ...initial.chat, messages: { general: [{ id: 1, content: 'private' }] } },
      aiChat: { ...initial.aiChat, messages: [{ id: 2, content: 'private-ai' }] },
      notifications: { ...initial.notifications, items: [{ id: 3, title: 'private' }] },
      appSettings: { ...initial.appSettings, hapticEnabled: false },
    };

    const next = rootReducer(populated, logout.fulfilled(true, 'request-id'));

    expect(next.auth.isLoggedIn).toBe(false);
    expect(next.auth.token).toBeNull();
    expect(next.auth.securityChallengeToken).toBeNull();
    expect(next.auth.isOnboarded).toBe(true);
    expect(next.chat).toEqual(initial.chat);
    expect(next.aiChat).toEqual(initial.aiChat);
    expect(next.notifications).toEqual(initial.notifications);
    expect(next.appSettings.hapticEnabled).toBe(false);
  });

  test('keeps a security challenge unauthenticated until final verification', () => {
    const initial = rootReducer(undefined, { type: '@@INIT' });
    const challenged = rootReducer(initial, login.fulfilled({
      data: {
        user: { id: 7 },
        requires_security_code: true,
        challenge_token: 'server-bound-challenge',
      },
    }, 'request-id'));

    expect(challenged.auth.isLoggedIn).toBe(false);
    expect(challenged.auth.token).toBeNull();
    expect(challenged.auth.isSecurityCodePending).toBe(true);
    expect(challenged.auth.securityChallengeToken).toBe('server-bound-challenge');

    const authenticated = rootReducer(challenged, verifySecurityCode.fulfilled({
      data: { user: { id: 7 }, token: 'final-access-token' },
    }, 'request-id'));

    expect(authenticated.auth.isLoggedIn).toBe(true);
    expect(authenticated.auth.token).toBe('final-access-token');
    expect(authenticated.auth.securityChallengeToken).toBeNull();
  });

  test('expired server session performs one local reset without a logout API loop', () => {
    const initial = rootReducer(undefined, { type: '@@INIT' });
    const populated = {
      ...initial,
      auth: { ...initial.auth, isLoggedIn: true, token: 'revoked-token', user: { id: 9 }, isOnboarded: true },
      supportChat: { ...initial.supportChat, ticketId: 44, messages: [{ id: 1, message: 'private' }] },
      bots: { ...initial.bots, bot: { id: 2 } },
    };

    const next = rootReducer(populated, sessionExpired());

    expect(next.auth.isLoggedIn).toBe(false);
    expect(next.auth.token).toBeNull();
    expect(next.auth.user).toBeNull();
    expect(next.auth.error).toBe('Your session expired. Please sign in again.');
    expect(next.auth.isOnboarded).toBe(true);
    expect(next.supportChat).toEqual(initial.supportChat);
    expect(next.bots).toEqual(initial.bots);
  });

  test('leaving verification screens clears pending challenges so login does not loop back', () => {
    const initial = rootReducer(undefined, { type: '@@INIT' });
    const otpPending = rootReducer(initial, login.fulfilled({
      data: { user: { id: 11, email: 'otp@example.com' }, requires_otp: true },
    }, 'request-id'));

    expect(otpPending.auth.isOtpPending).toBe(true);
    expect(otpPending.auth.pendingEmail).toBe('otp@example.com');

    const otpCancelled = rootReducer(otpPending, cancelLoginOtp());
    expect(otpCancelled.auth.isOtpPending).toBe(false);
    expect(otpCancelled.auth.pendingEmail).toBeNull();

    const challenged = rootReducer(initial, login.fulfilled({
      data: {
        user: { id: 12 },
        requires_security_code: true,
        challenge_token: 'challenge-to-cancel',
      },
    }, 'request-id'));
    const challengeCancelled = rootReducer(challenged, cancelSecurityChallenge());
    expect(challengeCancelled.auth.isSecurityCodePending).toBe(false);
    expect(challengeCancelled.auth.securityChallengeToken).toBeNull();
  });

  test('account deletion clears all private Redux state without an expired-session message', () => {
    const initial = rootReducer(undefined, { type: '@@INIT' });
    const populated = {
      ...initial,
      auth: { ...initial.auth, isLoggedIn: true, token: 'deleted-token', user: { id: 15 }, isOnboarded: true },
      notifications: { ...initial.notifications, items: [{ id: 1, title: 'private' }] },
      supportChat: { ...initial.supportChat, ticketId: 8, messages: [{ id: 2, message: 'private' }] },
    };

    const next = rootReducer(populated, accountDeleted());
    expect(next.auth.isLoggedIn).toBe(false);
    expect(next.auth.user).toBeNull();
    expect(next.auth.error).toBeNull();
    expect(next.auth.isOnboarded).toBe(true);
    expect(next.notifications).toEqual(initial.notifications);
    expect(next.supportChat).toEqual(initial.supportChat);
  });
});

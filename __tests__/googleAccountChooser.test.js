import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { chooseGoogleAccount } from '../src/services/googleAccountChooser';

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    hasPlayServices: jest.fn(),
    signOut: jest.fn(),
    signIn: jest.fn(),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  GoogleSignin.hasPlayServices.mockResolvedValue(true);
  GoogleSignin.signOut.mockResolvedValue(null);
  GoogleSignin.signIn.mockResolvedValue({ data: { idToken: 'fresh-google-token' } });
});

it('signs out the remembered Google session before interactive sign in', async () => {
  await expect(chooseGoogleAccount()).resolves.toBe('fresh-google-token');

  expect(GoogleSignin.hasPlayServices).toHaveBeenCalledWith({ showPlayServicesUpdateDialog: true });
  expect(GoogleSignin.signOut).toHaveBeenCalledTimes(1);
  expect(GoogleSignin.signIn).toHaveBeenCalledTimes(1);
  expect(GoogleSignin.signOut.mock.invocationCallOrder[0])
    .toBeLessThan(GoogleSignin.signIn.mock.invocationCallOrder[0]);
});

it('does not silently continue when clearing the remembered session fails', async () => {
  GoogleSignin.signOut.mockRejectedValue(new Error('Unable to clear Google session'));

  await expect(chooseGoogleAccount()).rejects.toThrow('Unable to clear Google session');
  expect(GoogleSignin.signIn).not.toHaveBeenCalled();
});

it('rejects a Google response without an identity token', async () => {
  GoogleSignin.signIn.mockResolvedValue({ data: {} });

  await expect(chooseGoogleAccount()).rejects.toThrow('valid identity token');
});

import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const chooseGoogleAccount = async () => {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

  // Remove the locally remembered Google session before starting the
  // interactive flow. This makes Android show its account chooser on every
  // explicit button tap instead of silently reusing the previous account.
  await GoogleSignin.signOut();

  const response = await GoogleSignin.signIn();
  const idToken = response?.data?.idToken || response?.idToken;

  if (!idToken) {
    throw new Error('Google did not return a valid identity token.');
  }

  return idToken;
};

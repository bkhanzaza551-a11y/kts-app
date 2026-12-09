import React, { useEffect, useState, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { OnboardingNavigator } from './OnboardingNavigator';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { storage } from '../utils/storage';
import { loadProfile, setToken, setUser } from '../store/authSlice';
import { requestNotificationPermission, registerDeviceWithBackend, setupNotificationListeners } from '../services/pushNotification';

export const AppNavigator = () => {
  const [isReady, setIsReady] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { isLoggedIn } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const navRef = useRef(null);

  useEffect(() => {
    let timer;
    const init = async () => {
      try {
        const onboarded = await storage.isOnboarded();
        setShowOnboarding(!onboarded);

        const token = await storage.getToken();
        const user = await storage.getUser();
        if (token && user) {
          dispatch(setToken(token));
          dispatch(setUser(user));
          // Render the cached profile immediately, then reconcile with the
          // server so relaunches reflect app/admin edits without requiring the
          // user to manually open the Profile screen.
          dispatch(loadProfile());
        }
      } catch (e) {
        setShowOnboarding(false);
      }
      timer = setTimeout(() => setIsReady(true), 2000);
    };
    init();
    return () => { if (timer) clearTimeout(timer); };
  }, [dispatch]);

  // Setup push notifications when logged in
  useEffect(() => {
    if (isLoggedIn) {
      // Delay to ensure Firebase is fully initialized
      const timer = setTimeout(() => {
        requestNotificationPermission().then(granted => {
          console.log('[App] Notification permission granted:', granted);
          if (granted) {
            registerDeviceWithBackend();
          }
        });
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isLoggedIn]);

  // Setup one listener set after navigation is mounted, including restored sessions.
  useEffect(() => {
    const nav = navRef.current;
    if (isReady && nav && isLoggedIn) {
      return setupNotificationListeners(nav);
    }
    return undefined;
  }, [isLoggedIn, isReady]);

  if (!isReady) return <SplashScreen />;

  return (
    <NavigationContainer ref={navRef}>
      {showOnboarding ? (
        <OnboardingNavigator onFinish={() => { setShowOnboarding(false); storage.setOnboarded(); }} />
      ) : isLoggedIn ? (
        <MainTabNavigator />
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
};

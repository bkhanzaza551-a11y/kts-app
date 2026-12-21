import { AppUpdatePrompt } from '../components/common/AppUpdatePrompt';
import { ThemeScope } from '../context/ThemeContext';
import { StatusBar } from '../theme/native';
import { TourProvider } from '../components/common/InteractiveTourGuide';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { AppState } from '../theme/native';
import { NavigationContainer } from '../theme/navigation';
import { useSelector, useDispatch } from 'react-redux';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { OnboardingNavigator } from './OnboardingNavigator';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { storage } from '../utils/storage';
import { loadProfile, setToken, setUser } from '../store/authSlice';
import { requestNotificationPermission, registerDeviceWithBackend, setupNotificationListeners } from '../services/pushNotification';
import { captureInstallReferral } from '../services/referralAttribution';
import { PartnerNavigator } from './PartnerNavigator';
import { ReviewPrompt } from '../components/common/ReviewPrompt';
import { scheduleReviewReminderNotification } from '../services/reviewReminder';
import { RiskAgreementPrompt } from '../components/common/RiskAgreementPrompt';

export const AppNavigator = () => {
  const [isReady, setIsReady] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { isLoggedIn, user } = useSelector(s => s.auth);
  const isPartner = Boolean(user?.roles?.some(role => role.slug === 'partner'));
  const dispatch = useDispatch();
  const navRef = useRef(null);
  const navigateTour = useCallback((tab, params) => navRef.current?.navigate(tab, params), []);

  useEffect(() => {
    let timer;
    const init = async () => {
      try {
        const onboarded = await storage.isOnboarded();
        setShowOnboarding(!onboarded);
        await captureInstallReferral();

        const token = await storage.getToken();
        const cachedUser = await storage.getUser();
        if (token && cachedUser) {
          dispatch(setToken(token));
          dispatch(setUser(cachedUser));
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
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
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
            scheduleReviewReminderNotification();
          }
        });
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isLoggedIn]);

  // Super Admin may approve Partner Mode while the user has the app open.
  // Refreshing on foreground switches navigation without requiring logout.
  useEffect(() => {
    if (!isLoggedIn) {
      return undefined;
    }
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        dispatch(loadProfile());
      }
    });
    return () => subscription.remove();
  }, [dispatch, isLoggedIn]);

  // Setup one listener set after navigation is mounted, including restored sessions.
  useEffect(() => {
    const nav = navRef.current;
    if (isReady && nav && isLoggedIn) {
      return setupNotificationListeners(nav);
    }
    return undefined;
  }, [isLoggedIn, isReady]);

  if (!isReady) {
    return <SplashScreen />;
  }

  return (
    <TourProvider navigate={navigateTour}>
      <NavigationContainer ref={navRef}>
        {showOnboarding ? (
          <ThemeScope mode="dark"><StatusBar barStyle="light-content" backgroundColor="#0B0E11" /><OnboardingNavigator onFinish={() => { setShowOnboarding(false); storage.setOnboarded(); }} /></ThemeScope>
        ) : isLoggedIn && isPartner ? (
          <PartnerNavigator />
        ) : isLoggedIn ? (
          <MainTabNavigator />
        ) : (
          <ThemeScope mode="dark"><StatusBar barStyle="light-content" backgroundColor="#0B0E11" /><AuthNavigator /></ThemeScope>
        )}
      </NavigationContainer>
      <AppUpdatePrompt enabled={!showOnboarding} />
      <ReviewPrompt enabled={isLoggedIn && !showOnboarding} />
      <RiskAgreementPrompt enabled={isLoggedIn && !showOnboarding} />
    </TourProvider>
  );
};

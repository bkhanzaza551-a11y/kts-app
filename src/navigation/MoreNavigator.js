import { PartnerInvestorAccountsScreen, PartnerInvestorAccountFormScreen } from '../screens/partner/PartnerInvestorAccountsScreen';
import React from 'react';
import { createNativeStackNavigator } from '../theme/navigation';
import { COLORS } from '../theme/darkTheme';
import { TYPOGRAPHY } from '../theme/typography';
import { MoreScreen } from '../screens/more/MoreScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { TradingRewardScreen } from '../screens/profile/TradingRewardScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { ProfileOnboardingScreen } from '../screens/profile/ProfileOnboardingScreen';
import { NotificationScreen } from '../screens/notifications/NotificationScreen';
import { NotificationSettingsScreen } from '../screens/notifications/NotificationSettingsScreen';
import { NewsDetailScreen } from '../screens/notifications/NewsDetailScreen';
import { SupportScreen } from '../screens/more/SupportScreen';
import SupportChatScreen from '../screens/support/SupportChatScreen';
import { EducationScreen } from '../screens/education/EducationScreen';
import { CourseDetailScreen } from '../screens/education/CourseDetailScreen';
import { DemoAccountScreen } from '../screens/demo/DemoAccountScreen';
import { PaymentHistoryScreen } from '../screens/payments/PaymentHistoryScreen';
import { LegalScreen } from '../screens/more/LegalScreen';
import { ChangePasswordScreen } from '../screens/profile/ChangePasswordScreen';
import { ChangeSecurityCodeScreen } from '../screens/profile/ChangeSecurityCodeScreen';
import { PartnerApplicationScreen } from '../screens/partner/PartnerApplicationScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: COLORS.black },
  headerTintColor: COLORS.white,
  headerTitleStyle: { ...TYPOGRAPHY.h4, fontSize: 16, fontWeight: '600', color: COLORS.white },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: COLORS.black },
};

export const MoreNavigator = () => (
  <Stack.Navigator initialRouteName="MoreHome" screenOptions={screenOptions}>
    <Stack.Screen name="MoreHome" component={MoreScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
    <Stack.Screen name="TradingReward" component={TradingRewardScreen} options={{ title: 'Trading Rewards' }} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
    <Stack.Screen name="ProfileOnboarding" component={ProfileOnboardingScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Notifications" component={NotificationScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Education" component={EducationScreen} options={{ title: 'Education' }} />
    <Stack.Screen name="CourseDetail" component={CourseDetailScreen} options={{ title: 'Course Detail' }} />
    <Stack.Screen name="Demo" component={DemoAccountScreen} options={{ title: 'Demo Account' }} />
    <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} options={{ title: 'Payment History' }} />
    <Stack.Screen name="Legal" component={LegalScreen} options={{ title: 'Legal' }} />
    <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Change Password' }} />
    <Stack.Screen name="ChangeSecurityCode" component={ChangeSecurityCodeScreen} options={{ title: 'Change Security Code' }} />
    <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="NewsDetail" component={NewsDetailScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Support" component={SupportScreen} options={{ headerShown: false }} />
    <Stack.Screen name="SupportChat" component={SupportChatScreen} options={{ headerShown: false }} />
    <Stack.Screen name="PartnerApplication" component={PartnerApplicationScreen} options={{ headerShown: false }} />
    <Stack.Screen name="PartnerInvestorAccounts" component={PartnerInvestorAccountsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="PartnerInvestorAccountForm" component={PartnerInvestorAccountFormScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);

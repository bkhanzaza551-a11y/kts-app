import { PartnerInvestorAccountsScreen, PartnerInvestorAccountFormScreen } from '../screens/partner/PartnerInvestorAccountsScreen';
import React from 'react';
import { createNativeStackNavigator } from '../theme/navigation';
import { PartnerDashboardScreen } from '../screens/partner/PartnerDashboardScreen';

const Stack = createNativeStackNavigator();

export const PartnerNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="PartnerDashboard" component={PartnerDashboardScreen} />
    <Stack.Screen name="PartnerInvestorAccounts" component={PartnerInvestorAccountsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="PartnerInvestorAccountForm" component={PartnerInvestorAccountFormScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);

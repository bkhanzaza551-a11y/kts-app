import React from 'react';
import { createNativeStackNavigator } from '../theme/navigation';
import { BotCatalogScreen as BotListScreen } from '../screens/bots/BotCatalogScreen';
import { BotCatalogDetailScreen as BotDetailScreen } from '../screens/bots/BotCatalogDetailScreen';
import { BotTradesScreen } from '../screens/bots/BotTradesScreen';
import { DemoAccountScreen } from '../screens/demo/DemoAccountScreen';
import { COLORS } from '../theme/darkTheme';
import { TYPOGRAPHY } from '../theme/typography';

const Stack = createNativeStackNavigator();

export const BotNavigator = () => (
  <Stack.Navigator screenOptions={{
    headerStyle: { backgroundColor: COLORS.black },
    headerTintColor: COLORS.white,
    headerTitleStyle: { ...TYPOGRAPHY.h4, fontSize: 16, fontWeight: '600' },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: COLORS.black },
  }}>
    <Stack.Screen name="BotList" component={BotListScreen} options={{ headerShown: false }} />
    <Stack.Screen name="BotDetail" component={BotDetailScreen} options={{ title: 'Bot Detail' }} />
    <Stack.Screen name="BotTrades" component={BotTradesScreen} options={{ title: 'Trade History' }} />
    <Stack.Screen name="Demo" component={DemoAccountScreen} options={{ title: 'Demo Account' }} />
  </Stack.Navigator>
);

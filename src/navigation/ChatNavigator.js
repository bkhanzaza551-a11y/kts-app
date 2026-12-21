import React from 'react';
import { createNativeStackNavigator } from '../theme/navigation';
import { ChatRoomListScreen } from '../screens/chat/ChatRoomListScreen';
import { ChatMessageScreen } from '../screens/chat/ChatMessageScreen';
import { CommunityProfileScreen } from '../screens/chat/CommunityProfileScreen';
import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator();

export const ChatNavigator = () => (
  <Stack.Navigator screenOptions={{
    headerShown: false,
    contentStyle: { backgroundColor: COLORS.black },
  }}>
    <Stack.Screen name="CommunityProfile" component={CommunityProfileScreen} />
    <Stack.Screen
      name="ChatRooms"
      component={ChatRoomListScreen}
    />
    <Stack.Screen
      name="ChatMessages"
      component={ChatMessageScreen}
    />
  </Stack.Navigator>
);

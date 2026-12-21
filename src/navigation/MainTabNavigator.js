import React from 'react';
import { createBottomTabNavigator } from '../theme/navigation';
import { StyleSheet, View } from '../theme/native';
import Icon from '../theme/Icon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeNavigator } from './HomeNavigator';
import { SignalNavigator } from './SignalNavigator';
import { ChatNavigator } from './ChatNavigator';
import { BotNavigator } from './BotNavigator';
import { MoreNavigator } from './MoreNavigator';
import { AiChatNavigator } from './AiChatNavigator';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused }) => (
  <View style={styles.iconContainer}>
    <Icon
      name={name}
      size={focused ? 29 : 27}
      color={focused ? '#090909' : '#A5A5A8'}
    />
  </View>
);

const HomeTabIcon = ({ focused }) => (
  <TabIcon name={focused ? 'home' : 'home-outline'} focused={focused} />
);

const MarketsTabIcon = ({ focused }) => (
  <TabIcon name={focused ? 'chart-box' : 'chart-box-outline'} focused={focused} />
);

const ChatTabIcon = ({ focused }) => (
  <TabIcon name={focused ? 'chat-processing' : 'chat-processing-outline'} focused={focused} />
);

const AiTabIcon = ({ focused }) => (
  <TabIcon name={focused ? 'robot-excited' : 'robot-outline'} focused={focused} />
);

const BotsTabIcon = ({ focused }) => (
  <TabIcon name={focused ? 'lightning-bolt' : 'lightning-bolt-outline'} focused={focused} />
);

const MoreTabIcon = ({ focused }) => (
  <TabIcon name={focused ? 'account-circle' : 'account-circle-outline'} focused={focused} />
);

export const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: false,
        tabBarStyle: [
          styles.tabBar,
          { bottom: Math.max(insets.bottom, 10) + 8 },
        ],
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeNavigator}
        options={{ tabBarIcon: HomeTabIcon }}
      />
      <Tab.Screen
        name="Markets"
        component={SignalNavigator}
        options={{ tabBarIcon: MarketsTabIcon }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatNavigator}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('Chat', { screen: 'ChatRooms' });
          },
        })}
        options={{ tabBarIcon: ChatTabIcon }}
      />
      <Tab.Screen
        name="AI"
        component={AiChatNavigator}
        options={{ tabBarIcon: AiTabIcon }}
      />
      <Tab.Screen
        name="Bots"
        component={BotNavigator}
        options={{ tabBarIcon: BotsTabIcon }}
      />
      <Tab.Screen
        name="More"
        component={MoreNavigator}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('More', { screen: 'MoreHome' });
          },
        })}
        options={{
          unmountOnBlur: true,
          tabBarIcon: MoreTabIcon,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: 70,
    paddingHorizontal: 8,
    paddingTop: 0,
    paddingBottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,
    borderRadius: 35,
    elevation: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
  },
  tabBarItem: {
    height: 70,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
  },
});

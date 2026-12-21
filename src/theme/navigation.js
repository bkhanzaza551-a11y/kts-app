import React, { forwardRef } from 'react';
import {
  NavigationContainer as BaseContainer,
  DarkTheme,
  DefaultTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator as createStack } from '@react-navigation/native-stack';
import { createBottomTabNavigator as createTabs } from '@react-navigation/bottom-tabs';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { LIGHT_THEME, mapThemeStyle } from './themeColors';
export const NavigationContainer = forwardRef((props, ref) => {
  const { mode } = useAppTheme();
  const theme =
    mode === 'light'
      ? {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            primary: LIGHT_THEME.primaryText,
            background: LIGHT_THEME.background,
            card: LIGHT_THEME.card,
            text: LIGHT_THEME.text,
            border: LIGHT_THEME.border,
          },
        }
      : DarkTheme;
  return <BaseContainer {...props} theme={theme} ref={ref} />;
});
NavigationContainer.displayName = 'ThemedNavigationContainer';
const adapt = (create) => () => {
  const navigator = create();
  const Base = navigator.Navigator;
  const Navigator = ({ children, screenOptions, ...props }) => {
    const { mode } = useAppTheme();
    return (
      <Base
        {...props}
        screenOptions={mapThemeStyle(screenOptions, mode, StyleSheet.flatten)}
      >
        {React.Children.map(children, (child) =>
          React.isValidElement(child)
            ? React.cloneElement(child, {
                options: mapThemeStyle(
                  child.props.options,
                  mode,
                  StyleSheet.flatten,
                ),
              })
            : child,
        )}
      </Base>
    );
  };
  return { ...navigator, Navigator };
};
export const createNativeStackNavigator = adapt(createStack);
export const createBottomTabNavigator = adapt(createTabs);

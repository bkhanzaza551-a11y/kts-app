import React, { forwardRef, useMemo } from 'react';
import * as Native from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { lightColor, mapThemeStyle } from './themeColors';
export * from 'react-native';
export const withAppTheme = (Component) => {
  const Wrapped = forwardRef((props, ref) => {
    const { mode } = useAppTheme();
    const mapped = useMemo(() => {
      if (mode !== 'light') return props;
      const next = { ...props };
      Object.entries(props).forEach(([key, value]) => {
        if (
          key === 'style' ||
          /Style$/.test(key) ||
          key === 'screenOptions' ||
          key === 'options'
        )
          next[key] = mapThemeStyle(value, mode, Native.StyleSheet.flatten);
        else if (/Color$/.test(key) || key === 'color' || key === 'tintColor')
          next[key] = lightColor(
            value,
            /background|underlay|thumb|selection/i.test(key)
              ? 'background'
              : 'text',
          );
        else if (key === 'colors' && Array.isArray(value))
          next[key] = value.map((c) => lightColor(c));
        else if (key === 'trackColor')
          next[key] = Object.fromEntries(
            Object.entries(value).map(([k, c]) => [
              k,
              lightColor(c, 'background'),
            ]),
          );
        else if (key === 'android_ripple')
          next[key] = mapThemeStyle(value, mode);
      });
      if (Component === Native.StatusBar) next.barStyle = 'dark-content';
      if (Component === Native.ScrollView || Component === Native.FlatList)
        next.indicatorStyle = 'black';
      return next;
    }, [mode, props]);
    return <Component {...mapped} ref={ref} />;
  });
  Wrapped.displayName =
    'Themed(' + (Component.displayName || Component.name || 'Native') + ')';
  return Wrapped;
};
export const View = withAppTheme(Native.View);
export const Text = withAppTheme(Native.Text);
export const TextInput = withAppTheme(Native.TextInput);
export const TouchableOpacity = withAppTheme(Native.TouchableOpacity);
export const TouchableHighlight = withAppTheme(Native.TouchableHighlight);
export const Pressable = withAppTheme(Native.Pressable);
export const ScrollView = withAppTheme(Native.ScrollView);
export const FlatList = withAppTheme(Native.FlatList);
export const SectionList = withAppTheme(Native.SectionList);
export const Image = withAppTheme(Native.Image);
export const ImageBackground = withAppTheme(Native.ImageBackground);
export const KeyboardAvoidingView = withAppTheme(Native.KeyboardAvoidingView);
export const SafeAreaView = withAppTheme(Native.SafeAreaView);
export const ActivityIndicator = withAppTheme(Native.ActivityIndicator);
export const RefreshControl = withAppTheme(Native.RefreshControl);
export const Switch = withAppTheme(Native.Switch);
export const StatusBar = withAppTheme(Native.StatusBar);
export const Animated = {
  ...Native.Animated,
  View: withAppTheme(Native.Animated.View),
  Text: withAppTheme(Native.Animated.Text),
  Image: withAppTheme(Native.Animated.Image),
  ScrollView: withAppTheme(Native.Animated.ScrollView),
  FlatList: withAppTheme(Native.Animated.FlatList),
};

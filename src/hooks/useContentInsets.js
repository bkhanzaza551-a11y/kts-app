import { useRef } from 'react';
import { Dimensions, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Non-edge-to-edge Android windows already begin below the status bar.
// Keep the inset on edge-to-edge windows and on iOS.
export const getContentTopInset = (platform, screenHeight, windowHeight, top, bottom) => {
  const systemSpace = Math.max(0, screenHeight - windowHeight - bottom);
  return platform === 'android' && top > 0 && systemSpace >= top - 1 ? 0 : top;
};

export const useContentInsets = () => {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const screenHeight = Dimensions.get('screen').height;
  const top = useRef(insets.top);
  // A resized keyboard window is not evidence that the status bar was consumed.
  if (screenHeight - window.height < insets.top + insets.bottom + 100) {
    top.current = getContentTopInset(Platform.OS, screenHeight, window.height, insets.top, insets.bottom);
  }
  return { ...insets, top: top.current };
};

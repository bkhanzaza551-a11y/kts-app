import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { View, Text, StatusBar } from '../src/theme/native';
import { ThemeProvider, useAppTheme } from '../src/context/ThemeContext';
import { storage } from '../src/utils/storage';
jest.mock('../src/utils/storage', () => ({
  storage: {
    getTheme: jest.fn(() => Promise.resolve('dark')),
    setTheme: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('react-native', () => {
  const components = {};
  [
    'View',
    'Text',
    'TextInput',
    'TouchableOpacity',
    'TouchableHighlight',
    'Pressable',
    'ScrollView',
    'FlatList',
    'SectionList',
    'Image',
    'ImageBackground',
    'KeyboardAvoidingView',
    'SafeAreaView',
    'ActivityIndicator',
    'RefreshControl',
    'Switch',
    'StatusBar',
  ].forEach((n) => {
    components[n] = n;
  });
  return {
    ...components,
    useColorScheme: () => 'dark',
    StyleSheet: { flatten: (s) => s },
    Animated: {
      View: 'AnimatedView',
      Text: 'AnimatedText',
      Image: 'AnimatedImage',
      ScrollView: 'AnimatedScrollView',
      FlatList: 'AnimatedFlatList',
    },
  };
});
let theme;
const original = { backgroundColor: '#0B0D10', padding: 18 };
const Probe = () => {
  theme = useAppTheme();
  return (
    <>
      <View testID="surface" style={original} />
      <Text testID="label" style={{ color: '#F0F2F4', fontSize: 16 }}>
        Price
      </Text>
      <StatusBar barStyle="light-content" backgroundColor="#0B0D10" />
    </>
  );
};
it('switches mounted native UI to light mode and back without changing layout', async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  });
  expect(tree.root.findByType('View').props.style).toBe(original);
  await act(async () => theme.setMode('light'));
  expect(tree.root.findByType('View').props.style).toEqual({
    backgroundColor: '#F7F8FA',
    padding: 18,
  });
  expect(tree.root.findByType('Text').props.style).toEqual({
    color: '#181A20',
    fontSize: 16,
  });
  expect(tree.root.findByType('StatusBar').props.barStyle).toBe('dark-content');
  await act(async () => theme.setMode('dark'));
  expect(tree.root.findByType('View').props.style).toBe(original);
  expect(storage.setTheme).toHaveBeenLastCalledWith('dark');
  act(() => tree.unmount());
});

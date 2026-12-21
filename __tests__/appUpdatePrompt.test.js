import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AppState } from '../src/theme/native';
import { AppUpdatePrompt } from '../src/components/common/AppUpdatePrompt';
import { checkForAppUpdate, dismissAppUpdate, openAppUpdate } from '../src/services/appUpdates';

jest.mock('../src/theme/native', () => ({
  ...Object.fromEntries(['ActivityIndicator', 'Image', 'Modal', 'Text', 'TouchableOpacity', 'View'].map(n => [n, n])),
  AppState: { currentState: 'active', addEventListener: jest.fn() }, StyleSheet: { create: s => s },
}));
jest.mock('../src/theme/Icon', () => 'Icon');
jest.mock('../src/services/appUpdates', () => ({
  checkForAppUpdate: jest.fn(), dismissAppUpdate: jest.fn(), openAppUpdate: jest.fn(), UPDATE_REMINDER_DELAY: 86400000,
}));
let tree;
const modal = () => tree.root.findByType('Modal');
const press = async label => {
  const node = tree.root.findAllByType('TouchableOpacity').find(n => n.findAllByType('Text').some(t => t.props.children === label));
  await act(async () => node.props.onPress());
};
const mount = async () => {
  await act(async () => { tree = renderer.create(<AppUpdatePrompt />); });
  await act(async () => jest.advanceTimersByTime(1500));
};
beforeEach(() => {
  jest.useFakeTimers(); jest.clearAllMocks();
  checkForAppUpdate.mockResolvedValue({ versionCode: 30 });
  dismissAppUpdate.mockResolvedValue(); openAppUpdate.mockResolvedValue(true);
  AppState.addEventListener.mockReturnValue({ remove: jest.fn() });
});
afterEach(() => { if (tree) act(() => tree.unmount()); tree = null; jest.clearAllTimers(); jest.useRealTimers(); });

it('shows the available update and Later dismisses it without opening the store', async () => {
  await mount(); expect(modal().props.visible).toBe(true);
  await press('Later'); expect(modal().props.visible).toBe(false);
  expect(dismissAppUpdate).toHaveBeenCalledWith(30);
  expect(openAppUpdate).not.toHaveBeenCalled();
});
it('opens Google Play from Update now and then hides the popup', async () => {
  await mount(); await press('Update now');
  expect(openAppUpdate).toHaveBeenCalledTimes(1);
  expect(modal().props.visible).toBe(false);
});
it('keeps the popup usable if Google Play cannot open', async () => {
  openAppUpdate.mockResolvedValue(false);
  await mount(); await press('Update now');
  expect(modal().props.visible).toBe(true);
  expect(tree.root.findByProps({ accessibilityRole: 'alert' }).props.children).toContain('Unable to open');
  await press('Later'); expect(modal().props.visible).toBe(false);
});
it('stays hidden when Play reports no update', async () => {
  checkForAppUpdate.mockResolvedValue(null);
  await mount(); expect(modal().props.visible).toBe(false);
});
it('checks a newly available version on foreground without repeatedly checking on every resume', async () => {
  await mount(); await press('Later');
  const listener = AppState.addEventListener.mock.calls[0][1];
  await act(async () => listener('active'));
  expect(checkForAppUpdate).toHaveBeenCalledTimes(1);
  checkForAppUpdate.mockResolvedValue({ versionCode: 31 });
  act(() => jest.advanceTimersByTime(3600001));
  await act(async () => listener('active'));
  expect(modal().props.visible).toBe(true);
});

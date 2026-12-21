import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { ThemeProvider, useAppTheme } from '../src/context/ThemeContext';
import { storage } from '../src/utils/storage';
import { useColorScheme } from 'react-native';
jest.mock('react-native', () => ({ useColorScheme: jest.fn(() => 'dark') }));
jest.mock('../src/utils/storage', () => ({
  storage: { getTheme: jest.fn(), setTheme: jest.fn(() => Promise.resolve()) },
}));
let latest;
const Probe = () => {
  latest = useAppTheme();
  return <mode value={latest.mode} ready={latest.ready} />;
};
describe('saved app theme', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useColorScheme.mockReturnValue('dark');
  });
  it('follows phone appearance by default and responds to live system changes', async () => {
    storage.getTheme.mockResolvedValue(null);
    useColorScheme.mockReturnValue('light');
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(latest.preference).toBe('system');
    expect(latest.mode).toBe('light');
    useColorScheme.mockReturnValue('dark');
    act(() =>
      tree.update(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      ),
    );
    expect(latest.mode).toBe('dark');
    await act(async () => latest.setMode('light'));
    expect(latest.mode).toBe('light');
    await act(async () => latest.setMode('system'));
    expect(latest.mode).toBe('dark');
    expect(storage.setTheme).toHaveBeenLastCalledWith('system');
    act(() => tree.unmount());
  });
  it('restores the saved light mode and persists a new selection', async () => {
    storage.getTheme.mockResolvedValue('light');
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(latest.mode).toBe('light');
    expect(latest.ready).toBe(true);
    await act(async () => {
      latest.setMode('dark');
    });
    expect(latest.mode).toBe('dark');
    expect(storage.setTheme).toHaveBeenLastCalledWith('dark');
    act(() => tree.unmount());
  });
  it('keeps the original dark default if storage is unavailable', async () => {
    storage.getTheme.mockRejectedValue(new Error('Unavailable'));
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    expect(latest.mode).toBe('dark');
    expect(latest.ready).toBe(true);
    act(() => tree.unmount());
  });
  it('does not overwrite a user selection when a slow saved preference arrives', async () => {
    let restore;
    storage.getTheme.mockReturnValue(
      new Promise((resolve) => {
        restore = resolve;
      }),
    );
    let tree;
    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
    });
    await act(async () => {
      latest.setMode('light');
      restore('dark');
    });
    expect(latest.mode).toBe('light');
    act(() => tree.unmount());
  });
});

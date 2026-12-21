import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { useProfileSetupPrompt } from '../src/hooks/useProfileSetupPrompt';
import { storage } from '../src/utils/storage';

jest.mock('../src/utils/storage', () => ({
  storage: {
    getProfilePromptCount: jest.fn(),
    incrementProfilePromptCount: jest.fn(),
  },
}));

const incompleteUser = { id: 1, is_profile_completed: false };
const Probe = ({ user = incompleteUser, ready, active }) => {
  const [visible] = useProfileSetupPrompt(user, ready, active);
  return <state visible={visible} />;
};
describe('profile popup after the login tour', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    storage.getProfilePromptCount.mockResolvedValue(0);
    storage.incrementProfilePromptCount.mockResolvedValue(1);
  });
  afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });
  it('stays hidden while the first tour is pending or running, then opens after dismissal', async () => {
    let tree;
    act(() => { tree = renderer.create(<Probe ready={false} active={false} />); });
    act(() => jest.advanceTimersByTime(1500));
    expect(tree.root.findByType('state').props.visible).toBe(false);
    act(() => tree.update(<Probe ready={false} active />));
    act(() => jest.advanceTimersByTime(1500));
    expect(tree.root.findByType('state').props.visible).toBe(false);
    await act(async () => tree.update(<Probe ready active={false} />));
    expect(tree.root.findByType('state').props.visible).toBe(false);
    await act(async () => jest.advanceTimersByTime(350));
    expect(tree.root.findByType('state').props.visible).toBe(true);
    expect(storage.incrementProfilePromptCount).toHaveBeenCalledWith(1);
    act(() => tree.unmount());
  });
  it('cancels a pending popup if a tour starts again', async () => {
    let tree;
    act(() => { tree = renderer.create(<Probe ready active={false} />); });
    await act(async () => tree.update(<Probe ready active />));
    act(() => jest.advanceTimersByTime(1000));
    expect(tree.root.findByType('state').props.visible).toBe(false);
    act(() => tree.unmount());
  });
  it('stops prompting after two displays for the same user', async () => {
    storage.getProfilePromptCount.mockResolvedValue(2);
    let tree;
    await act(async () => { tree = renderer.create(<Probe ready active={false} />); });
    act(() => jest.advanceTimersByTime(1000));
    expect(tree.root.findByType('state').props.visible).toBe(false);
    expect(storage.incrementProfilePromptCount).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
  it('does not ask for profile setup when the profile is already complete', () => {
    let tree;
    act(() => { tree = renderer.create(<Probe ready active={false} user={{ id: 1, is_profile_completed: true }} />); });
    act(() => jest.advanceTimersByTime(1000));
    expect(tree.root.findByType('state').props.visible).toBe(false);
    act(() => tree.unmount());
  });
});

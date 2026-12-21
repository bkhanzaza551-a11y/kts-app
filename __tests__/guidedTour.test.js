jest.mock('../src/theme/native', () => jest.requireMock('react-native'));
jest.mock('../src/theme/Icon', () => 'Icon');
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TourProvider, TourTarget, InteractiveTourGuide, useGuidedTour } from '../src/components/common/InteractiveTourGuide';
import { storage } from '../src/utils/storage';

jest.mock('react-native', () => ({
  Modal: 'Modal', View: 'View', Text: 'Text', TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: styles => styles, absoluteFill: {} },
  useWindowDimensions: () => ({ width: 400, height: 850 }),
}));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: callback => require('react').useEffect(callback, [callback]) }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../src/utils/storage', () => ({ storage: { setTourCompleted: jest.fn(() => Promise.resolve()) } }));

const ObserveTour = () => { const state = useGuidedTour(); return <tourState active={state.isActive} completed={state.completedRuns} />; };
describe('guided feature navigation', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });
  it('signals completion after skipping so the profile popup can follow', () => {
    let tree;
    act(() => { tree = renderer.create(<TourProvider navigate={() => {}}><ObserveTour /><InteractiveTourGuide visible onClose={() => {}} /></TourProvider>); });
    expect(tree.root.findByType('tourState').props.active).toBe(true);
    act(() => tree.root.findByProps({ accessibilityLabel: 'Skip guided tour' }).props.onPress());
    expect(tree.root.findByType('tourState').props.active).toBe(false);
    expect(tree.root.findByType('tourState').props.completed).toBe(1);
    act(() => tree.unmount());
  });
  it('places the highlight around measured UI bounds', () => {
    let tree;
    act(() => { tree = renderer.create(<TourProvider navigate={() => {}}><TourTarget id="signals-header" testID="signal-anchor" /><InteractiveTourGuide visible onClose={() => {}} /></TourProvider>, {createNodeMock: node => node.props.testID === 'signal-anchor' ? { measureInWindow: callback => callback(20,100,250,60) } : {}}); });
    act(() => jest.advanceTimersByTime(250));
    expect(tree.root.findByProps({testID:'tour-highlight'}).props.style[1]).toEqual({left:14,top:94,width:262,height:72});
    act(() => tree.unmount());
  });
  it('opens every destination in order, supports Back, and finishes', () => {
    const navigate = jest.fn();
    let tree;
    act(() => { tree = renderer.create(<TourProvider navigate={navigate}><InteractiveTourGuide visible onClose={() => {}} /></TourProvider>); });
    expect(navigate).toHaveBeenLastCalledWith('Markets', { screen: 'SignalList' });
    const next = () => act(() => tree.root.findByProps({ accessibilityLabel: 'Next tour step' }).props.onPress());
    next(); expect(navigate).toHaveBeenLastCalledWith('Bots', { screen: 'BotList' });
    act(() => tree.root.findByProps({ accessibilityLabel: 'Previous tour step' }).props.onPress());
    expect(navigate).toHaveBeenLastCalledWith('Markets', { screen: 'SignalList' });
    next();
    next(); expect(navigate).toHaveBeenLastCalledWith('AI', { screen: 'AiChat' });
    next(); expect(navigate).toHaveBeenLastCalledWith('Chat', { screen: 'ChatRooms' });
    next(); expect(navigate).toHaveBeenLastCalledWith('More', { screen: 'Education' });
    act(() => tree.root.findByProps({ accessibilityLabel: 'Finish guided tour' }).props.onPress());
    expect(storage.setTourCompleted).toHaveBeenCalled();
    expect(tree.root.findByType('Modal').props.visible).toBe(false);
    act(() => tree.unmount());
  });
});

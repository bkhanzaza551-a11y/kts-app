jest.mock('react-native', () => ({ Dimensions: {}, Platform: {}, useWindowDimensions: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: jest.fn() }));
import { getContentTopInset } from '../src/hooks/useContentInsets';
it('does not apply Android status bar spacing twice', () => {
  expect(getContentTopInset('android', 900, 852, 24, 24)).toBe(0);
});
it('keeps the Android inset for edge-to-edge content', () => {
  expect(getContentTopInset('android', 900, 900, 24, 24)).toBe(24);
});
it('does not mistake bottom navigation space for status bar space', () => {
  expect(getContentTopInset('android', 900, 876, 24, 24)).toBe(24);
});
it('preserves iOS safe-area spacing', () => {
  expect(getContentTopInset('ios', 900, 852, 24, 24)).toBe(24);
});

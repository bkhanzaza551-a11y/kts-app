import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { EducationScreen } from '../src/screens/education/EducationScreen';
import { CourseDetailScreen } from '../src/screens/education/CourseDetailScreen';

const mockDispatch = jest.fn();
let mockEducation;
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: selector => selector({ education: mockEducation }),
}));
jest.mock('../src/store/educationSlice', () => ({
  fetchCourses: jest.fn(), fetchCategories: jest.fn(), fetchCourseDetail: jest.fn(),
}));
jest.mock('../src/theme/native', () => ({
  ...Object.fromEntries(['ActivityIndicator', 'Modal', 'RefreshControl', 'ScrollView', 'Text', 'TextInput', 'TouchableOpacity', 'View'].map(name => [name, name])),
  Dimensions: { get: () => ({ width: 360 }) },
  StyleSheet: { create: styles => styles },
}));
jest.mock('../src/theme/Icon', () => 'Icon');
jest.mock('../src/theme/WebView', () => ({ WebView: 'WebView' }));
jest.mock('../src/hooks/useContentInsets', () => ({ useContentInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('../src/context/CurrencyContext', () => ({ useCurrency: () => ({ formatAmount: String }) }));
jest.mock('../src/components/common/InteractiveTourGuide', () => ({ TourTarget: 'TourTarget' }));
jest.mock('../src/components/common/NoticeState', () => ({ NoticeState: 'NoticeState' }));
jest.mock('../src/components/common/PageIntro', () => ({ PageIntro: 'PageIntro' }));
jest.mock('../src/components/common/Skeleton', () => ({ Skeleton: 'Skeleton' }));

const qaCourse = {
  id: 1, title: 'QA Test — Sample Video Course', difficulty: 'beginner', category_id: '1',
  category: { id: 1, name: 'QA Test' },
  lessons_count: 1, is_free: true,
  description: 'Temporary QA course for checking the Education layout and video playback.',
  lessons: [{ id: 1, title: 'Sample MP4 playback', video_url: 'https://kts-backend.vercel.app/education/media/1/sample.mp4' }],
};
const otherCourse = { id: 2, title: 'Advanced Charts', difficulty: 'advanced', category_id: 2 };
let tree;
const text = () => tree.root.findAllByType('Text').map(node => node.children.join(' ')).join(' ');
function press(label) {
  const button = tree.root.findAllByType('TouchableOpacity').find(node =>
    node.findAllByType('Text').some(child => child.props.children === label));
  expect(button).toBeDefined();
  act(() => button.props.onPress());
}

beforeEach(() => {
  mockEducation = { courses: [qaCourse, otherCourse], categories: [qaCourse.category], currentCourse: qaCourse };
});
afterEach(() => { if (tree) act(() => tree.unmount()); });

test('academy renders the course, combines filters, clears search and opens detail', () => {
  const navigate = jest.fn();
  act(() => { tree = renderer.create(<EducationScreen navigation={{ navigate }} />); });
  expect(text()).toContain(qaCourse.title);
  expect(text()).not.toContain('1h total');
  act(() => tree.root.findByType('TextInput').props.onChangeText('  SAMPLE video  '));
  expect(text()).not.toContain(otherCourse.title);
  press('QA Test');
  expect(text()).toContain(qaCourse.title);
  press('Advanced');
  expect(text()).toContain('No Matching Courses');
  press('Reset All Filters');
  expect(text()).toContain(otherCourse.title);
  press(qaCourse.title);
  expect(navigate).toHaveBeenCalledWith('CourseDetail', { courseId: 1 });
});

test('course detail opens the fullscreen-enabled player and recovers from a media error', () => {
  act(() => { tree = renderer.create(<CourseDetailScreen route={{ params: { courseId: 1 } }} navigation={{ goBack: jest.fn() }} />); });
  expect(text()).not.toContain('1 Hours');
  press('Sample MP4 playback');
  expect(tree.root.findByType('Modal').props.visible).toBe(true);
  expect(tree.root.findByType('WebView').props.allowsFullscreenVideo).toBe(true);
  expect(text()).toContain('Loading video stream');
  act(() => tree.root.findByType('WebView').props.onLoadEnd());
  expect(text()).toContain('Loading video stream');
  act(() => tree.root.findByType('WebView').props.onMessage({ nativeEvent: { data: 'ready' } }));
  expect(text()).not.toContain('Loading video stream');
  act(() => tree.root.findByType('WebView').props.onMessage({ nativeEvent: { data: 'error' } }));
  expect(text()).toContain('Video couldn’t play');
  press('Retry video');
  expect(tree.root.findByType('WebView').props.source.html).toContain(qaCourse.lessons[0].video_url);
  act(() => tree.root.findByType('Modal').props.onRequestClose());
  expect(tree.root.findByType('Modal').props.visible).toBe(false);
});

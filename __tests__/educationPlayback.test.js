import { configureStore } from '@reduxjs/toolkit';
import reducer, { fetchCourses, fetchCategories, fetchCourseDetail } from '../src/store/educationSlice';
import { educationApi } from '../src/api/education';
import { lessonVideoHtml, lessonVideoSource } from '../src/utils/lessonVideo';

jest.mock('../src/api/education', () => ({
  educationApi: { getCourses: jest.fn(), getCategories: jest.fn() },
}));

test('search and filters receive courses from every catalogue page', async () => {
  educationApi.getCourses
    .mockResolvedValueOnce({ data: { data: { last_page: 2, data: [{ id: 1 }] } } })
    .mockResolvedValueOnce({ data: { data: { last_page: 2, data: [{ id: 1 }, { id: 17 }] } } });
  const store = configureStore({ reducer });
  await store.dispatch(fetchCourses());
  expect(educationApi.getCourses).toHaveBeenLastCalledWith({ page: 2 });
  expect(store.getState().courses.map(course => course.id)).toEqual([1, 17]);
});

test('independent category and detail requests cannot hide the catalogue loader or replace newer course details', () => {
  let state = reducer(undefined, fetchCourses.pending('list'));
  state = reducer(state, fetchCategories.fulfilled({ data: [] }, 'categories'));
  expect(state.isLoading).toBe(true);
  state = reducer(state, fetchCourseDetail.pending('old', 1));
  state = reducer(state, fetchCourseDetail.pending('new', 2));
  state = reducer(state, fetchCourseDetail.fulfilled({ data: { id: 2 } }, 'new', 2));
  state = reducer(state, fetchCourseDetail.fulfilled({ data: { id: 1 } }, 'old', 1));
  expect(state.currentCourse.id).toBe(2);
  expect(state.isLoading).toBe(true);
});

test('direct videos retain native playback controls and report actual media status', () => {
  const source = lessonVideoSource('https://example.com/education/media/1/sample.webm?a=1&b="two"');
  const html = lessonVideoHtml(source);
  expect(html).toContain('<video controls autoplay playsinline');
  expect(html).toContain('a=1&amp;b=&quot;two&quot;');
  expect(html).not.toContain('type="video/mp4"');
  expect(html).toContain('loadedmetadata');
  expect(html).toContain('send("error")');
});

test('YouTube uses the supported embed host and exposes fullscreen', () => {
  const source = lessonVideoSource('https://www.youtube.com/watch?feature=share&v=abcdefghijk');
  expect(source.embedded).toBe(true);
  expect(lessonVideoHtml(source)).toContain('allowfullscreen');
  expect(lessonVideoSource('https://youtu.be/abcdefghijk?x=a')).toEqual(source);
  expect(lessonVideoSource('https://example.com/youtube.com/watch?v=abcdefghijk').embedded).toBe(false);
  expect(lessonVideoSource('javascript:alert(1)')).toBeNull();
});

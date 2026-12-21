import educationReducer, { fetchCourseDetail } from '../src/store/educationSlice';

jest.mock('../src/api/education', () => ({ educationApi: {} }));

describe('course detail navigation', () => {
  it('clears the previous course while loading another course and after failure', () => {
    const previous = { id: 1, title: 'Previous course', lessons: [{ id: 1 }] };
    const loaded = educationReducer(undefined, fetchCourseDetail.fulfilled({ data: previous }, 'first', 1));
    const loading = educationReducer(loaded, fetchCourseDetail.pending('second', 2));
    expect(loading.currentCourse).toBeNull();
    expect(loading.isLoading).toBe(true);
    const failed = educationReducer(loading, fetchCourseDetail.rejected(new Error('Offline'), 'second', 2, 'Offline'));
    expect(failed.currentCourse).toBeNull();
    expect(failed.isLoading).toBe(false);
    expect(failed.error).toBe('Offline');
  });

  it('clears a prior error when a course successfully loads', () => {
    const state = { ...educationReducer(undefined, { type: 'init' }), error: 'Offline' };
    const next = educationReducer(state, fetchCourseDetail.fulfilled({ data: { id: 2 } }, 'retry', 2));
    expect(next.currentCourse.id).toBe(2);
    expect(next.error).toBeNull();
  });
});

import educationReducer, { fetchCourseDetail } from '../src/store/educationSlice';

jest.mock('../src/api/education', () => ({ educationApi: {} }));

describe('course detail navigation', () => {
  it('clears the previous course while loading another course and after failure', () => {
    const previous = { id: 1, title: 'Previous course', lessons: [{ id: 1 }] };
    const initialLoading = educationReducer(undefined, fetchCourseDetail.pending('first', 1));
    const loaded = educationReducer(initialLoading, fetchCourseDetail.fulfilled({ data: previous }, 'first', 1));
    expect(loaded.currentCourse).toEqual(previous);
    const loading = educationReducer(loaded, fetchCourseDetail.pending('second', 2));
    expect(loading.currentCourse).toBeNull();
    expect(loading.isDetailLoading).toBe(true);
    expect(loading.isLoading).toBe(false);
    const failed = educationReducer(loading, fetchCourseDetail.rejected(new Error('Offline'), 'second', 2, 'Offline'));
    expect(failed.currentCourse).toBeNull();
    expect(failed.isDetailLoading).toBe(false);
    expect(failed.error).toBeNull();
  });

  it('keeps catalogue errors independent of a successful detail retry', () => {
    const state = { ...educationReducer(undefined, { type: 'init' }), error: 'Offline' };
    const pending = educationReducer(state, fetchCourseDetail.pending('retry', 2));
    const next = educationReducer(pending, fetchCourseDetail.fulfilled({ data: { id: 2 } }, 'retry', 2));
    expect(next.currentCourse.id).toBe(2);
    expect(next.isDetailLoading).toBe(false);
    expect(next.error).toBe('Offline');
  });
});

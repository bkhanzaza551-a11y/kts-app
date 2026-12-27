import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { educationApi } from '../api/education';

export const fetchCourses = createAsyncThunk('education/courses', async (params, { rejectWithValue }) => {
  try {
    const firstPage = Number(params?.page || 1);
    const { data } = await educationApi.getCourses(params);
    if (Array.isArray(data.data)) return data.data;

    const courses = new Map((data.data?.data || []).map(course => [course.id, course]));
    const lastPage = Number(data.data?.last_page || firstPage);
    for (let page = firstPage + 1; page <= lastPage; page++) {
      const { data: next } = await educationApi.getCourses({ ...params, page });
      for (const course of next.data?.data || []) courses.set(course.id, course);
    }
    return [...courses.values()];
  } catch (e) {
    return rejectWithValue(e.message);
  }
});

export const fetchCourseDetail = createAsyncThunk('education/detail', async (id, { rejectWithValue }) => {
  try { const res = await educationApi.getCourseDetail(id); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchCategories = createAsyncThunk('education/categories', async (_, { rejectWithValue }) => {
  try { const res = await educationApi.getCategories(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

const educationSlice = createSlice({
  name: 'education',
  initialState: { courses: [], currentCourse: null, categories: [], isLoading: false, isDetailLoading: false, detailRequest: null, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(fetchCourses.fulfilled, (s, a) => { s.isLoading = false; s.error = null; s.courses = a.payload; })
      .addCase(fetchCourses.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })
      .addCase(fetchCourseDetail.pending, (s, a) => {
        s.isDetailLoading = true;
        s.currentCourse = null;
        s.detailRequest = a.meta.requestId;
      })
      .addCase(fetchCourseDetail.fulfilled, (s, a) => {
        if (s.detailRequest !== a.meta.requestId) return;
        s.isDetailLoading = false;
        s.currentCourse = a.payload.data;
      })
      .addCase(fetchCourseDetail.rejected, (s, a) => {
        if (s.detailRequest !== a.meta.requestId) return;
        s.isDetailLoading = false;
        s.currentCourse = null;
      })
      .addCase(fetchCategories.fulfilled, (s, a) => { s.categories = a.payload.data || []; });
  },
});

export default educationSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { signalApi } from '../api/signals';

export const fetchSignals = createAsyncThunk('signals/fetch', async (params, { rejectWithValue }) => {
  try { const res = await signalApi.getSignals(params); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchLatest = createAsyncThunk('signals/latest', async (_, { rejectWithValue }) => {
  try { const res = await signalApi.getLatest(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchCategories = createAsyncThunk('signals/categories', async (_, { rejectWithValue }) => {
  try { const res = await signalApi.getCategories(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

const signalSlice = createSlice({
  name: 'signals',
  initialState: { items: [], latest: [], categories: [], isLoading: false, page: 1, lastPage: 1, error: null, listRequestId: null },
  reducers: { clearSignals: (s) => { s.items = []; s.page = 1; s.lastPage = 1; s.listRequestId = null; } },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSignals.pending, (s, a) => { s.isLoading = true; s.listRequestId = a.meta.requestId; s.error = null; })
      .addCase(fetchSignals.fulfilled, (s, a) => {
        if (s.listRequestId !== a.meta.requestId) return;
        s.isLoading = false;
        const payload = a.payload;
        const data = payload?.data ?? payload;
        const list = data?.data || [];
        if ((data?.current_page ?? 1) === 1) s.items = list;
        else {
          const seen = new Set(s.items.map(item => item.id));
          s.items = [...s.items, ...list.filter(item => !seen.has(item.id))];
        }
        s.lastPage = data?.last_page ?? 1;
        s.page = (data?.current_page ?? 0) + 1;
      })
      .addCase(fetchSignals.rejected, (s, a) => { if (s.listRequestId === a.meta.requestId) { s.isLoading = false; s.error = a.payload; } })
      .addCase(fetchLatest.pending, (s) => { s.isLoading = true; })
      .addCase(fetchLatest.fulfilled, (s, a) => { s.isLoading = false; s.latest = a.payload.data || []; })
      .addCase(fetchLatest.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })
      .addCase(fetchCategories.pending, (s) => { s.isLoading = true; })
      .addCase(fetchCategories.fulfilled, (s, a) => { s.isLoading = false; s.categories = a.payload.data || []; })
      .addCase(fetchCategories.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; });
  },
});

export const { clearSignals } = signalSlice.actions;
export default signalSlice.reducer;

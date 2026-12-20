import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { botApi } from '../api/bots';

export const fetchBot = createAsyncThunk('bots/fetch', async (_, { rejectWithValue }) => {
  try { const res = await botApi.getBot(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchBotTrades = createAsyncThunk('bots/trades', async (params, { rejectWithValue }) => {
  try { const res = await botApi.getBotTrades(params); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const toggleAutoTrade = createAsyncThunk('bots/toggleAuto', async (_, { rejectWithValue }) => {
  try { const res = await botApi.toggleAutoTrade(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const updateBot = createAsyncThunk('bots/update', async (data, { rejectWithValue }) => {
  try { const res = await botApi.updateBot(data); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

const botSlice = createSlice({
  name: 'bots',
  initialState: { bot: null, bots: [], trades: [], tradesPage: 0, tradesLastPage: 1, tradesLoading: false, tradesError: null, isLoading: false, error: null },
  reducers: {
    clearBot: (s) => { s.bot = null; s.trades = []; s.tradesPage = 0; s.tradesLastPage = 1; s.tradesError = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBot.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(fetchBot.fulfilled, (s, a) => {
        s.isLoading = false;
        s.bots = Array.isArray(a.payload.data) ? a.payload.data : (a.payload.data ? [a.payload.data] : []);
        s.bot = s.bots[0] || null;
      })
      .addCase(fetchBot.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })
      .addCase(fetchBotTrades.pending, (s) => { s.tradesLoading = true; s.tradesError = null; })
      .addCase(fetchBotTrades.fulfilled, (s, a) => {
        s.tradesLoading = false;
        const page = a.meta.arg?.page || 1;
        const payload = a.payload.data;
        const rows = Array.isArray(payload) ? payload : (payload?.data || []);
        s.trades = page === 1 ? rows : [...s.trades, ...rows.filter(row => !s.trades.some(existing => existing.id === row.id))];
        s.tradesPage = page;
        s.tradesLastPage = payload?.last_page || 1;
      })
      .addCase(fetchBotTrades.rejected, (s, a) => { s.tradesLoading = false; s.tradesError = a.payload || 'Trade history could not be loaded.'; })
      .addCase(toggleAutoTrade.fulfilled, (s, a) => {
        if (s.bot) {
          s.bot.auto_trade = a.payload.data.auto_trade;
        } else if (a.payload.data) {
          s.bot = a.payload.data;
        }
      })
      .addCase(toggleAutoTrade.rejected, (s, a) => {
        s.error = a.payload;
      })
      .addCase(updateBot.fulfilled, (s, a) => {
        if (a.payload.data) {
          s.bot = a.payload.data;
        }
      });
  },
});

export const { clearBot } = botSlice.actions;
export default botSlice.reducer;

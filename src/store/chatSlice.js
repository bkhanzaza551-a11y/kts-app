import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { chatApi } from '../api/chat';

export const fetchRooms = createAsyncThunk('chat/rooms', async (_, { rejectWithValue }) => {
  try { const res = await chatApi.getRooms(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchMessages = createAsyncThunk('chat/messages', async ({ roomSlug, page }, { rejectWithValue }) => {
  try { const res = await chatApi.getMessages(roomSlug, { page }); return { roomSlug, data: res.data }; }
  catch (e) { return rejectWithValue(e.message); }
});

export const sendMessage = createAsyncThunk('chat/send', async ({ roomSlug, data }, { rejectWithValue }) => {
  try { const res = await chatApi.sendMessage(roomSlug, data); return { roomSlug, message: res.data }; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchStickers = createAsyncThunk('chat/stickers', async (_, { rejectWithValue }) => {
  try { const res = await chatApi.getAllStickers(); return res.data; }
  catch (e) { return rejectWithValue(e.message); }
});

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    rooms: [],
    messages: {},
    stickers: [],
    isLoadingRooms: false,
    isLoadingMessages: false,
    error: null,
  },
  reducers: {
    addMessage: (s, a) => {
      const { roomSlug, message } = a.payload;
      if (!s.messages[roomSlug]) s.messages[roomSlug] = [];
      s.messages[roomSlug].push(message);
    },
    clearMessages: (s, a) => { if (s.messages[a.payload]) s.messages[a.payload] = [] },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRooms.pending, (s) => { s.isLoadingRooms = true; })
      .addCase(fetchRooms.fulfilled, (s, a) => { s.isLoadingRooms = false; s.rooms = a.payload?.data || (Array.isArray(a.payload) ? a.payload : []); })
      .addCase(fetchRooms.rejected, (s, a) => { s.isLoadingRooms = false; s.error = a.payload; })
      .addCase(fetchMessages.pending, (s) => { s.isLoadingMessages = true; })
      .addCase(fetchMessages.fulfilled, (s, a) => {
        s.isLoadingMessages = false;
        const { roomSlug, data } = a.payload;
        const fetchedMessages = data?.data?.data ?? data?.data ?? (Array.isArray(data) ? data : []);
        if (Array.isArray(fetchedMessages)) {
          const pendingMessages = (s.messages[roomSlug] || []).filter(
            message => String(message.id).startsWith('temp-')
          );
          s.messages[roomSlug] = [...fetchedMessages, ...pendingMessages];
        }
      })
      .addCase(fetchMessages.rejected, (s, a) => {
        s.isLoadingMessages = false;
        s.error = a.payload;
      })
      .addCase(sendMessage.fulfilled, (s, a) => {
        const { roomSlug, message } = a.payload;
        if (!s.messages[roomSlug]) s.messages[roomSlug] = [];
        const newMsg = message?.data || message;
        const tempId = a.meta.arg.tempId;
        if (newMsg && newMsg.id) {
          s.messages[roomSlug] = s.messages[roomSlug].filter(
            m => String(m.id) !== String(tempId)
          );
          if (!s.messages[roomSlug].some(m => m.id === newMsg.id)) {
            s.messages[roomSlug].push(newMsg);
          }
        }
      })
      .addCase(sendMessage.rejected, (s, a) => {
        const { roomSlug, tempId } = a.meta.arg;
        if (s.messages[roomSlug]) {
          s.messages[roomSlug] = s.messages[roomSlug].filter(
            message => String(message.id) !== String(tempId)
          );
        }
      })
      .addCase(fetchStickers.fulfilled, (s, a) => {
        const packs = a.payload.data || [];
        const flat = [];
        packs.forEach(p => {
          (p.stickers || []).forEach(st => {
            flat.push({ ...st, pack_name: p.name });
          });
        });
        s.stickers = flat;
      });
  },
});

export const { addMessage, clearMessages } = chatSlice.actions;
export default chatSlice.reducer;

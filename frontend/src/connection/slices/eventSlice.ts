import { createSlice } from '@reduxjs/toolkit';
import type { SchoolEvent, SchoolNotice } from '@/types';
import {
  createEventThunk,
  createNoticeThunk,
  deleteEventThunk,
  deleteNoticeThunk,
  fetchEventsThunk,
  fetchNoticesThunk,
} from '@/connection/thunks/eventThunks';

interface EventState {
  events: SchoolEvent[];
  notices: SchoolNotice[];
  loading: boolean;
}

const initialState: EventState = {
  events: [],
  notices: [],
  loading: false,
};

const eventSlice = createSlice({
  name: 'event',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEventsThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchEventsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.events = action.payload;
      })
      .addCase(createEventThunk.fulfilled, (state, action) => {
        state.events.push(action.payload);
      })
      .addCase(deleteEventThunk.fulfilled, (state, action) => {
        state.events = state.events.filter((e) => e.id !== action.payload);
      })
      .addCase(fetchNoticesThunk.fulfilled, (state, action) => {
        state.notices = action.payload;
      })
      .addCase(createNoticeThunk.fulfilled, (state, action) => {
        state.notices.unshift(action.payload);
      })
      .addCase(deleteNoticeThunk.fulfilled, (state, action) => {
        state.notices = state.notices.filter((n) => n.id !== action.payload);
      });
  },
});

export default eventSlice.reducer;

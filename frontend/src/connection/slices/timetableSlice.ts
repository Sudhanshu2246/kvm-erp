import { createSlice } from '@reduxjs/toolkit';
import type { Period } from '@/types';
import {
  createPeriodThunk,
  createTimetableEntryThunk,
  deletePeriodThunk,
  deleteTimetableEntryThunk,
  fetchClassTimetableThunk,
  fetchMyScheduleThunk,
  fetchPeriodsThunk,
  fetchTeacherTimetableThunk,
  type TimetableViewData,
} from '@/connection/thunks/timetableThunks';

interface TimetableState {
  periods: Period[];
  currentView: TimetableViewData | null;
  loading: boolean;
  error: string | null;
}

const initialState: TimetableState = {
  periods: [],
  currentView: null,
  loading: false,
  error: null,
};

const timetableSlice = createSlice({
  name: 'timetable',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPeriodsThunk.fulfilled, (state, action) => {
        state.periods = action.payload;
      })
      .addCase(createPeriodThunk.fulfilled, (state, action) => {
        state.periods.push(action.payload);
      })
      .addCase(deletePeriodThunk.fulfilled, (state, action) => {
        state.periods = state.periods.filter((p) => p.id !== action.payload);
      })
      .addCase(fetchClassTimetableThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchClassTimetableThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.currentView = action.payload;
      })
      .addCase(fetchTeacherTimetableThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTeacherTimetableThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.currentView = action.payload;
      })
      .addCase(fetchMyScheduleThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyScheduleThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.currentView = action.payload;
      })
      .addCase(createTimetableEntryThunk.fulfilled, (state, action) => {
        if (state.currentView) {
          state.currentView.entries.push(action.payload);
        }
      })
      .addCase(deleteTimetableEntryThunk.fulfilled, (state, action) => {
        if (state.currentView) {
          state.currentView.entries = state.currentView.entries.filter(
            (e) => e.id !== action.payload
          );
        }
      });
  },
});

export default timetableSlice.reducer;

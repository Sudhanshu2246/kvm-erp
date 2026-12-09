import { createSlice } from '@reduxjs/toolkit';
import type { TaskItem, TaskSummary } from '@/types';
import {
  fetchMyTasksThunk,
  fetchStaffTasksOverviewThunk,
  toggleTaskThunk,
  type StaffTasksOverviewResponse,
} from '@/connection/thunks/taskThunks';

interface TaskState {
  items: TaskItem[];
  summary: TaskSummary | null;
  staffOverview: StaffTasksOverviewResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: TaskState = {
  items: [],
  summary: null,
  staffOverview: null,
  loading: false,
  error: null,
};

const taskSlice = createSlice({
  name: 'task',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyTasksThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyTasksThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.summary = action.payload.summary;
      })
      .addCase(fetchMyTasksThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load tasks';
      })
      .addCase(toggleTaskThunk.fulfilled, (state, action) => {
        state.items = state.items.map((t) =>
          t.id === action.payload.id ? action.payload : t
        );
      })
      .addCase(fetchStaffTasksOverviewThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStaffTasksOverviewThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.staffOverview = action.payload;
      })
      .addCase(fetchStaffTasksOverviewThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load staff tasks';
      });
  },
});

export default taskSlice.reducer;

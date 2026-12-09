import { createSlice } from '@reduxjs/toolkit';
import type { PaginationMeta, Teacher } from '@/types';
import {
  createTeacherThunk,
  deleteTeacherThunk,
  fetchMyTeacherProfileThunk,
  fetchTeacherDetailThunk,
  fetchTeachersThunk,
  updateTeacherThunk,
} from '@/connection/thunks/teacherThunks';

interface TeacherState {
  items: Teacher[];
  meta: PaginationMeta | null;
  selected: Teacher | null;
  loading: boolean;
  detailLoading: boolean;
  error: string | null;
}

const initialState: TeacherState = {
  items: [],
  meta: null,
  selected: null,
  loading: false,
  detailLoading: false,
  error: null,
};

const teacherSlice = createSlice({
  name: 'teacher',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTeachersThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTeachersThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(fetchTeachersThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load teachers';
      })
      .addCase(fetchTeacherDetailThunk.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchTeacherDetailThunk.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selected = action.payload;
      })
      .addCase(fetchMyTeacherProfileThunk.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchMyTeacherProfileThunk.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selected = action.payload;
      })
      .addCase(createTeacherThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateTeacherThunk.fulfilled, (state, action) => {
        state.items = state.items.map((t) =>
          t.id === action.payload.id ? action.payload : t
        );
      })
      .addCase(deleteTeacherThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
      });
  },
});

export default teacherSlice.reducer;

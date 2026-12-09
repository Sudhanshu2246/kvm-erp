import { createSlice } from '@reduxjs/toolkit';
import type { PaginationMeta, Student } from '@/types';
import {
  createStudentThunk,
  deleteStudentThunk,
  fetchStudentDetailThunk,
  fetchStudentsThunk,
  updateStudentThunk,
} from '@/connection/thunks/studentThunks';

interface StudentState {
  items: Student[];
  meta: PaginationMeta | null;
  selected: Student | null;
  loading: boolean;
  detailLoading: boolean;
  error: string | null;
}

const initialState: StudentState = {
  items: [],
  meta: null,
  selected: null,
  loading: false,
  detailLoading: false,
  error: null,
};

const studentSlice = createSlice({
  name: 'student',
  initialState,
  reducers: {
    clearSelectedStudent(state) {
      state.selected = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudentsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(fetchStudentsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load students';
      })
      .addCase(fetchStudentDetailThunk.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchStudentDetailThunk.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selected = action.payload;
      })
      .addCase(fetchStudentDetailThunk.rejected, (state) => {
        state.detailLoading = false;
      })
      .addCase(createStudentThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateStudentThunk.fulfilled, (state, action) => {
        state.items = state.items.map((s) =>
          s.id === action.payload.id ? action.payload : s
        );
        if (state.selected?.id === action.payload.id) {
          state.selected = { ...state.selected, ...action.payload };
        }
      })
      .addCase(deleteStudentThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s.id !== action.payload);
      });
  },
});

export const { clearSelectedStudent } = studentSlice.actions;
export default studentSlice.reducer;

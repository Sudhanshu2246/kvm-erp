import { createSlice } from '@reduxjs/toolkit';
import type { AcademicYear, ClassItem, SubjectItem } from '@/types';
import {
  createAcademicYearThunk,
  createClassThunk,
  createSubjectThunk,
  deleteClassThunk,
  deleteSubjectThunk,
  fetchAcademicYearsThunk,
  fetchClassesThunk,
  fetchSubjectsThunk,
  setCurrentAcademicYearThunk,
} from '@/connection/thunks/academicThunks';

interface AcademicState {
  years: AcademicYear[];
  classes: ClassItem[];
  subjects: SubjectItem[];
  loading: boolean;
  error: string | null;
}

const initialState: AcademicState = {
  years: [],
  classes: [],
  subjects: [],
  loading: false,
  error: null,
};

const academicSlice = createSlice({
  name: 'academic',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcademicYearsThunk.fulfilled, (state, action) => {
        state.years = action.payload;
      })
      .addCase(createAcademicYearThunk.fulfilled, (state, action) => {
        if (action.payload.isCurrent) {
          state.years = state.years.map((y) => ({ ...y, isCurrent: false }));
        }
        state.years.unshift(action.payload);
      })
      .addCase(setCurrentAcademicYearThunk.fulfilled, (state, action) => {
        state.years = state.years.map((y) => ({
          ...y,
          isCurrent: y.id === action.payload.id,
        }));
      })
      .addCase(fetchClassesThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchClassesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.classes = action.payload;
      })
      .addCase(fetchClassesThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load classes';
      })
      .addCase(createClassThunk.fulfilled, (state, action) => {
        state.classes.push(action.payload);
      })
      .addCase(deleteClassThunk.fulfilled, (state, action) => {
        state.classes = state.classes.filter((c) => c.id !== action.payload);
      })
      .addCase(fetchSubjectsThunk.fulfilled, (state, action) => {
        state.subjects = action.payload;
      })
      .addCase(createSubjectThunk.fulfilled, (state, action) => {
        state.subjects.push(action.payload);
      })
      .addCase(deleteSubjectThunk.fulfilled, (state, action) => {
        state.subjects = state.subjects.filter((s) => s.id !== action.payload);
      });
  },
});

export default academicSlice.reducer;

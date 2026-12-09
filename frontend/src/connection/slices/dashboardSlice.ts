import { createSlice } from '@reduxjs/toolkit';
import {
  fetchAccountantDashboardThunk,
  fetchAdminDashboardThunk,
  fetchTeacherDashboardThunk,
  type AccountantDashboardData,
  type AdminDashboardData,
  type TeacherDashboardData,
} from '@/connection/thunks/dashboardThunks';

interface DashboardState {
  admin: AdminDashboardData | null;
  accountant: AccountantDashboardData | null;
  teacher: TeacherDashboardData | null;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  admin: null,
  accountant: null,
  teacher: null,
  loading: false,
  error: null,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboardThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.admin = action.payload;
      })
      .addCase(fetchAdminDashboardThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load dashboard';
      })
      .addCase(fetchAccountantDashboardThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccountantDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.accountant = action.payload;
      })
      .addCase(fetchAccountantDashboardThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load accountant dashboard';
      })
      .addCase(fetchTeacherDashboardThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTeacherDashboardThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.teacher = action.payload;
      })
      .addCase(fetchTeacherDashboardThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load teacher dashboard';
      });
  },
});

export default dashboardSlice.reducer;

import { createSlice } from '@reduxjs/toolkit';
import type {
  LeaveBalanceItem,
  LeaveRequest,
  LeaveType,
  PaginationMeta,
} from '@/types';
import {
  cancelLeaveRequestThunk,
  createLeaveRequestThunk,
  fetchLeaveBalancesThunk,
  fetchLeaveCalendarThunk,
  fetchLeaveRequestsThunk,
  fetchLeaveTypesThunk,
  reviewLeaveRequestThunk,
} from '@/connection/thunks/leaveThunks';

interface LeaveState {
  types: LeaveType[];
  balances: LeaveBalanceItem[];
  requests: LeaveRequest[];
  meta: PaginationMeta | null;
  calendar: LeaveRequest[];
  loading: boolean;
  error: string | null;
}

const initialState: LeaveState = {
  types: [],
  balances: [],
  requests: [],
  meta: null,
  calendar: [],
  loading: false,
  error: null,
};

const leaveSlice = createSlice({
  name: 'leave',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaveTypesThunk.fulfilled, (state, action) => {
        state.types = action.payload;
      })
      .addCase(fetchLeaveBalancesThunk.fulfilled, (state, action) => {
        state.balances = action.payload;
      })
      .addCase(fetchLeaveRequestsThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchLeaveRequestsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.requests = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(createLeaveRequestThunk.fulfilled, (state, action) => {
        state.requests.unshift(action.payload);
      })
      .addCase(reviewLeaveRequestThunk.fulfilled, (state, action) => {
        state.requests = state.requests.map((r) =>
          r.id === action.payload.request.id ? action.payload.request : r
        );
      })
      .addCase(cancelLeaveRequestThunk.fulfilled, (state, action) => {
        state.requests = state.requests.map((r) =>
          r.id === action.payload.id ? { ...r, status: 'CANCELLED' } : r
        );
      })
      .addCase(fetchLeaveCalendarThunk.fulfilled, (state, action) => {
        state.calendar = action.payload;
      });
  },
});

export default leaveSlice.reducer;

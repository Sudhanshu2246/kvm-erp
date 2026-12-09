import { createSlice } from '@reduxjs/toolkit';
import type { PaginationMeta, SalaryPayment, SalaryStructure } from '@/types';
import {
  createSalaryStructureThunk,
  fetchMyPayslipsThunk,
  fetchSalaryPaymentsThunk,
  fetchSalaryStructuresThunk,
  markSalaryPaidThunk,
} from '@/connection/thunks/salaryThunks';

interface SalaryState {
  structures: SalaryStructure[];
  payments: SalaryPayment[];
  meta: PaginationMeta | null;
  loading: boolean;
  error: string | null;
}

const initialState: SalaryState = {
  structures: [],
  payments: [],
  meta: null,
  loading: false,
  error: null,
};

const salarySlice = createSlice({
  name: 'salary',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSalaryStructuresThunk.fulfilled, (state, action) => {
        state.structures = action.payload;
      })
      .addCase(createSalaryStructureThunk.fulfilled, (state, action) => {
        state.structures.unshift(action.payload);
      })
      .addCase(fetchSalaryPaymentsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSalaryPaymentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(fetchMyPayslipsThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyPayslipsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(markSalaryPaidThunk.fulfilled, (state, action) => {
        state.payments = state.payments.map((p) =>
          p.id === action.payload.id ? action.payload : p
        );
      });
  },
});

export default salarySlice.reducer;

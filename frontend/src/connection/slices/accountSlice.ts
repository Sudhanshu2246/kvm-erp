import { createSlice } from '@reduxjs/toolkit';
import type { Expense, PaginationMeta } from '@/types';
import {
  createExpenseThunk,
  deleteExpenseThunk,
  fetchAccountsSummaryThunk,
  fetchExpensesThunk,
  type AccountsSummaryData,
} from '@/connection/thunks/accountThunks';

interface AccountState {
  expenses: Expense[];
  meta: PaginationMeta | null;
  summary: AccountsSummaryData | null;
  loading: boolean;
  error: string | null;
}

const initialState: AccountState = {
  expenses: [],
  meta: null,
  summary: null,
  loading: false,
  error: null,
};

const accountSlice = createSlice({
  name: 'account',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchExpensesThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchExpensesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.expenses = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(createExpenseThunk.fulfilled, (state, action) => {
        state.expenses.unshift(action.payload);
      })
      .addCase(deleteExpenseThunk.fulfilled, (state, action) => {
        state.expenses = state.expenses.filter((e) => e.id !== action.payload);
      })
      .addCase(fetchAccountsSummaryThunk.fulfilled, (state, action) => {
        state.summary = action.payload;
      });
  },
});

export default accountSlice.reducer;

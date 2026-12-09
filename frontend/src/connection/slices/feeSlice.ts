import { createSlice } from '@reduxjs/toolkit';
import type {
  FeeHead,
  FeeInvoice,
  FeePayment,
  FeeStructure,
  PaginationMeta,
} from '@/types';
import {
  cancelPaymentThunk,
  createFeeHeadThunk,
  deleteFeeHeadThunk,
  fetchDefaultersThunk,
  fetchFeeHeadsThunk,
  fetchFeeReportsThunk,
  fetchFeeStructuresThunk,
  fetchInvoicesThunk,
  fetchPaymentsThunk,
  fetchStudentLedgerThunk,
  upsertFeeStructureThunk,
  type DefaulterItem,
  type FeeReportData,
} from '@/connection/thunks/feeThunks';

interface FeeState {
  heads: FeeHead[];
  structures: FeeStructure[];
  invoices: FeeInvoice[];
  invoicesMeta: PaginationMeta | null;
  payments: FeePayment[];
  paymentsMeta: PaginationMeta | null;
  defaulters: DefaulterItem[];
  defaultersMeta: PaginationMeta | null;
  ledger: {
    invoices: FeeInvoice[];
    yearlyBreakdown: Array<{
      academicYear: string;
      billed: number;
      paid: number;
      due: number;
      invoiceCount: number;
    }>;
    totals: { billed: number; paid: number; due: number };
  } | null;
  reports: FeeReportData | null;
  loading: boolean;
  error: string | null;
}

const initialState: FeeState = {
  heads: [],
  structures: [],
  invoices: [],
  invoicesMeta: null,
  payments: [],
  paymentsMeta: null,
  defaulters: [],
  defaultersMeta: null,
  ledger: null,
  reports: null,
  loading: false,
  error: null,
};

const feeSlice = createSlice({
  name: 'fee',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeeHeadsThunk.fulfilled, (state, action) => {
        state.heads = action.payload;
      })
      .addCase(createFeeHeadThunk.fulfilled, (state, action) => {
        state.heads.push(action.payload);
      })
      .addCase(deleteFeeHeadThunk.fulfilled, (state, action) => {
        state.heads = state.heads.filter((h) => h.id !== action.payload);
      })
      .addCase(fetchFeeStructuresThunk.fulfilled, (state, action) => {
        state.structures = action.payload;
      })
      .addCase(upsertFeeStructureThunk.fulfilled, (state, action) => {
        const idx = state.structures.findIndex((s) => s.id === action.payload.id);
        if (idx >= 0) state.structures[idx] = action.payload;
        else state.structures.push(action.payload);
      })
      .addCase(fetchInvoicesThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoicesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.invoices = action.payload.items;
        state.invoicesMeta = action.payload.meta;
      })
      .addCase(fetchInvoicesThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load invoices';
      })
      .addCase(fetchPaymentsThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPaymentsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload.items;
        state.paymentsMeta = action.payload.meta;
      })
      .addCase(cancelPaymentThunk.fulfilled, (state, action) => {
        state.payments = state.payments.map((p) =>
          p.id === action.payload.id ? { ...p, ...action.payload } : p
        );
      })
      .addCase(fetchDefaultersThunk.fulfilled, (state, action) => {
        state.defaulters = action.payload.items;
        state.defaultersMeta = action.payload.meta;
      })
      .addCase(fetchStudentLedgerThunk.fulfilled, (state, action) => {
        state.ledger = action.payload;
      })
      .addCase(fetchFeeReportsThunk.fulfilled, (state, action) => {
        state.reports = action.payload;
      });
  },
});

export default feeSlice.reducer;

import { createSlice } from '@reduxjs/toolkit';
import type { AuditLog, PaginationMeta } from '@/types';
import {
  fetchAuditLogsThunk,
  fetchSettingsThunk,
  updateSettingsThunk,
} from '@/connection/thunks/settingThunks';

interface SettingState {
  settings: Record<string, string>;
  auditLogs: AuditLog[];
  auditMeta: PaginationMeta | null;
  loading: boolean;
}

const initialState: SettingState = {
  settings: {},
  auditLogs: [],
  auditMeta: null,
  loading: false,
};

const settingSlice = createSlice({
  name: 'setting',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSettingsThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSettingsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.settings = action.payload;
      })
      .addCase(updateSettingsThunk.fulfilled, (state, action) => {
        state.settings = action.payload;
      })
      .addCase(fetchAuditLogsThunk.fulfilled, (state, action) => {
        state.auditLogs = action.payload.items;
        state.auditMeta = action.payload.meta;
      });
  },
});

export default settingSlice.reducer;

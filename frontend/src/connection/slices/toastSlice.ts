import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
}

interface ToastState {
  items: ToastItem[];
}

const initialState: ToastState = {
  items: [],
};

const toastSlice = createSlice({
  name: 'toast',
  initialState,
  reducers: {
    addToast(
      state,
      action: PayloadAction<{
        message: string;
        variant?: ToastVariant;
        title?: string;
      }>
    ) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      state.items.push({
        id,
        message: action.payload.message,
        variant: action.payload.variant ?? 'info',
        title: action.payload.title,
      });
    },
    removeToast(state, action: PayloadAction<string>) {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
  },
});

export const { addToast, removeToast } = toastSlice.actions;
export default toastSlice.reducer;

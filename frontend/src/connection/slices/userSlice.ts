import { createSlice } from '@reduxjs/toolkit';
import type { ManagedUser, PaginationMeta } from '@/types';
import {
  createUserThunk,
  deleteUserThunk,
  fetchUsersThunk,
  toggleUserStatusThunk,
  updateUserThunk,
} from '@/connection/thunks/userThunks';

interface UserState {
  items: ManagedUser[];
  meta: PaginationMeta | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  items: [],
  meta: null,
  loading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsersThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUsersThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(createUserThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateUserThunk.fulfilled, (state, action) => {
        state.items = state.items.map((u) =>
          u.id === action.payload.id ? action.payload : u
        );
      })
      .addCase(toggleUserStatusThunk.fulfilled, (state, action) => {
        state.items = state.items.map((u) =>
          u.id === action.payload.id ? action.payload : u
        );
      })
      .addCase(deleteUserThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((u) => u.id !== action.payload);
      });
  },
});

export default userSlice.reducer;

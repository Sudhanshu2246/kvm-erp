import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type {
  ApiEnvelope,
  PaginationMeta,
  StaffTaskUserSummary,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskSummary,
} from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface StaffTasksOverviewResponse {
  userSummaries: StaffTaskUserSummary[];
  tasks: TaskItem[];
  meta: PaginationMeta | null;
  totals: {
    pending: number;
    completed: number;
    overdue: number;
    total: number;
  };
}

export const fetchMyTasksThunk = createAsyncThunk<
  { items: TaskItem[]; summary: TaskSummary },
  { status?: string; category?: string; search?: string } | undefined,
  { rejectValue: string }
>('task/fetchMine', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<
      ApiEnvelope<{ items: TaskItem[]; summary: TaskSummary }>
    >('/tasks', { params });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createTaskThunk = createAsyncThunk<
  TaskItem,
  {
    title: string;
    description?: string;
    category?: TaskCategory;
    priority?: TaskPriority;
    dueDate?: string;
    dueTime?: string;
  },
  { rejectValue: string }
>('task/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<TaskItem>>('/tasks', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const updateTaskThunk = createAsyncThunk<
  TaskItem,
  {
    id: string;
    title?: string;
    description?: string;
    category?: TaskCategory;
    priority?: TaskPriority;
    dueDate?: string;
    dueTime?: string;
  },
  { rejectValue: string }
>('task/update', async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<TaskItem>>(`/tasks/${id}`, body);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const toggleTaskThunk = createAsyncThunk<
  TaskItem,
  { id: string; isCompleted: boolean },
  { rejectValue: string }
>('task/toggle', async ({ id, isCompleted }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<TaskItem>>(
      `/tasks/${id}/toggle`,
      { isCompleted }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteTaskThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('task/delete', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/tasks/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchStaffTasksOverviewThunk = createAsyncThunk<
  StaffTasksOverviewResponse,
  {
    page?: number;
    userId?: string;
    role?: string;
    status?: string;
    search?: string;
  } | undefined,
  { rejectValue: string }
>('task/fetchStaffOverview', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<StaffTasksOverviewResponse>>(
      '/tasks/staff-overview',
      { params }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

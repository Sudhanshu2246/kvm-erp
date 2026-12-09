import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { AcademicYear, ApiEnvelope, ClassItem, SubjectItem } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchAcademicYearsThunk = createAsyncThunk<
  AcademicYear[],
  void,
  { rejectValue: string }
>('academic/fetchYears', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<AcademicYear[]>>(
      '/academics/academic-years'
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createAcademicYearThunk = createAsyncThunk<
  AcademicYear,
  { name: string; startDate: string; endDate: string; isCurrent?: boolean },
  { rejectValue: string }
>('academic/createYear', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<AcademicYear>>(
      '/academics/academic-years',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const setCurrentAcademicYearThunk = createAsyncThunk<
  AcademicYear,
  string,
  { rejectValue: string }
>('academic/setCurrentYear', async (id, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<AcademicYear>>(
      `/academics/academic-years/${id}`,
      { isCurrent: true }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchClassesThunk = createAsyncThunk<
  ClassItem[],
  void,
  { rejectValue: string }
>('academic/fetchClasses', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<ClassItem[]>>('/academics/classes');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createClassThunk = createAsyncThunk<
  ClassItem,
  { name: string; displayOrder: number; sections: string[] },
  { rejectValue: string }
>('academic/createClass', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<ClassItem>>(
      '/academics/classes',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteClassThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('academic/deleteClass', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/academics/classes/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createSectionThunk = createAsyncThunk<
  void,
  { classId: string; name: string },
  { rejectValue: string }
>('academic/createSection', async ({ classId, name }, { dispatch, rejectWithValue }) => {
  try {
    await apiClient.post(`/academics/classes/${classId}/sections`, { name });
    await dispatch(fetchClassesThunk());
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchSubjectsThunk = createAsyncThunk<
  SubjectItem[],
  void,
  { rejectValue: string }
>('academic/fetchSubjects', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<SubjectItem[]>>('/academics/subjects');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createSubjectThunk = createAsyncThunk<
  SubjectItem,
  { name: string; code: string },
  { rejectValue: string }
>('academic/createSubject', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<SubjectItem>>(
      '/academics/subjects',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteSubjectThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('academic/deleteSubject', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/academics/subjects/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

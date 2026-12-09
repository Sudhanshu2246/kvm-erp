import { configureStore } from '@reduxjs/toolkit';
import {
  type TypedUseSelectorHook,
  useDispatch,
  useSelector,
} from 'react-redux';
import authReducer, {
  clearSession,
  setSession,
} from '@/connection/slices/authSlice';
import toastReducer from '@/connection/slices/toastSlice';
import academicReducer from '@/connection/slices/academicSlice';
import studentReducer from '@/connection/slices/studentSlice';
import teacherReducer from '@/connection/slices/teacherSlice';
import feeReducer from '@/connection/slices/feeSlice';
import salaryReducer from '@/connection/slices/salarySlice';
import accountReducer from '@/connection/slices/accountSlice';
import timetableReducer from '@/connection/slices/timetableSlice';
import leaveReducer from '@/connection/slices/leaveSlice';
import eventReducer from '@/connection/slices/eventSlice';
import userReducer from '@/connection/slices/userSlice';
import settingReducer from '@/connection/slices/settingSlice';
import dashboardReducer from '@/connection/slices/dashboardSlice';
import taskReducer from '@/connection/slices/taskSlice';
import { registerAuthBridge } from '@/connection/apiClient';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    toast: toastReducer,
    academic: academicReducer,
    student: studentReducer,
    teacher: teacherReducer,
    fee: feeReducer,
    salary: salaryReducer,
    account: accountReducer,
    timetable: timetableReducer,
    leave: leaveReducer,
    event: eventReducer,
    user: userReducer,
    setting: settingReducer,
    dashboard: dashboardReducer,
    task: taskReducer,
  },
});

registerAuthBridge({
  getToken: () => store.getState().auth.accessToken,
  onRefreshed: (payload) => store.dispatch(setSession(payload)),
  onRefreshFailed: () => store.dispatch(clearSession()),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

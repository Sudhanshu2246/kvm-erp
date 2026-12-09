import * as dashboardService from '../services/dashboard.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getAdminDashboard();
  return ApiResponse.send(res, 200, data, 'Admin dashboard retrieved');
});

export const getAccountantDashboard = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getAccountantDashboard();
  return ApiResponse.send(res, 200, data, 'Accountant dashboard retrieved');
});

export const getTeacherDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getTeacherDashboard(req.user);
  return ApiResponse.send(res, 200, data, 'Teacher dashboard retrieved');
});

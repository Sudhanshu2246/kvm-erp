import * as leaveService from '../services/leave.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listLeaveTypes = asyncHandler(async (_req, res) => {
  const data = await leaveService.listLeaveTypes();
  return ApiResponse.send(res, 200, data, 'Leave types retrieved');
});

export const createLeaveType = asyncHandler(async (req, res) => {
  const data = await leaveService.createLeaveType(req.body);
  return ApiResponse.send(res, 201, data, 'Leave type created');
});

export const updateLeaveType = asyncHandler(async (req, res) => {
  const data = await leaveService.updateLeaveType(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Leave type updated');
});

export const getBalances = asyncHandler(async (req, res) => {
  const teacherId =
    req.user.role === 'TEACHER' ? req.user.teacher?.id : req.query.teacherId;
  if (!teacherId) throw new ApiError(400, 'teacherId is required');
  const year = req.query.year ? Number.parseInt(req.query.year, 10) : undefined;
  const data = await leaveService.getLeaveBalances(teacherId, year);
  return ApiResponse.send(res, 200, data, 'Leave balances retrieved');
});

export const listLeaveRequests = asyncHandler(async (req, res) => {
  const { items, meta } = await leaveService.listLeaveRequests(req.query, req.user);
  return ApiResponse.send(res, 200, items, 'Leave requests retrieved', meta);
});

export const createLeaveRequest = asyncHandler(async (req, res) => {
  const attachmentUrl = req.file ? `/uploads/documents/${req.file.filename}` : null;
  const data = await leaveService.createLeaveRequest(
    req.body,
    attachmentUrl,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 201, data, 'Leave request submitted');
});

export const reviewLeaveRequest = asyncHandler(async (req, res) => {
  const data = await leaveService.reviewLeaveRequest(
    req.params.id,
    req.body,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, `Leave request ${req.body.status.toLowerCase()}`);
});

export const cancelLeaveRequest = asyncHandler(async (req, res) => {
  const data = await leaveService.cancelLeaveRequest(req.params.id, req.user);
  return ApiResponse.send(res, 200, data, 'Leave request cancelled');
});

export const getLeaveCalendar = asyncHandler(async (req, res) => {
  const data = await leaveService.getLeaveCalendar(req.query);
  return ApiResponse.send(res, 200, data, 'Leave calendar retrieved');
});

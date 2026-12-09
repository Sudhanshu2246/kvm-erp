import * as timetableService from '../services/timetable.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listPeriods = asyncHandler(async (_req, res) => {
  const data = await timetableService.listPeriods();
  return ApiResponse.send(res, 200, data, 'Periods retrieved');
});

export const createPeriod = asyncHandler(async (req, res) => {
  const data = await timetableService.createPeriod(req.body);
  return ApiResponse.send(res, 201, data, 'Period created');
});

export const updatePeriod = asyncHandler(async (req, res) => {
  const data = await timetableService.updatePeriod(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Period updated');
});

export const deletePeriod = asyncHandler(async (req, res) => {
  await timetableService.deletePeriod(req.params.id);
  return ApiResponse.send(res, 200, null, 'Period deleted');
});

export const getClassTimetable = asyncHandler(async (req, res) => {
  const data = await timetableService.getClassTimetable(
    req.params.classId,
    req.params.sectionId,
    req.query
  );
  return ApiResponse.send(res, 200, data, 'Class timetable retrieved');
});

export const getTeacherTimetable = asyncHandler(async (req, res) => {
  const data = await timetableService.getTeacherTimetable(
    req.params.teacherId,
    req.query,
    req.user
  );
  return ApiResponse.send(res, 200, data, 'Teacher timetable retrieved');
});

export const getMySchedule = asyncHandler(async (req, res) => {
  if (!req.user.teacher?.id) {
    throw new ApiError(404, 'No teacher profile linked to your account');
  }
  const data = await timetableService.getTeacherTimetable(
    req.user.teacher.id,
    req.query,
    req.user
  );
  return ApiResponse.send(res, 200, data, 'Schedule retrieved');
});

export const createEntry = asyncHandler(async (req, res) => {
  const data = await timetableService.createTimetableEntry(req.body);
  return ApiResponse.send(res, 201, data, 'Timetable entry saved');
});

export const updateEntry = asyncHandler(async (req, res) => {
  const data = await timetableService.updateTimetableEntry(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Timetable entry updated');
});

export const deleteEntry = asyncHandler(async (req, res) => {
  await timetableService.deleteTimetableEntry(req.params.id);
  return ApiResponse.send(res, 200, null, 'Timetable entry removed');
});

export const assignSubstitute = asyncHandler(async (req, res) => {
  const data = await timetableService.assignSubstitute(req.body);
  return ApiResponse.send(res, 201, data, 'Substitute teacher assigned');
});

export const exportPdf = asyncHandler(async (req, res) => {
  const { buffer, filename } = await timetableService.exportTimetablePdf(
    req.query,
    req.user
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  return res.send(buffer);
});

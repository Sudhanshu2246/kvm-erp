import * as teacherService from '../services/teacher.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTeachers = asyncHandler(async (req, res) => {
  const { items, meta } = await teacherService.listTeachers(req.query);
  return ApiResponse.send(res, 200, items, 'Teachers retrieved', meta);
});

export const getTeacherSummary = asyncHandler(async (_req, res) => {
  const data = await teacherService.getTeacherSummary();
  return ApiResponse.send(res, 200, data, 'Teacher summary retrieved');
});

export const getMyProfile = asyncHandler(async (req, res) => {
  if (!req.user.teacher?.id) {
    throw new ApiError(404, 'No teacher profile is linked to your account');
  }
  const data = await teacherService.getTeacherById(req.user.teacher.id, req.user);
  return ApiResponse.send(res, 200, data, 'Profile retrieved');
});

export const getTeacher = asyncHandler(async (req, res) => {
  const data = await teacherService.getTeacherById(req.params.id, req.user);
  return ApiResponse.send(res, 200, data, 'Teacher retrieved');
});

export const createTeacher = asyncHandler(async (req, res) => {
  const photoUrl = req.file ? `/uploads/teachers/${req.file.filename}` : null;
  const data = await teacherService.createTeacher(req.body, photoUrl, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Teacher created successfully');
});

export const updateTeacher = asyncHandler(async (req, res) => {
  const photoUrl = req.file ? `/uploads/teachers/${req.file.filename}` : null;
  const data = await teacherService.updateTeacher(
    req.params.id,
    req.body,
    photoUrl,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, 'Teacher updated successfully');
});

export const setSubjects = asyncHandler(async (req, res) => {
  const data = await teacherService.setTeacherSubjects(
    req.params.id,
    req.body.subjectIds
  );
  return ApiResponse.send(res, 200, data, 'Teacher subjects updated');
});

export const addAssignment = asyncHandler(async (req, res) => {
  const data = await teacherService.addClassAssignment(req.params.id, req.body);
  return ApiResponse.send(res, 201, data, 'Class assignment added');
});

export const removeAssignment = asyncHandler(async (req, res) => {
  await teacherService.removeClassAssignment(req.params.id, req.params.assignmentId);
  return ApiResponse.send(res, 200, null, 'Class assignment removed');
});

export const deleteTeacher = asyncHandler(async (req, res) => {
  await teacherService.deleteTeacher(req.params.id, req.user, req.ip);
  return ApiResponse.send(res, 200, null, 'Teacher removed');
});

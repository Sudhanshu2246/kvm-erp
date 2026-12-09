import * as classService from '../services/class.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAcademicYears = asyncHandler(async (_req, res) => {
  const data = await classService.listAcademicYears();
  return ApiResponse.send(res, 200, data, 'Academic years retrieved');
});

export const createAcademicYear = asyncHandler(async (req, res) => {
  const data = await classService.createAcademicYear(req.body);
  return ApiResponse.send(res, 201, data, 'Academic year created');
});

export const updateAcademicYear = asyncHandler(async (req, res) => {
  const data = await classService.updateAcademicYear(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Academic year updated');
});

export const deleteAcademicYear = asyncHandler(async (req, res) => {
  await classService.deleteAcademicYear(req.params.id);
  return ApiResponse.send(res, 200, null, 'Academic year deleted');
});

export const listClasses = asyncHandler(async (_req, res) => {
  const data = await classService.listClasses();
  return ApiResponse.send(res, 200, data, 'Classes retrieved');
});

export const createClass = asyncHandler(async (req, res) => {
  const data = await classService.createClass(req.body);
  return ApiResponse.send(res, 201, data, 'Class created');
});

export const updateClass = asyncHandler(async (req, res) => {
  const data = await classService.updateClass(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Class updated');
});

export const deleteClass = asyncHandler(async (req, res) => {
  await classService.deleteClass(req.params.id);
  return ApiResponse.send(res, 200, null, 'Class deleted');
});

export const createSection = asyncHandler(async (req, res) => {
  const data = await classService.createSection(req.params.classId, req.body);
  return ApiResponse.send(res, 201, data, 'Section created');
});

export const updateSection = asyncHandler(async (req, res) => {
  const data = await classService.updateSection(req.params.sectionId, req.body);
  return ApiResponse.send(res, 200, data, 'Section updated');
});

export const deleteSection = asyncHandler(async (req, res) => {
  await classService.deleteSection(req.params.sectionId);
  return ApiResponse.send(res, 200, null, 'Section deleted');
});

export const listSubjects = asyncHandler(async (_req, res) => {
  const data = await classService.listSubjects();
  return ApiResponse.send(res, 200, data, 'Subjects retrieved');
});

export const createSubject = asyncHandler(async (req, res) => {
  const data = await classService.createSubject(req.body);
  return ApiResponse.send(res, 201, data, 'Subject created');
});

export const updateSubject = asyncHandler(async (req, res) => {
  const data = await classService.updateSubject(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Subject updated');
});

export const deleteSubject = asyncHandler(async (req, res) => {
  await classService.deleteSubject(req.params.id);
  return ApiResponse.send(res, 200, null, 'Subject deleted');
});

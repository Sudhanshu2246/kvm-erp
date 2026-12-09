import * as studentService from '../services/student.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listStudents = asyncHandler(async (req, res) => {
  const { items, meta } = await studentService.listStudents(req.query);
  return ApiResponse.send(res, 200, items, 'Students retrieved', meta);
});

export const getStudentSummary = asyncHandler(async (_req, res) => {
  const data = await studentService.getStudentSummary();
  return ApiResponse.send(res, 200, data, 'Student summary retrieved');
});

export const getStudent = asyncHandler(async (req, res) => {
  const data = await studentService.getStudentById(req.params.id);
  return ApiResponse.send(res, 200, data, 'Student retrieved');
});

export const createStudent = asyncHandler(async (req, res) => {
  const photoUrl = req.file ? `/uploads/students/${req.file.filename}` : null;
  const data = await studentService.createStudent(req.body, photoUrl, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Student admitted successfully');
});

export const updateStudent = asyncHandler(async (req, res) => {
  const photoUrl = req.file ? `/uploads/students/${req.file.filename}` : null;
  const data = await studentService.updateStudent(
    req.params.id,
    req.body,
    photoUrl,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, 'Student updated successfully');
});

export const deleteStudent = asyncHandler(async (req, res) => {
  await studentService.deleteStudent(req.params.id, req.user, req.ip);
  return ApiResponse.send(res, 200, null, 'Student removed');
});

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Document file is required');
  const doc = await studentService.addStudentDocument(req.params.id, {
    type: req.body.type || 'OTHER',
    fileName: req.file.originalname,
    fileUrl: `/uploads/documents/${req.file.filename}`,
  });
  return ApiResponse.send(res, 201, doc, 'Document uploaded');
});

export const deleteDocument = asyncHandler(async (req, res) => {
  await studentService.deleteStudentDocument(req.params.id, req.params.docId);
  return ApiResponse.send(res, 200, null, 'Document deleted');
});

export const promoteStudents = asyncHandler(async (req, res) => {
  const data = await studentService.promoteStudents(req.body, req.user, req.ip);
  return ApiResponse.send(res, 200, data, 'Students promoted successfully');
});

export const exportStudents = asyncHandler(async (req, res) => {
  const buffer = await studentService.exportStudentsExcel(req.query);
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="kamla-vidya-mandir-students.xlsx"'
  );
  return res.send(buffer);
});

export const importStudents = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'CSV or Excel file is required');
  const data = await studentService.importStudentsSpreadsheet(
    req.file.buffer,
    req.file.originalname,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, 'Student import processed');
});

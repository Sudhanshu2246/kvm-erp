import * as salaryService from '../services/salary.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listStructures = asyncHandler(async (req, res) => {
  const data = await salaryService.listSalaryStructures(req.query);
  return ApiResponse.send(res, 200, data, 'Salary structures retrieved');
});

export const createStructure = asyncHandler(async (req, res) => {
  const data = await salaryService.createSalaryStructure(req.body, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Salary structure saved');
});

export const generatePayroll = asyncHandler(async (req, res) => {
  const data = await salaryService.generatePayroll(req.body, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Monthly payroll generated');
});

export const listPayments = asyncHandler(async (req, res) => {
  const { items, meta } = await salaryService.listSalaryPayments(req.query);
  return ApiResponse.send(res, 200, items, 'Salary payments retrieved', meta);
});

export const getMyPayslips = asyncHandler(async (req, res) => {
  if (!req.user.teacher?.id) {
    throw new ApiError(404, 'No teacher profile linked to your account');
  }
  const { items, meta } = await salaryService.listSalaryPayments({
    ...req.query,
    teacherId: req.user.teacher.id,
  });
  return ApiResponse.send(res, 200, items, 'Payslips retrieved', meta);
});

export const markPaid = asyncHandler(async (req, res) => {
  const data = await salaryService.markSalaryPaid(
    req.params.id,
    req.body,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, 'Salary marked as paid');
});

export const downloadPayslip = asyncHandler(async (req, res) => {
  const { buffer, payslipNo } = await salaryService.getPayslipPdf(
    req.params.id,
    req.user
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="payslip-${payslipNo}.pdf"`
  );
  return res.send(buffer);
});

export const getSummary = asyncHandler(async (req, res) => {
  const data = await salaryService.getSalarySummary(req.query);
  return ApiResponse.send(res, 200, data, 'Salary summary retrieved');
});

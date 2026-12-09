import * as feeService from '../services/fee.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFeeHeads = asyncHandler(async (_req, res) => {
  const data = await feeService.listFeeHeads();
  return ApiResponse.send(res, 200, data, 'Fee heads retrieved');
});

export const createFeeHead = asyncHandler(async (req, res) => {
  const data = await feeService.createFeeHead(req.body);
  return ApiResponse.send(res, 201, data, 'Fee head created');
});

export const updateFeeHead = asyncHandler(async (req, res) => {
  const data = await feeService.updateFeeHead(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Fee head updated');
});

export const deleteFeeHead = asyncHandler(async (req, res) => {
  await feeService.deleteFeeHead(req.params.id);
  return ApiResponse.send(res, 200, null, 'Fee head deleted');
});

export const listFeeStructures = asyncHandler(async (req, res) => {
  const data = await feeService.listFeeStructures(req.query);
  return ApiResponse.send(res, 200, data, 'Fee structures retrieved');
});

export const upsertFeeStructure = asyncHandler(async (req, res) => {
  const data = await feeService.upsertFeeStructure(req.body);
  return ApiResponse.send(res, 200, data, 'Fee structure saved');
});

export const deleteFeeStructure = asyncHandler(async (req, res) => {
  await feeService.deleteFeeStructure(req.params.id);
  return ApiResponse.send(res, 200, null, 'Fee structure deleted');
});

export const generateInvoices = asyncHandler(async (req, res) => {
  const data = await feeService.generateInvoices(req.body, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Invoices generated');
});

export const listInvoices = asyncHandler(async (req, res) => {
  const { items, meta } = await feeService.listInvoices(req.query);
  return ApiResponse.send(res, 200, items, 'Invoices retrieved', meta);
});

export const collectPayment = asyncHandler(async (req, res) => {
  const data = await feeService.collectPayment(req.body, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Fee payment collected');
});

export const cancelPayment = asyncHandler(async (req, res) => {
  const data = await feeService.cancelPayment(
    req.params.id,
    req.body.cancelReason,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, 'Receipt cancelled');
});

export const listPayments = asyncHandler(async (req, res) => {
  const { items, meta } = await feeService.listPayments(req.query);
  return ApiResponse.send(res, 200, items, 'Payments retrieved', meta);
});

export const downloadReceipt = asyncHandler(async (req, res) => {
  const { buffer, receiptNo } = await feeService.getReceiptPdf(req.params.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="receipt-${receiptNo}.pdf"`
  );
  return res.send(buffer);
});

export const getStudentLedger = asyncHandler(async (req, res) => {
  const data = await feeService.getStudentLedger(req.params.studentId);
  return ApiResponse.send(res, 200, data, 'Student fee ledger retrieved');
});

export const listDefaulters = asyncHandler(async (req, res) => {
  const { items, meta } = await feeService.listDefaulters(req.query);
  return ApiResponse.send(res, 200, items, 'Defaulters list retrieved', meta);
});

export const getCollectionReports = asyncHandler(async (req, res) => {
  const data = await feeService.getCollectionReports(req.query);
  return ApiResponse.send(res, 200, data, 'Fee collection report retrieved');
});

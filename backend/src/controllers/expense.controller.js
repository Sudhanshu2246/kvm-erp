import * as expenseService from '../services/expense.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listExpenses = asyncHandler(async (req, res) => {
  const { items, meta } = await expenseService.listExpenses(req.query);
  return ApiResponse.send(res, 200, items, 'Expenses retrieved', meta);
});

export const createExpense = asyncHandler(async (req, res) => {
  const data = await expenseService.createExpense(req.body, req.user);
  return ApiResponse.send(res, 201, data, 'Expense recorded');
});

export const updateExpense = asyncHandler(async (req, res) => {
  const data = await expenseService.updateExpense(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Expense updated');
});

export const deleteExpense = asyncHandler(async (req, res) => {
  await expenseService.deleteExpense(req.params.id);
  return ApiResponse.send(res, 200, null, 'Expense deleted');
});

export const getAccountsSummary = asyncHandler(async (req, res) => {
  const data = await expenseService.getAccountsSummary(req.query);
  return ApiResponse.send(res, 200, data, 'Accounts summary retrieved');
});

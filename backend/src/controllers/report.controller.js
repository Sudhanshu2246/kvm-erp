import * as reportService from '../services/report.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSummary = asyncHandler(async (req, res) => {
  const data = await reportService.getReportsSummary(req.query, req.user);
  return ApiResponse.send(res, 200, data, 'Reports retrieved');
});

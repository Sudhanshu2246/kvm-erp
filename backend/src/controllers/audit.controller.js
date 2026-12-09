import { listAuditLogs } from '../services/audit.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAuditLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await listAuditLogs(req.query);
  return ApiResponse.send(res, 200, items, 'Audit logs retrieved', meta);
});

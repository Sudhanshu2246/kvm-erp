import * as settingService from '../services/setting.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await settingService.getSettingsMap();
  return ApiResponse.send(res, 200, settings, 'Settings retrieved');
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingService.updateSettings(
    req.body.settings,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, settings, 'Settings updated successfully');
});

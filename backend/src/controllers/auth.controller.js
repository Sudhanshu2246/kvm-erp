import { env } from '../config/env.js';
import * as authService from '../services/auth.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const REFRESH_COOKIE_NAME = 'kvm_refresh_token';

function getRefreshCookieOptions(rememberMe = true) {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    ...(rememberMe ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
  };
}

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body);
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getRefreshCookieOptions(req.body.rememberMe !== false)
  );
  return ApiResponse.send(
    res,
    200,
    { user, accessToken },
    'Signed in successfully'
  );
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  const { user, accessToken, refreshToken } =
    await authService.refreshSession(token);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions(true));
  return ApiResponse.send(
    res,
    200,
    { user, accessToken },
    'Session refreshed'
  );
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logout(token);
  res.clearCookie(REFRESH_COOKIE_NAME, {
    path: '/api/v1/auth',
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
  });
  return ApiResponse.send(res, 200, null, 'Signed out successfully');
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  return ApiResponse.send(res, 200, user, 'Current user retrieved');
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  return ApiResponse.send(res, 200, null, 'Password updated successfully');
});

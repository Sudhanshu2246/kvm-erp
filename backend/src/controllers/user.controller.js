import * as userService from '../services/user.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await userService.listUsers(req.query);
  return ApiResponse.send(res, 200, items, 'Users retrieved', meta);
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return ApiResponse.send(res, 200, user, 'User retrieved');
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body, req.user, req.ip);
  return ApiResponse.send(res, 201, user, 'User created successfully');
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user, req.ip);
  return ApiResponse.send(res, 200, user, 'User updated successfully');
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.setUserStatus(
    req.params.id,
    req.body.isActive,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, user, 'User status updated');
});

export const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user, req.ip);
  return ApiResponse.send(res, 200, null, 'User deleted successfully');
});

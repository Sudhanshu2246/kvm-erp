import * as taskService from '../services/task.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listMyTasks = asyncHandler(async (req, res) => {
  const data = await taskService.listMyTasks(req.query, req.user);
  return ApiResponse.send(res, 200, data, 'Tasks retrieved');
});

export const createTask = asyncHandler(async (req, res) => {
  const data = await taskService.createTask(req.body, req.user, req.ip);
  return ApiResponse.send(res, 201, data, 'Task created');
});

export const updateTask = asyncHandler(async (req, res) => {
  const data = await taskService.updateTask(req.params.id, req.body, req.user);
  return ApiResponse.send(res, 200, data, 'Task updated');
});

export const toggleTask = asyncHandler(async (req, res) => {
  const data = await taskService.toggleTask(
    req.params.id,
    req.body.isCompleted,
    req.user,
    req.ip
  );
  return ApiResponse.send(res, 200, data, 'Task status updated');
});

export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.params.id, req.user);
  return ApiResponse.send(res, 200, null, 'Task deleted');
});

export const getStaffTasksOverview = asyncHandler(async (req, res) => {
  const data = await taskService.getStaffTasksOverview(req.query);
  return ApiResponse.send(res, 200, data, 'Staff tasks overview retrieved');
});

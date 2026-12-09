import * as eventService from '../services/event.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listEvents = asyncHandler(async (req, res) => {
  const { items, meta } = await eventService.listEvents(req.query, req.user);
  return ApiResponse.send(res, 200, items, 'Events retrieved', meta);
});

export const createEvent = asyncHandler(async (req, res) => {
  const data = await eventService.createEvent(req.body, req.user);
  return ApiResponse.send(res, 201, data, 'Event created');
});

export const updateEvent = asyncHandler(async (req, res) => {
  const data = await eventService.updateEvent(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Event updated');
});

export const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  return ApiResponse.send(res, 200, null, 'Event deleted');
});

export const listNotices = asyncHandler(async (req, res) => {
  const { items, meta } = await eventService.listNotices(req.query, req.user);
  return ApiResponse.send(res, 200, items, 'Notices retrieved', meta);
});

export const createNotice = asyncHandler(async (req, res) => {
  const data = await eventService.createNotice(req.body, req.user);
  return ApiResponse.send(res, 201, data, 'Notice posted');
});

export const updateNotice = asyncHandler(async (req, res) => {
  const data = await eventService.updateNotice(req.params.id, req.body);
  return ApiResponse.send(res, 200, data, 'Notice updated');
});

export const deleteNotice = asyncHandler(async (req, res) => {
  await eventService.deleteNotice(req.params.id);
  return ApiResponse.send(res, 200, null, 'Notice deleted');
});

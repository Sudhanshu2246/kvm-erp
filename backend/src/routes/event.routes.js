import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import {
  createEventSchema,
  createNoticeSchema,
  updateEventSchema,
  updateNoticeSchema,
} from '../validations/event.validation.js';
import * as eventController from '../controllers/event.controller.js';

const router = Router();
router.use(authenticate);

// Events
router.get('/events', authorize(...ALL_ROLES), eventController.listEvents);
router.post(
  '/events',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createEventSchema }),
  eventController.createEvent
);
router.patch(
  '/events/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateEventSchema }),
  eventController.updateEvent
);
router.delete(
  '/events/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  eventController.deleteEvent
);

// Notices
router.get('/notices', authorize(...ALL_ROLES), eventController.listNotices);
router.post(
  '/notices',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createNoticeSchema }),
  eventController.createNotice
);
router.patch(
  '/notices/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateNoticeSchema }),
  eventController.updateNotice
);
router.delete(
  '/notices/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  eventController.deleteNotice
);

export default router;

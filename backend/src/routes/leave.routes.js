import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { uploadDocument } from '../middleware/upload.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import {
  createLeaveRequestSchema,
  createLeaveTypeSchema,
  reviewLeaveSchema,
  updateLeaveTypeSchema,
} from '../validations/leave.validation.js';
import * as leaveController from '../controllers/leave.controller.js';

const router = Router();
router.use(authenticate);

router.get('/types', authorize(...ALL_ROLES), leaveController.listLeaveTypes);
router.post(
  '/types',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createLeaveTypeSchema }),
  leaveController.createLeaveType
);
router.patch(
  '/types/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateLeaveTypeSchema }),
  leaveController.updateLeaveType
);

router.get('/balances', authorize(...ALL_ROLES), leaveController.getBalances);
router.get('/calendar', authorize(...ALL_ROLES), leaveController.getLeaveCalendar);

router.get('/', authorize(...ALL_ROLES), leaveController.listLeaveRequests);
router.post(
  '/',
  authorize(ROLES.TEACHER, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadDocument('documents').single('attachment'),
  validate({ body: createLeaveRequestSchema }),
  leaveController.createLeaveRequest
);
router.patch(
  '/:id/review',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: reviewLeaveSchema }),
  leaveController.reviewLeaveRequest
);
router.patch(
  '/:id/cancel',
  authorize(ROLES.TEACHER, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  leaveController.cancelLeaveRequest
);

export default router;

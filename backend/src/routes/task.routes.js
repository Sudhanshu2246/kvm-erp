import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';
import {
  createTaskSchema,
  toggleTaskSchema,
  updateTaskSchema,
} from '../validations/task.validation.js';
import * as taskController from '../controllers/task.controller.js';

const router = Router();
const STAFF_ROLES = [ROLES.MANAGER, ROLES.ACCOUNTANT, ROLES.TEACHER];

router.use(authenticate);

// Super Admin monitors all users' completed & pending tasks
router.get(
  '/staff-overview',
  authorize(ROLES.SUPER_ADMIN),
  taskController.getStaffTasksOverview
);

// Non-Super-Admin users define and track their own tasks
router.get('/', authorize(...STAFF_ROLES), taskController.listMyTasks);
router.post(
  '/',
  authorize(...STAFF_ROLES),
  validate({ body: createTaskSchema }),
  taskController.createTask
);
router.patch(
  '/:id',
  authorize(...STAFF_ROLES),
  validate({ body: updateTaskSchema }),
  taskController.updateTask
);
router.patch(
  '/:id/toggle',
  authorize(...STAFF_ROLES),
  validate({ body: toggleTaskSchema }),
  taskController.toggleTask
);
router.delete('/:id', authorize(...STAFF_ROLES), taskController.deleteTask);

export default router;

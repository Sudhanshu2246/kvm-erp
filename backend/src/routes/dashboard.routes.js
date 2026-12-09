import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { ROLES } from '../config/constants.js';
import * as dashboardController from '../controllers/dashboard.controller.js';

const router = Router();
router.use(authenticate);

router.get(
  '/admin',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  dashboardController.getAdminDashboard
);
router.get(
  '/accountant',
  authorize(ROLES.ACCOUNTANT, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  dashboardController.getAccountantDashboard
);
router.get(
  '/teacher',
  authorize(ROLES.TEACHER),
  dashboardController.getTeacherDashboard
);

export default router;

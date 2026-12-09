import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { ROLES } from '../config/constants.js';
import * as reportController from '../controllers/report.controller.js';

const router = Router();
router.use(authenticate);

router.get(
  '/summary',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  reportController.getSummary
);

export default router;

import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';
import { updateSettingsSchema } from '../validations/setting.validation.js';
import * as settingController from '../controllers/setting.controller.js';

const router = Router();

router.use(authenticate);
router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT, ROLES.TEACHER),
  settingController.getSettings
);
router.put(
  '/',
  authorize(ROLES.SUPER_ADMIN),
  validate({ body: updateSettingsSchema }),
  settingController.updateSettings
);

export default router;

import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';
import {
  createUserSchema,
  toggleStatusSchema,
  updateUserSchema,
} from '../validations/user.validation.js';
import * as userController from '../controllers/user.controller.js';

const router = Router();

router.use(authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER));

router.get('/', userController.listUsers);
router.get('/:id', userController.getUser);
router.post('/', validate({ body: createUserSchema }), userController.createUser);
router.patch('/:id', validate({ body: updateUserSchema }), userController.updateUser);
router.patch(
  '/:id/status',
  validate({ body: toggleStatusSchema }),
  userController.toggleUserStatus
);
router.delete('/:id', userController.deleteUser);

export default router;

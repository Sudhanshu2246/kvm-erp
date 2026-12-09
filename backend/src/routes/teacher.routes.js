import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { uploadPhoto } from '../middleware/upload.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import {
  assignClassSchema,
  assignSubjectsSchema,
  createTeacherSchema,
  updateTeacherSchema,
} from '../validations/teacher.validation.js';
import * as teacherController from '../controllers/teacher.controller.js';

const router = Router();
router.use(authenticate);

router.get('/me', authorize(ROLES.TEACHER), teacherController.getMyProfile);
router.get(
  '/summary',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  teacherController.getTeacherSummary
);
router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  teacherController.listTeachers
);
router.get('/:id', authorize(...ALL_ROLES), teacherController.getTeacher);

router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadPhoto('teachers').single('photo'),
  validate({ body: createTeacherSchema }),
  teacherController.createTeacher
);
router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadPhoto('teachers').single('photo'),
  validate({ body: updateTeacherSchema }),
  teacherController.updateTeacher
);
router.put(
  '/:id/subjects',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: assignSubjectsSchema }),
  teacherController.setSubjects
);
router.post(
  '/:id/assignments',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: assignClassSchema }),
  teacherController.addAssignment
);
router.delete(
  '/:id/assignments/:assignmentId',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  teacherController.removeAssignment
);
router.delete(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  teacherController.deleteTeacher
);

export default router;

import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  uploadDocument,
  uploadPhoto,
  uploadSpreadsheet,
} from '../middleware/upload.js';
import { ROLES } from '../config/constants.js';
import {
  createStudentSchema,
  promoteStudentsSchema,
  updateStudentSchema,
} from '../validations/student.validation.js';
import * as studentController from '../controllers/student.controller.js';

const router = Router();
router.use(authenticate);

router.get(
  '/summary',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  studentController.getStudentSummary
);
router.get(
  '/export',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  studentController.exportStudents
);
router.post(
  '/import',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadSpreadsheet.single('file'),
  studentController.importStudents
);
router.post(
  '/promote',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: promoteStudentsSchema }),
  studentController.promoteStudents
);

router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  studentController.listStudents
);
router.get(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  studentController.getStudent
);
router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadPhoto('students').single('photo'),
  validate({ body: createStudentSchema }),
  studentController.createStudent
);
router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadPhoto('students').single('photo'),
  validate({ body: updateStudentSchema }),
  studentController.updateStudent
);
router.delete(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  studentController.deleteStudent
);

router.post(
  '/:id/documents',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  uploadDocument('documents').single('file'),
  studentController.uploadDocument
);
router.delete(
  '/:id/documents/:docId',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  studentController.deleteDocument
);

export default router;

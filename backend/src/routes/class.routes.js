import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import {
  createAcademicYearSchema,
  createClassSchema,
  createSectionSchema,
  createSubjectSchema,
  updateAcademicYearSchema,
  updateClassSchema,
  updateSubjectSchema,
} from '../validations/class.validation.js';
import * as classController from '../controllers/class.controller.js';

const router = Router();
router.use(authenticate);

// Academic years
router.get('/academic-years', authorize(...ALL_ROLES), classController.listAcademicYears);
router.post(
  '/academic-years',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createAcademicYearSchema }),
  classController.createAcademicYear
);
router.patch(
  '/academic-years/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateAcademicYearSchema }),
  classController.updateAcademicYear
);
router.delete(
  '/academic-years/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  classController.deleteAcademicYear
);

// Subjects
router.get('/subjects', authorize(...ALL_ROLES), classController.listSubjects);
router.post(
  '/subjects',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createSubjectSchema }),
  classController.createSubject
);
router.patch(
  '/subjects/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateSubjectSchema }),
  classController.updateSubject
);
router.delete(
  '/subjects/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  classController.deleteSubject
);

// Classes & Sections
router.get('/classes', authorize(...ALL_ROLES), classController.listClasses);
router.post(
  '/classes',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createClassSchema }),
  classController.createClass
);
router.patch(
  '/classes/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateClassSchema }),
  classController.updateClass
);
router.delete(
  '/classes/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  classController.deleteClass
);

router.post(
  '/classes/:classId/sections',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createSectionSchema }),
  classController.createSection
);
router.patch(
  '/classes/sections/:sectionId',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createSectionSchema }),
  classController.updateSection
);
router.delete(
  '/classes/sections/:sectionId',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  classController.deleteSection
);

export default router;

import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import {
  assignSubstituteSchema,
  createPeriodSchema,
  updatePeriodSchema,
  updateTimetableEntrySchema,
  upsertTimetableEntrySchema,
} from '../validations/timetable.validation.js';
import * as timetableController from '../controllers/timetable.controller.js';

const router = Router();
router.use(authenticate);

// Periods
router.get('/periods', authorize(...ALL_ROLES), timetableController.listPeriods);
router.post(
  '/periods',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: createPeriodSchema }),
  timetableController.createPeriod
);
router.patch(
  '/periods/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updatePeriodSchema }),
  timetableController.updatePeriod
);
router.delete(
  '/periods/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  timetableController.deletePeriod
);

// Views & PDF
router.get('/my-schedule', authorize(ROLES.TEACHER), timetableController.getMySchedule);
router.get('/export/pdf', authorize(...ALL_ROLES), timetableController.exportPdf);
router.get(
  '/class/:classId/:sectionId',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT),
  timetableController.getClassTimetable
);
router.get(
  '/teacher/:teacherId',
  authorize(...ALL_ROLES),
  timetableController.getTeacherTimetable
);

// Entries & substitutes
router.post(
  '/entries',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: upsertTimetableEntrySchema }),
  timetableController.createEntry
);
router.patch(
  '/entries/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: updateTimetableEntrySchema }),
  timetableController.updateEntry
);
router.delete(
  '/entries/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  timetableController.deleteEntry
);
router.post(
  '/substitutes',
  authorize(ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate({ body: assignSubstituteSchema }),
  timetableController.assignSubstitute
);

export default router;

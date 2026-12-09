import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ALL_ROLES, ROLES } from '../config/constants.js';
import {
  createSalaryStructureSchema,
  generatePayrollSchema,
  markSalaryPaidSchema,
} from '../validations/salary.validation.js';
import * as salaryController from '../controllers/salary.controller.js';

const router = Router();
const PAYROLL_ROLES = [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT];

router.use(authenticate);

router.get('/my-payslips', authorize(ROLES.TEACHER), salaryController.getMyPayslips);
router.get('/payments/:id/payslip', authorize(...ALL_ROLES), salaryController.downloadPayslip);

router.get('/structures', authorize(...PAYROLL_ROLES), salaryController.listStructures);
router.post(
  '/structures',
  authorize(...PAYROLL_ROLES),
  validate({ body: createSalaryStructureSchema }),
  salaryController.createStructure
);
router.post(
  '/generate',
  authorize(...PAYROLL_ROLES),
  validate({ body: generatePayrollSchema }),
  salaryController.generatePayroll
);
router.get('/payments', authorize(...PAYROLL_ROLES), salaryController.listPayments);
router.post(
  '/payments/:id/pay',
  authorize(...PAYROLL_ROLES),
  validate({ body: markSalaryPaidSchema }),
  salaryController.markPaid
);
router.get('/summary', authorize(...PAYROLL_ROLES), salaryController.getSummary);

export default router;

import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';
import {
  createExpenseSchema,
  updateExpenseSchema,
} from '../validations/expense.validation.js';
import * as expenseController from '../controllers/expense.controller.js';

const router = Router();
const ACCOUNT_ROLES = [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT];

router.use(authenticate, authorize(...ACCOUNT_ROLES));

router.get('/accounts-summary', expenseController.getAccountsSummary);
router.get('/', expenseController.listExpenses);
router.post(
  '/',
  validate({ body: createExpenseSchema }),
  expenseController.createExpense
);
router.patch(
  '/:id',
  validate({ body: updateExpenseSchema }),
  expenseController.updateExpense
);
router.delete('/:id', expenseController.deleteExpense);

export default router;

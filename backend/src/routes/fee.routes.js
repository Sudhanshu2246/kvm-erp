import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../config/constants.js';
import {
  cancelPaymentSchema,
  collectPaymentSchema,
  createFeeHeadSchema,
  generateInvoicesSchema,
  updateFeeHeadSchema,
  upsertFeeStructureSchema,
} from '../validations/fee.validation.js';
import * as feeController from '../controllers/fee.controller.js';

const router = Router();
const FEE_ROLES = [ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.ACCOUNTANT];

router.use(authenticate, authorize(...FEE_ROLES));

// Fee heads
router.get('/heads', feeController.listFeeHeads);
router.post(
  '/heads',
  validate({ body: createFeeHeadSchema }),
  feeController.createFeeHead
);
router.patch(
  '/heads/:id',
  validate({ body: updateFeeHeadSchema }),
  feeController.updateFeeHead
);
router.delete('/heads/:id', feeController.deleteFeeHead);

// Fee structures
router.get('/structures', feeController.listFeeStructures);
router.post(
  '/structures',
  validate({ body: upsertFeeStructureSchema }),
  feeController.upsertFeeStructure
);
router.delete('/structures/:id', feeController.deleteFeeStructure);

// Invoices
router.get('/invoices', feeController.listInvoices);
router.post(
  '/invoices/generate',
  validate({ body: generateInvoicesSchema }),
  feeController.generateInvoices
);

// Payments & receipts
router.get('/payments', feeController.listPayments);
router.post(
  '/payments',
  validate({ body: collectPaymentSchema }),
  feeController.collectPayment
);
router.post(
  '/payments/:id/cancel',
  validate({ body: cancelPaymentSchema }),
  feeController.cancelPayment
);
router.get('/payments/:id/receipt', feeController.downloadReceipt);

// Ledger, defaulters, reports
router.get('/students/:studentId/ledger', feeController.getStudentLedger);
router.get('/defaulters', feeController.listDefaulters);
router.get('/reports', feeController.getCollectionReports);

export default router;

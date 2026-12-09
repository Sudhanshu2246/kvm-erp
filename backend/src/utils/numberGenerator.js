import dayjs from 'dayjs';

/**
 * Extract numeric sequence suffix from an identifier and increment it.
 * @param {string|null} lastCode
 * @returns {number}
 */
function extractNextSequence(lastCode) {
  if (!lastCode) return 1;
  const parts = lastCode.split('-');
  const tail = Number.parseInt(parts[parts.length - 1], 10);
  return Number.isNaN(tail) ? 1 : tail + 1;
}

/**
 * Generate next receipt number: KVM-R-{YEAR}-{000001}.
 * @param {import('@prisma/client').PrismaClient} tx
 * @param {string} [prefix='KVM-R']
 * @returns {Promise<string>}
 */
export async function generateReceiptNo(tx, prefix = 'KVM-R') {
  const year = dayjs().format('YYYY');
  const codePrefix = `${prefix}-${year}-`;
  const latest = await tx.feePayment.findFirst({
    where: { receiptNo: { startsWith: codePrefix } },
    orderBy: { receiptNo: 'desc' },
    select: { receiptNo: true },
  });
  const nextSeq = extractNextSequence(latest?.receiptNo);
  return `${codePrefix}${String(nextSeq).padStart(6, '0')}`;
}

/**
 * Generate next payslip number: KVM-P-{YEAR}{MM}-{000001}.
 * @param {import('@prisma/client').PrismaClient} tx
 * @param {number} month
 * @param {number} year
 * @param {string} [prefix='KVM-P']
 * @returns {Promise<string>}
 */
export async function generatePayslipNo(tx, month, year, prefix = 'KVM-P') {
  const mm = String(month).padStart(2, '0');
  const codePrefix = `${prefix}-${year}${mm}-`;
  const latest = await tx.salaryPayment.findFirst({
    where: { payslipNo: { startsWith: codePrefix } },
    orderBy: { payslipNo: 'desc' },
    select: { payslipNo: true },
  });
  const nextSeq = extractNextSequence(latest?.payslipNo);
  return `${codePrefix}${String(nextSeq).padStart(6, '0')}`;
}

/**
 * Generate next admission number: KVM-{YEAR}-{0001}.
 * @param {import('@prisma/client').PrismaClient} tx
 * @param {string} [prefix='KVM']
 * @returns {Promise<string>}
 */
export async function generateAdmissionNo(tx, prefix = 'KVM') {
  const year = dayjs().format('YYYY');
  const codePrefix = `${prefix}-${year}-`;
  const latest = await tx.student.findFirst({
    where: { admissionNo: { startsWith: codePrefix } },
    orderBy: { admissionNo: 'desc' },
    select: { admissionNo: true },
  });
  const nextSeq = extractNextSequence(latest?.admissionNo);
  return `${codePrefix}${String(nextSeq).padStart(4, '0')}`;
}

/**
 * Generate next employee ID: KVM-E-{YEAR}-{0001}.
 * @param {import('@prisma/client').PrismaClient} tx
 * @returns {Promise<string>}
 */
export async function generateEmployeeId(tx) {
  const year = dayjs().format('YYYY');
  const codePrefix = `KVM-E-${year}-`;
  const latest = await tx.teacher.findFirst({
    where: { employeeId: { startsWith: codePrefix } },
    orderBy: { employeeId: 'desc' },
    select: { employeeId: true },
  });
  const nextSeq = extractNextSequence(latest?.employeeId);
  return `${codePrefix}${String(nextSeq).padStart(4, '0')}`;
}

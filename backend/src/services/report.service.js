import { ROLES } from '../config/constants.js';
import { getCollectionReports } from './fee.service.js';
import { getSalarySummary } from './salary.service.js';
import { getAccountsSummary } from './expense.service.js';
import { getStudentSummary } from './student.service.js';
import { getTeacherSummary } from './teacher.service.js';

/**
 * Consolidated reports summary respecting role permissions (Accountant gets financial only).
 * @param {object} query
 * @param {object} actor
 * @returns {Promise<object>}
 */
export async function getReportsSummary(query, actor) {
  const [feeReport, salaryReport, accountsReport] = await Promise.all([
    getCollectionReports(query),
    getSalarySummary(query),
    getAccountsSummary(query),
  ]);

  if (actor.role === ROLES.ACCOUNTANT) {
    return {
      financial: {
        feeReport,
        salaryReport,
        accountsReport,
      },
      operational: null,
    };
  }

  const [studentSummary, teacherSummary] = await Promise.all([
    getStudentSummary(),
    getTeacherSummary(),
  ]);

  return {
    financial: {
      feeReport,
      salaryReport,
      accountsReport,
    },
    operational: {
      studentSummary,
      teacherSummary,
    },
  };
}

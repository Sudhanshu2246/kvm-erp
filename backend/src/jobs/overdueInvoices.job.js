import { syncOverdueInvoices } from '../services/fee.service.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Start a lightweight interval job to mark past-due invoices as OVERDUE.
 * @returns {NodeJS.Timeout}
 */
export function startOverdueInvoicesJob() {
  const run = async () => {
    try {
      const updated = await syncOverdueInvoices();
      if (updated > 0) {
        console.log(`[Job] Marked ${updated} invoice(s) as OVERDUE`);
      }
    } catch (err) {
      console.error('[Job] Failed to sync overdue invoices:', err.message);
    }
  };

  // Run shortly after startup and then daily
  const initialTimer = setTimeout(run, 10000);
  initialTimer.unref?.();

  const interval = setInterval(run, ONE_DAY_MS);
  interval.unref?.();
  return interval;
}

/**
 * Standalone Brevo email service verification & smoke-test script.
 *
 * Usage:
 *   npm run test:email
 *   node scripts/test-email.js --to recipient@example.com
 *   node scripts/test-email.js --to recipient@example.com --from verified@yourdomain.com
 */
import '../src/config/env.js';
import {
  sendTransactionalEmail,
  verifyEmailConnection,
} from '../src/services/email.service.js';

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return '';
}

async function main() {
  console.log('--- Kamla Vidya Mandir ERP · Brevo Email Service Test ---');

  const status = await verifyEmailConnection();
  console.log('1. Brevo API connection: OK');
  console.log('   Account email:', status.account.email);
  console.log('   Company:', status.account.companyName || '(not set)');
  console.log(
    '   Plan(s):',
    JSON.stringify(status.account.plan || [], null, 2)
  );
  console.log('   Configured BREVO_SENDER_EMAIL:', status.configuredSender.email || '(missing)');
  console.log('   Verified Brevo senders:', JSON.stringify(status.verifiedSenders, null, 2));
  console.log('   Brevo contact lists:', JSON.stringify(status.contactLists, null, 2));

  const missing = [];
  if (!status.configuredSender.email) {
    missing.push('BREVO_SENDER_EMAIL is empty in backend/.env');
  }
  if (!status.verifiedSenders.some((s) => s.active)) {
    missing.push('No active verified sender found in Brevo (Senders, Domains & Dedicated IPs)');
  }
  if (status.contactLists.length === 0) {
    missing.push('No Brevo contact lists found (needed only if sending bulk Email Campaigns)');
  }

  if (missing.length > 0) {
    console.log('\n[Missing / Action Needed]');
    missing.forEach((m) => console.log(' -', m));
  }

  const toEmail = getArg('--to') || process.env.TEST_EMAIL_TO || '';
  const fromEmail =
    getArg('--from') ||
    status.configuredSender.email ||
    status.verifiedSenders.find((s) => s.active)?.email ||
    '';

  if (!toEmail) {
    console.log(
      '\nSkipping live send test (pass `--to recipient@example.com` or set `TEST_EMAIL_TO` in .env to send a test email).'
    );
    return;
  }

  if (!fromEmail) {
    console.error('\nCannot send test email: no sender email configured or verified.');
    process.exitCode = 1;
    return;
  }

  console.log(`\n2. Sending test transactional email from ${fromEmail} to ${toEmail}...`);
  const sent = await sendTransactionalEmail({
    sender: { name: 'Kamla Vidya Mandir ERP', email: fromEmail },
    to: [{ email: toEmail }],
    subject: 'Kamla Vidya Mandir ERP — Brevo Connection Verified',
    htmlContent: `
      <div style="font-family: Arial, sans-serif; color: #2a2520; padding: 16px;">
        <h2 style="color: #2f6b4f;">Kamla Vidya Mandir School ERP</h2>
        <p>Your Brevo (Sendinblue) transactional email integration is working properly.</p>
        <p style="font-size: 12px; color: #6f6254;">Sent at ${new Date().toISOString()}</p>
      </div>
    `,
    textContent: 'Kamla Vidya Mandir School ERP: Brevo email integration verified.',
  });

  console.log('   Test email sent! Response:', JSON.stringify(sent));
}

main().catch((err) => {
  console.error('\nEmail service test failed:', err.message);
  process.exit(1);
});

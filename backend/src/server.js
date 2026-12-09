import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/database.js';
import { startOverdueInvoicesJob } from './jobs/overdueInvoices.job.js';

const server = app.listen(env.port, () => {
  console.log(
    `Kamla Vidya Mandir ERP API running on port ${env.port} (${env.nodeEnv})`
  );
  startOverdueInvoicesJob();
});

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

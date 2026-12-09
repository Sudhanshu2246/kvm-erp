import { jest } from '@jest/globals';
import { env } from '../src/config/env.js';
import {
  createEmailCampaign,
  sendTransactionalEmail,
  verifyEmailConnection,
} from '../src/services/email.service.js';

describe('Brevo Email Service Unit Tests', () => {
  const originalKey = env.brevo.apiKey;
  const originalSender = env.brevo.senderEmail;

  afterEach(() => {
    env.brevo.apiKey = originalKey;
    env.brevo.senderEmail = originalSender;
    jest.restoreAllMocks();
  });

  test('verifyEmailConnection throws 500 when BREVO_API_KEY is missing', async () => {
    env.brevo.apiKey = '';
    await expect(verifyEmailConnection()).rejects.toMatchObject({
      statusCode: 500,
      message: expect.stringMatching(/BREVO_API_KEY/i),
    });
  });

  test('sendTransactionalEmail throws 400 when recipient email is missing', async () => {
    env.brevo.apiKey = 'test-key';
    env.brevo.senderEmail = 'noreply@kamlavidyamandir.local';
    await expect(
      sendTransactionalEmail({
        to: [],
        subject: 'Hello',
        htmlContent: '<p>Hi</p>',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/recipient/i),
    });
  });

  test('sendTransactionalEmail throws 400 when BREVO_SENDER_EMAIL and sender override are missing', async () => {
    env.brevo.apiKey = 'test-key';
    env.brevo.senderEmail = '';
    await expect(
      sendTransactionalEmail({
        to: 'teacher@kamlavidyamandir.local',
        subject: 'Welcome',
        htmlContent: '<p>Welcome</p>',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/Sender email is missing/i),
    });
  });

  test('createEmailCampaign throws 400 when listIds are missing', async () => {
    env.brevo.apiKey = 'test-key';
    env.brevo.senderEmail = 'noreply@kamlavidyamandir.local';
    await expect(
      createEmailCampaign({
        name: 'Notice',
        subject: 'School Circular',
        htmlContent: '<p>Circular</p>',
        listIds: [],
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/listId/i),
    });
  });
});

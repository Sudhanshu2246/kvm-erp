import { env } from '../config/env.js';
import { getBrevoClient } from '../config/email.js';
import { ApiError } from '../utils/ApiError.js';

function assertBrevoConfigured() {
  if (!env.brevo.apiKey) {
    throw new ApiError(
      500,
      'Brevo email service is not configured (missing BREVO_API_KEY in .env)'
    );
  }
}

function resolveSender(overrideSender) {
  const email = overrideSender?.email || env.brevo.senderEmail;
  const name = overrideSender?.name || env.brevo.senderName || 'Kamla Vidya Mandir';
  if (!email) {
    throw new ApiError(
      400,
      'Sender email is missing. Set BREVO_SENDER_EMAIL in .env to a verified Brevo sender address.'
    );
  }
  return { name, email };
}

function formatBrevoError(err, fallbackMessage) {
  const body = err?.response?.body || err?.response?.text;
  if (body && typeof body === 'object' && body.message) {
    return `${fallbackMessage}: ${body.message}`;
  }
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      if (parsed?.message) return `${fallbackMessage}: ${parsed.message}`;
    } catch {
      // ignore non-JSON body
    }
  }
  return err?.message ? `${fallbackMessage}: ${err.message}` : fallbackMessage;
}

/**
 * Verify Brevo API key connection and inspect account credits, verified senders, and contact lists.
 * @returns {Promise<object>}
 */
export async function verifyEmailConnection() {
  assertBrevoConfigured();
  const { accountApi, sendersApi, contactsApi } = getBrevoClient();

  try {
    const [account, sendersRes, listsRes] = await Promise.all([
      accountApi.getAccount(),
      sendersApi.getSenders().catch(() => ({ senders: [] })),
      contactsApi.getLists({ limit: 20, offset: 0 }).catch(() => ({ lists: [] })),
    ]);

    const verifiedSenders = (sendersRes?.senders || []).map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      active: Boolean(s.active),
    }));

    const contactLists = (listsRes?.lists || []).map((l) => ({
      id: l.id,
      name: l.name,
      totalSubscribers: l.totalSubscribers ?? 0,
    }));

    return {
      connected: true,
      account: {
        email: account?.email || null,
        firstName: account?.firstName || null,
        lastName: account?.lastName || null,
        companyName: account?.companyName || null,
        plan: account?.plan || [],
      },
      configuredSender: {
        name: env.brevo.senderName,
        email: env.brevo.senderEmail || null,
      },
      verifiedSenders,
      contactLists,
    };
  } catch (err) {
    throw new ApiError(
      502,
      formatBrevoError(err, 'Failed to connect to Brevo Email API')
    );
  }
}

/**
 * Send a transactional email via Brevo (`POST /v3/smtp/email`).
 * Supports single/multiple recipients, attachments (base64), CC, BCC, and Reply-To.
 * @param {{
 *   to: Array<{ email: string, name?: string }> | { email: string, name?: string } | string,
 *   subject: string,
 *   htmlContent?: string,
 *   textContent?: string,
 *   sender?: { name?: string, email: string },
 *   replyTo?: { name?: string, email: string },
 *   cc?: Array<{ email: string, name?: string }>,
 *   bcc?: Array<{ email: string, name?: string }>,
 *   attachments?: Array<{ name: string, content: string }>,
 *   params?: Record<string, unknown>,
 * }} payload
 * @returns {Promise<object>}
 */
export async function sendTransactionalEmail(payload) {
  assertBrevoConfigured();
  const { sdk, transactionalEmailsApi } = getBrevoClient();

  const recipients = Array.isArray(payload.to)
    ? payload.to
    : typeof payload.to === 'string'
      ? [{ email: payload.to }]
      : [payload.to];

  if (!recipients.length || !recipients[0]?.email) {
    throw new ApiError(400, 'At least one recipient email is required');
  }
  if (!payload.subject) {
    throw new ApiError(400, 'Email subject is required');
  }
  if (!payload.htmlContent && !payload.textContent) {
    throw new ApiError(400, 'Either htmlContent or textContent is required');
  }

  const sendSmtpEmail = new sdk.SendSmtpEmail();
  sendSmtpEmail.sender = resolveSender(payload.sender);
  sendSmtpEmail.to = recipients;
  sendSmtpEmail.subject = payload.subject;
  if (payload.htmlContent) sendSmtpEmail.htmlContent = payload.htmlContent;
  if (payload.textContent) sendSmtpEmail.textContent = payload.textContent;
  if (payload.replyTo) sendSmtpEmail.replyTo = payload.replyTo;
  if (payload.cc?.length) sendSmtpEmail.cc = payload.cc;
  if (payload.bcc?.length) sendSmtpEmail.bcc = payload.bcc;
  if (payload.attachments?.length) sendSmtpEmail.attachment = payload.attachments;
  if (payload.params) sendSmtpEmail.params = payload.params;

  try {
    const result = await transactionalEmailsApi.sendTransacEmail(sendSmtpEmail);
    return {
      messageId: result?.messageId || null,
      to: recipients,
      subject: payload.subject,
    };
  } catch (err) {
    throw new ApiError(
      502,
      formatBrevoError(err, 'Failed to send transactional email via Brevo')
    );
  }
}

/**
 * Create an email campaign via Brevo (`POST /v3/emailCampaigns`), matching the EmailCampaignsApi flow.
 * @param {{
 *   name: string,
 *   subject: string,
 *   htmlContent: string,
 *   listIds: number[],
 *   sender?: { name?: string, email: string },
 *   scheduledAt?: string,
 *   type?: 'classic' | 'trigger',
 * }} payload
 * @returns {Promise<object>}
 */
export async function createEmailCampaign(payload) {
  assertBrevoConfigured();
  const { sdk, emailCampaignsApi } = getBrevoClient();

  if (!payload.listIds?.length) {
    throw new ApiError(400, 'At least one Brevo listId is required for a campaign');
  }

  const emailCampaigns = new sdk.CreateEmailCampaign();
  emailCampaigns.name = payload.name;
  emailCampaigns.subject = payload.subject;
  emailCampaigns.sender = resolveSender(payload.sender);
  emailCampaigns.type = payload.type || 'classic';
  emailCampaigns.htmlContent = payload.htmlContent;
  emailCampaigns.recipients = { listIds: payload.listIds };
  if (payload.scheduledAt) {
    emailCampaigns.scheduledAt = payload.scheduledAt;
  }

  try {
    const result = await emailCampaignsApi.createEmailCampaign(emailCampaigns);
    return {
      campaignId: result?.id || null,
      name: payload.name,
      subject: payload.subject,
    };
  } catch (err) {
    throw new ApiError(
      502,
      formatBrevoError(err, 'Failed to create Brevo email campaign')
    );
  }
}

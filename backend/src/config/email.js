import { createRequire } from 'node:module';
import { env } from './env.js';

const require = createRequire(import.meta.url);
const SibApiV3Sdk = require('sib-api-v3-sdk');

const defaultClient = SibApiV3Sdk.ApiClient.instance;

/**
 * Configure and return the singleton Brevo (sib-api-v3-sdk) client and API instances.
 * Reads `env.brevo.apiKey` at call time so dotenv / runtime overrides apply cleanly.
 */
export function getBrevoClient() {
  defaultClient.basePath = 'https://api.brevo.com/v3';
  const apiKeyAuth = defaultClient.authentications['api-key'];
  apiKeyAuth.apiKey = env.brevo.apiKey;

  return {
    sdk: SibApiV3Sdk,
    client: defaultClient,
    accountApi: new SibApiV3Sdk.AccountApi(),
    sendersApi: new SibApiV3Sdk.SendersApi(),
    contactsApi: new SibApiV3Sdk.ContactsApi(),
    transactionalEmailsApi: new SibApiV3Sdk.TransactionalEmailsApi(),
    emailCampaignsApi: new SibApiV3Sdk.EmailCampaignsApi(),
  };
}

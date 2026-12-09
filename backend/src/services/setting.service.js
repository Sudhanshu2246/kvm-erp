import { prisma } from '../config/database.js';
import { SCHOOL_DEFAULTS } from '../config/constants.js';
import { recordAudit } from './audit.service.js';

/**
 * Retrieve all school settings merged with defaults.
 * @returns {Promise<Record<string, string>>}
 */
export async function getSettingsMap() {
  const rows = await prisma.setting.findMany();
  const map = { ...SCHOOL_DEFAULTS };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

/**
 * Update multiple settings keys inside a transaction.
 * @param {Record<string, string>} settingsObj
 * @param {object} actor
 * @param {string} [ip]
 * @returns {Promise<Record<string, string>>}
 */
export async function updateSettings(settingsObj, actor, ip) {
  const before = await getSettingsMap();
  await prisma.$transaction(async (tx) => {
    for (const [key, value] of Object.entries(settingsObj)) {
      await tx.setting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }
    await recordAudit(tx, {
      userId: actor.id,
      action: 'UPDATE',
      entity: 'Setting',
      entityId: 'school-settings',
      before,
      after: { ...before, ...settingsObj },
      ip,
    });
  });
  return getSettingsMap();
}

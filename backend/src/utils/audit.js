import { AuditLog } from '../models.js';
export async function audit(actor, action, entityType, entityId, details = '') {
  await AuditLog.create({ actor, action, entityType, entityId: String(entityId || ''), details });
}

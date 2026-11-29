import { GENESIS_HASH, INITIAL_AUDIT_EVENTS_BLUEPRINT } from '../data/seedData';
import { createChainedAuditEntry } from './crypto';

export const STORAGE_KEY = 'verioffer_platform_state_v1';

/**
 * Safely load persisted platform state from localStorage.
 *
 * @returns {object|null} Parsed state object or null if absent/corrupt.
 */
export function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.offers) || !Array.isArray(parsed.auditTrail)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Persist non-secret VeriOffer state to localStorage safely.
 *
 * @param {object} snapshot - Serializable state snapshot (never includes AI API keys).
 */
export function savePlatformState(snapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota exceptions cleanly
  }
}

/**
 * Construct the initial cryptographically chained SHA-256 audit trail.
 *
 * @returns {Promise<Array<object>>} Ordered array of chained audit entries.
 */
export async function buildInitialAuditTrail() {
  const entries = [];
  let prevHash = GENESIS_HASH;
  for (const item of INITIAL_AUDIT_EVENTS_BLUEPRINT) {
    const entry = await createChainedAuditEntry({
      previousHash: prevHash,
      actorRole: item.actorRole,
      actorName: item.actorName,
      action: item.action,
      targetId: item.targetId,
      details: item.details,
      timestamp: item.timestamp
    });
    prevHash = entry.currentHash;
    entries.push(entry);
  }
  return entries;
}

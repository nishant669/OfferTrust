/**
 * Cryptographic utilities using the browser/Node Web Crypto API (SHA-256)
 * for document fingerprinting, unique Offer ID generation, and immutable
 * chained audit trail verification.
 */

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Compute a deterministic lowercase hexadecimal SHA-256 digest.
 * Uses `globalThis.crypto.subtle` in browsers and Vitest (Node webcrypto).
 *
 * @param {string} input - UTF-8 string to hash.
 * @returns {Promise<string>} 64-character lowercase hex SHA-256 hash.
 */
export async function sha256Hex(input) {
  const text = String(input ?? '');
  const encoder = new TextEncoder();
  const data = encoder.encode(text);

  if (globalThis.crypto?.subtle?.digest) {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  throw new Error('Web Crypto API (crypto.subtle.digest) is unavailable in this runtime.');
}

/**
 * Generate a canonical SHA-256 fingerprint for an offer record and document text.
 *
 * @param {object} offer - Normalized offer attributes.
 * @returns {Promise<string>} 64-character SHA-256 hex digest.
 */
export async function generateOfferHash(offer) {
  const canonical = JSON.stringify({
    offerId: String(offer?.offerId || '').trim().toUpperCase(),
    candidateEmail: String(offer?.candidateEmail || '').trim().toLowerCase(),
    company: String(offer?.company || '').trim().toLowerCase(),
    role: String(offer?.role || '').trim().toLowerCase(),
    totalCtc: Number(offer?.totalCtc || 0),
    fixedPay: Number(offer?.fixedPay || 0),
    variablePay: Number(offer?.variablePay || 0),
    joiningDate: String(offer?.joiningDate || '').trim(),
    hrEmail: String(offer?.hrEmail || '').trim().toLowerCase(),
    documentFingerprint: String(offer?.documentText || offer?.rawText || '').trim()
  });
  return sha256Hex(canonical);
}

/**
 * Generate a unique Offer ID in the format VO-2026-XXXX.
 *
 * @param {string[]} [existingIds=[]] - Existing offer IDs to avoid collisions.
 * @returns {string} Unique Offer ID.
 */
export function generateUniqueOfferId(existingIds = []) {
  const used = new Set((existingIds || []).map((id) => String(id).toUpperCase()));
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let suffix = '';
    const bytes = new Uint8Array(4);
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 4; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    for (let i = 0; i < 4; i += 1) {
      suffix += ALPHANUMERIC[bytes[i] % ALPHANUMERIC.length];
    }
    const candidate = `VO-2026-${suffix}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  return `VO-2026-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

/**
 * Build a cryptographically chained SHA-256 audit trail entry.
 *
 * @param {object} params - Audit entry metadata.
 * @param {string} params.previousHash - Previous block's SHA-256 hash (or GENESIS hash).
 * @param {string} params.actorRole - Role executing the action.
 * @param {string} params.actorName - Human-readable actor name.
 * @param {string} params.action - Action verb / type.
 * @param {string} params.targetId - Offer ID, Report ID, or entity ID.
 * @param {string} params.details - Summary of what occurred.
 * @param {string} [params.timestamp] - ISO-8601 timestamp.
 * @returns {Promise<object>} Complete chained audit entry with `currentHash`.
 */
export async function createChainedAuditEntry({
  previousHash,
  actorRole,
  actorName,
  action,
  targetId,
  details,
  timestamp
}) {
  const ts = timestamp || new Date().toISOString();
  const payload = JSON.stringify({
    previousHash: String(previousHash || ''),
    timestamp: ts,
    actorRole: String(actorRole || ''),
    actorName: String(actorName || ''),
    action: String(action || ''),
    targetId: String(targetId || ''),
    details: String(details || '')
  });
  const currentHash = await sha256Hex(payload);
  return {
    id: `AUD-${currentHash.slice(0, 8).toUpperCase()}`,
    timestamp: ts,
    actorRole,
    actorName,
    action,
    targetId,
    details,
    previousHash,
    currentHash
  };
}

/**
 * Verify the cryptographic integrity of the entire SHA-256 audit chain.
 *
 * @param {Array<object>} auditTrail - Chronological array of audit entries.
 * @returns {Promise<{valid: boolean, checkedCount: number, brokenIndex: number, reason: string}>}
 */
export async function verifyAuditChain(auditTrail) {
  if (!Array.isArray(auditTrail) || auditTrail.length === 0) {
    return {
      valid: false,
      checkedCount: 0,
      brokenIndex: 0,
      reason: 'Audit trail is empty.'
    };
  }

  for (let i = 0; i < auditTrail.length; i += 1) {
    const entry = auditTrail[i];
    if (i > 0 && entry.previousHash !== auditTrail[i - 1].currentHash) {
      return {
        valid: false,
        checkedCount: i,
        brokenIndex: i,
        reason: `Broken chain link at index ${i} (${entry.id || 'unknown'}).`
      };
    }

    const expectedPayload = JSON.stringify({
      previousHash: String(entry.previousHash || ''),
      timestamp: String(entry.timestamp || ''),
      actorRole: String(entry.actorRole || ''),
      actorName: String(entry.actorName || ''),
      action: String(entry.action || ''),
      targetId: String(entry.targetId || ''),
      details: String(entry.details || '')
    });
    const recomputed = await sha256Hex(expectedPayload);
    if (recomputed !== entry.currentHash) {
      return {
        valid: false,
        checkedCount: i,
        brokenIndex: i,
        reason: `Hash mismatch at entry ${entry.id || i}: record payload was altered.`
      };
    }
  }

  return {
    valid: true,
    checkedCount: auditTrail.length,
    brokenIndex: -1,
    reason: `All ${auditTrail.length} chained SHA-256 audit entries verified cleanly.`
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GENESIS_HASH, INITIAL_NOTIFICATIONS } from '../data/seedData';
import { createChainedAuditEntry, verifyAuditChain } from '../utils/crypto';
import { sanitizeText } from '../utils/sanitize';
import { buildInitialAuditTrail } from '../utils/storage';

/**
 * Custom hook managing the cryptographically chained SHA-256 audit trail
 * and role-scoped real-time notifications.
 *
 * @param {object} params
 * @param {object|null} params.saved - Restored localStorage state snapshot.
 * @param {string} params.activeRole - Active user role key.
 * @param {Function} params.showToast - Toast notification dispatcher.
 * @returns {object} Audit trail & notification state and actions.
 */
export function useAuditAndNotifications({ saved, activeRole, showToast }) {
  const [notifications, setNotifications] = useState(
    saved?.notifications || INITIAL_NOTIFICATIONS
  );
  const [auditTrail, setAuditTrail] = useState(saved?.auditTrail || []);
  const [chainVerification, setChainVerification] = useState(null);

  const auditTrailRef = useRef(auditTrail);
  useEffect(() => {
    auditTrailRef.current = auditTrail;
  }, [auditTrail]);

  useEffect(() => {
    let active = true;
    if (auditTrail.length === 0) {
      buildInitialAuditTrail().then((chain) => {
        if (active) {
          auditTrailRef.current = chain;
          setAuditTrail(chain);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [auditTrail.length]);

  const pushAuditEntry = useCallback(async ({ actorRole, actorName, action, targetId, details }) => {
    let currentTrail = auditTrailRef.current;
    if (currentTrail.length === 0) {
      currentTrail = await buildInitialAuditTrail();
    }
    const previousHash =
      currentTrail.length > 0 ? currentTrail[currentTrail.length - 1].currentHash : GENESIS_HASH;
    const entry = await createChainedAuditEntry({
      previousHash,
      actorRole,
      actorName,
      action,
      targetId,
      details
    });
    const nextTrail = [...currentTrail, entry];
    auditTrailRef.current = nextTrail;
    setAuditTrail(nextTrail);
    setChainVerification(null);
    return entry;
  }, []);

  const pushNotification = useCallback(({ recipientRole, title, message, type = 'info' }) => {
    setNotifications((prev) => [
      {
        id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        recipientRole,
        title: sanitizeText(title, 120),
        message: sanitizeText(message, 280),
        type,
        read: false,
        timestamp: new Date().toISOString()
      },
      ...prev
    ]);
  }, []);

  const verifyFullAuditChain = useCallback(async () => {
    const result = await verifyAuditChain(auditTrailRef.current);
    setChainVerification(result);
    showToast(result.reason, result.valid ? 'success' : 'error');
    return result;
  }, [showToast]);

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const resetAuditAndNotifications = useCallback((freshChain) => {
    setNotifications(INITIAL_NOTIFICATIONS);
    auditTrailRef.current = freshChain;
    setAuditTrail(freshChain);
    setChainVerification(null);
  }, []);

  const { roleNotifications, unreadCount } = useMemo(() => {
    const filtered = [];
    let unread = 0;
    for (const item of notifications) {
      if (item.recipientRole === activeRole) {
        filtered.push(item);
        if (!item.read) unread += 1;
      }
    }
    return { roleNotifications: filtered, unreadCount: unread };
  }, [notifications, activeRole]);

  return {
    notifications,
    roleNotifications,
    unreadCount,
    auditTrail,
    chainVerification,
    pushAuditEntry,
    pushNotification,
    verifyFullAuditChain,
    markNotificationRead,
    markAllNotificationsRead,
    resetAuditAndNotifications
  };
}

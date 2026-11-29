import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { FraudReport } from '../models.js';
import { audit } from '../utils/audit.js';
const router = Router();
router.post('/report', protect, async (req, res) => {
  const { offerId, reportedEntity, reason, details } = req.body;
  if (!reason || !details) return res.status(400).json({ message: 'Reason and details are required' });
  const report = await FraudReport.create({ reportedBy: req.user._id, offer: offerId || undefined, reportedEntity, reason, details });
  await audit(req.user._id, 'FRAUD_REPORTED', 'FraudReport', report._id);
  res.status(201).json({ report });
});
router.get('/mine', protect, async (req, res) => res.json({ reports: await FraudReport.find({ reportedBy: req.user._id }).sort({ createdAt: -1 }) }));
export default router;

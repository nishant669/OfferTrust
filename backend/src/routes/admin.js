import { Router } from 'express';
import { protect, allow } from '../middleware/auth.js';
import { User, Offer, CandidateCheck, FraudReport, AuditLog } from '../models.js';
import { audit } from '../utils/audit.js';

const router = Router();
router.use(protect, allow('admin'));

router.get('/dashboard', async (_req, res) => {
  const [users, offers, pending, reports, blacklisted] = await Promise.all([
    User.countDocuments(), Offer.countDocuments(), Offer.countDocuments({ verificationStatus: 'Pending' }),
    FraudReport.countDocuments({ status: { $in: ['Pending', 'Investigating'] } }), User.countDocuments({ isBlacklisted: true })
  ]);
  res.json({ users, offers, pending, openReports: reports, blacklisted });
});
router.get('/offers/pending', async (_req, res) => res.json({
  offers: await Offer.find({ verificationStatus: 'Pending' }).populate('candidate', 'name email')
    .select('-documentPath -extractedText').sort({ createdAt: 1 })
}));
router.patch('/offers/:id/verify', async (req, res) => {
  const { decision, reason, evidence } = req.body;
  if (!['Verified', 'Rejected'].includes(decision)) return res.status(400).json({ message: 'Decision must be Verified or Rejected.' });
  if (String(reason || '').trim().length < 10) return res.status(400).json({ message: 'Provide a review reason of at least 10 characters.' });
  if (decision === 'Verified' && String(evidence || '').trim().length < 10) {
    return res.status(400).json({ message: 'Verification requires an evidence reference (for example, official company confirmation and the source checked).' });
  }
  const offer = await Offer.findById(req.params.id);
  if (!offer) return res.status(404).json({ message: 'Offer not found.' });
  offer.verificationStatus = decision;
  offer.verificationReason = String(reason).trim().slice(0, 1000);
  offer.verificationEvidence = decision === 'Verified' ? String(evidence).trim().slice(0, 2000) : undefined;
  offer.verifiedBy = req.user._id; offer.verifiedAt = new Date();
  offer.auditTrail.push({ action: decision.toUpperCase(), actor: req.user._id, note: `${offer.verificationReason}${offer.verificationEvidence ? ` | Evidence: ${offer.verificationEvidence}` : ''}` });
  await offer.save();
  await audit(req.user._id, 'OFFER_DECISION', 'Offer', offer._id, JSON.stringify({ decision, reason: offer.verificationReason, evidence: offer.verificationEvidence }));
  res.json({ message: `Offer marked ${decision}.`, offer: await Offer.findById(offer._id).select('-documentPath -extractedText') });
});
router.get('/organizations/pending', async (_req, res) => res.json({
  organizations: await User.find({ role: 'hr', organizationStatus: 'pending' })
    .select('name email emailVerified companyName companyEmail companyDomain domainVerification createdAt')
}));
router.patch('/organizations/:id', async (req, res) => {
  const status = req.body.status;
  if (!['verified', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
  const user = await User.findOne({ _id: req.params.id, role: 'hr' });
  if (!user) return res.status(404).json({ message: 'HR account not found.' });
  if (status === 'verified') {
    if (!user.emailVerified) return res.status(400).json({ message: 'The HR account email must be verified first.' });
    if (String(req.body.evidence || '').trim().length < 10) return res.status(400).json({ message: 'Provide independent company verification evidence before approval.' });
    user.organizationVerificationEvidence = String(req.body.evidence).trim().slice(0, 2000);
  }
  user.organizationStatus = status;
  await user.save();
  await audit(req.user._id, 'ORGANIZATION_REVIEW', 'User', user._id, JSON.stringify({ status, evidence: user.organizationVerificationEvidence || '' }));
  res.json({ user: { id: user._id, companyName: user.companyName, organizationStatus: user.organizationStatus } });
});
router.get('/fraud-reports', async (_req, res) => res.json({
  reports: await FraudReport.find().populate('reportedBy', 'name email').populate('offer', 'offerId companyName role').sort({ createdAt: -1 })
}));
router.patch('/fraud-reports/:id', async (req, res) => {
  const { status, decision } = req.body;
  if (!['Investigating', 'Resolved', 'Dismissed'].includes(status)) return res.status(400).json({ message: 'Invalid report status.' });
  if (String(decision || '').trim().length < 5) return res.status(400).json({ message: 'Provide investigation notes.' });
  const report = await FraudReport.findByIdAndUpdate(req.params.id, { status, decision: String(decision).trim().slice(0, 2000) }, { new: true });
  if (!report) return res.status(404).json({ message: 'Report not found.' });
  await audit(req.user._id, 'FRAUD_REPORT_REVIEWED', 'FraudReport', report._id, status);
  res.json({ report });
});
router.post('/blacklist', async (req, res) => {
  const { userId, reason, evidence } = req.body;
  if (!reason || String(reason).trim().length < 10 || !evidence || String(evidence).trim().length < 10) {
    return res.status(400).json({ message: 'A detailed reason and evidence reference are required.' });
  }
  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  if (String(user._id) === String(req.user._id)) return res.status(400).json({ message: 'An administrator cannot apply this action to their own account.' });
  user.isBlacklisted = true;
  await user.save();
  await audit(req.user._id, 'BLACKLIST_DECISION', 'User', user._id, `${reason}; evidence: ${evidence}`);
  res.json({ message: 'Restriction decision recorded. Ensure the affected person has a notice and appeal path.', user: { id: user._id, isBlacklisted: user.isBlacklisted } });
});
router.get('/checks', async (_req, res) => res.json({
  checks: await CandidateCheck.find({ status: { $in: ['In Progress', 'Needs Review'] } }).populate('candidate', 'name email')
}));
router.patch('/checks/:id/review', async (req, res) => {
  const { status, reviewerNotes } = req.body;
  if (!['Passed', 'Needs Review', 'Unable to Verify', 'Failed'].includes(status)) return res.status(400).json({ message: 'Invalid review status.' });
  if (String(reviewerNotes || '').trim().length < 5) return res.status(400).json({ message: 'Reviewer notes are required.' });
  const check = await CandidateCheck.findByIdAndUpdate(req.params.id, {
    status, reviewerNotes: String(reviewerNotes).trim().slice(0, 2000), reviewedBy: req.user._id, completedAt: new Date()
  }, { new: true });
  if (!check) return res.status(404).json({ message: 'Check not found.' });
  await audit(req.user._id, 'CANDIDATE_CHECK_REVIEWED', 'CandidateCheck', check._id, status);
  res.json({ check });
});
router.get('/audit', async (_req, res) => res.json({ logs: await AuditLog.find().sort({ createdAt: -1 }).limit(200).populate('actor', 'name email') }));
export default router;

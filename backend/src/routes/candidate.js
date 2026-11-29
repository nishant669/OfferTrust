import { Router } from 'express';
import { protect, allow } from '../middleware/auth.js';
import { User, Offer, CandidateCheck } from '../models.js';
import { audit } from '../utils/audit.js';
const router = Router();
const types = ['pile', 'background', 'anchor', 'identity', 'referee', 'recording', 'equipment'];

router.get('/dashboard', protect, allow('candidate'), async (req, res) => {
  const [offers, checks] = await Promise.all([
    Offer.find({ candidate: req.user._id }).select('-documentPath -extractedText'),
    CandidateCheck.find({ candidate: req.user._id })
  ]);
  res.json({ profile: req.user, offers, checks, totalOffers: offers.length, verifiedOffers: offers.filter(o => o.verificationStatus === 'Verified').length });
});
router.put('/consent', protect, allow('candidate'), async (req, res) => {
  const { allowHRViewOffers, allowCompensationView } = req.body;
  req.user.consentSettings = { allowHRViewOffers: Boolean(allowHRViewOffers), allowCompensationView: Boolean(allowCompensationView) };
  await req.user.save();
  await audit(req.user._id, 'CONSENT_UPDATED', 'User', req.user._id, JSON.stringify(req.user.consentSettings));
  res.json({ consentSettings: req.user.consentSettings });
});
router.get('/checks', protect, allow('candidate'), async (req, res) => {
  let checks = await CandidateCheck.find({ candidate: req.user._id });
  if (!checks.length) checks = await CandidateCheck.insertMany(types.map(checkType => ({ candidate: req.user._id, checkType })));
  res.json({ checks });
});
router.post('/checks/:id/submit', protect, allow('candidate'), async (req, res) => {
  const { response, consent, evidenceReference } = req.body;
  const check = await CandidateCheck.findOne({ _id: req.params.id, candidate: req.user._id });
  if (!check) return res.status(404).json({ message: 'Check not found' });
  if (['identity', 'referee', 'recording', 'equipment'].includes(check.checkType) && consent !== true) return res.status(400).json({ message: 'Explicit consent is required for this check' });
  check.response = String(response || '').slice(0, 5000);
  check.consent = Boolean(consent);
  check.evidenceReference = String(evidenceReference || '').slice(0, 500);
  check.status = 'In Progress';
  await check.save();
  await audit(req.user._id, 'CANDIDATE_CHECK_SUBMITTED', 'CandidateCheck', check._id);
  res.json({ check });
});
router.get('/search/:email', protect, allow('hr'), async (req, res) => {
  const candidate = await User.findOne({ email: req.params.email.toLowerCase(), role: 'candidate' }).select('name email consentSettings');
  if (!candidate) return res.status(404).json({ message: 'Candidate not found' });
  if (!candidate.consentSettings.allowHRViewOffers) return res.status(403).json({ message: 'Candidate has not consented to offer visibility' });
  const offers = await Offer.find({ candidate: candidate._id, verificationStatus: 'Verified' }).select('companyName role ctc fixed variable status verificationStatus');
  if (!candidate.consentSettings.allowCompensationView) offers.forEach(o => { o.ctc = undefined; o.fixed = undefined; o.variable = undefined; });
  await audit(req.user._id, 'CONSENTED_CANDIDATE_LOOKUP', 'User', candidate._id);
  res.json({ candidate: { name: candidate.name, email: candidate.email }, offers });
});
export default router;

import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { Offer, User } from '../models.js';
import { protect, allow } from '../middleware/auth.js';
import { analyzeOfferText } from '../services/verify.js';
import { hashDocument, textSimilarity } from '../services/duplicateService.js';
import { extractDocumentText } from '../services/ocrService.js';
import { audit } from '../utils/audit.js';

const router = Router();
const dir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(dir, { recursive: true });
const allowed = new Set(['application/pdf', 'image/png', 'image/jpeg']);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, dir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage, limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (allowed.has(file.mimetype)) return cb(null, true);
    const error = new Error('Only PDF, PNG and JPEG files are allowed.');
    error.status = 400;
    cb(error);
  }
});

function hasExpectedSignature(buffer, mimetype) {
  if (mimetype === 'application/pdf') return buffer.subarray(0, 5).toString() === '%PDF-';
  if (mimetype === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  return false;
}
function numericOrUndefined(value) {
  if (value === '' || value === undefined || value === null) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

router.post('/', protect, allow('candidate', 'hr'), upload.single('document'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Offer document is required.' });
    const buffer = fs.readFileSync(req.file.path);
    if (!hasExpectedSignature(buffer, req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'File content does not match its declared type.' });
    }
    const { companyName, role, ctc, fixed, variable, location, candidateEmail } = req.body;
    if (!companyName?.trim() || !role?.trim()) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Company and job role are required.' });
    }
    let candidate = req.user;
    if (req.user.role === 'hr') {
      if (!req.user.emailVerified) {
        fs.unlinkSync(req.file.path);
        return res.status(403).json({ message: 'Verify your account email before issuing an offer.' });
      }
      if (req.user.organizationStatus !== 'verified') {
        fs.unlinkSync(req.file.path);
        return res.status(403).json({ message: 'HR organization must be reviewed and approved before issuing offers.' });
      }
      candidate = await User.findOne({ email: String(candidateEmail || '').trim().toLowerCase(), role: 'candidate' });
      if (!candidate) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: 'Candidate not found.' });
      }
    }
    const documentHash = hashDocument(buffer);
    const exactDuplicate = await Offer.findOne({ documentHash }).select('_id offerId');
    const extracted = await extractDocumentText(buffer, req.file.mimetype);
    const extractedText = String(extracted.text || '').slice(0, 50000);
    const analysis = analyzeOfferText(extractedText);
    const similarOffers = extractedText.length > 100
      ? await Offer.find({ _id: { $ne: null }, extractedText: { $exists: true, $ne: '' } }).select('+extractedText offerId companyName role').limit(200)
      : [];
    let bestMatch = null;
    for (const old of similarOffers) {
      const score = textSimilarity(extractedText, old.extractedText || '');
      if (score >= 0.82 && (!bestMatch || score > bestMatch.score)) bestMatch = { offer: old, score };
    }
    const duplicate = Boolean(exactDuplicate || bestMatch);
    const offer = await Offer.create({
      offerId: `OT-${randomUUID().slice(0, 8).toUpperCase()}`,
      candidate: candidate._id, uploadedBy: req.user._id, companyName: companyName.trim(), role: role.trim(),
      ctc: numericOrUndefined(ctc), fixed: numericOrUndefined(fixed), variable: numericOrUndefined(variable),
      location: String(location || '').slice(0, 200),
      documentName: path.basename(req.file.originalname).slice(0, 180), documentPath: req.file.path,
      documentHash, extractedText, extractionMethod: extracted.method,
      extractionConfidence: extracted.confidence ?? null,
      isDuplicate: duplicate, duplicateOf: exactDuplicate?._id || bestMatch?.offer?._id,
      riskFlags: analysis.flags, riskLevel: analysis.riskLevel,
      auditTrail: [{ action: 'UPLOADED', actor: req.user._id, note: 'Document uploaded; automated checks are signals, not proof of authenticity.' }]
    });
    await audit(req.user._id, 'OFFER_UPLOADED', 'Offer', offer._id, JSON.stringify({
      duplicate, exactDuplicate: Boolean(exactDuplicate), similarity: bestMatch?.score || null,
      extractionMethod: extracted.method, riskLevel: analysis.riskLevel
    }));
    res.status(201).json({
      message: 'Offer uploaded for human verification. Upload does not establish authenticity.',
      offer: await Offer.findById(offer._id).select('-documentPath -extractedText'),
      duplicate: { detected: duplicate, type: exactDuplicate ? 'exact-file' : bestMatch ? 'similar-text' : 'none', similarity: bestMatch?.score || (exactDuplicate ? 1 : 0) },
      extraction: { method: extracted.method, textAvailable: Boolean(extractedText), confidence: offer.extractionConfidence },
      analysis
    });
  } catch (e) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(e);
  }
});

router.get('/mine', protect, async (req, res) => {
  const filter = req.user.role === 'candidate' ? { candidate: req.user._id } : { uploadedBy: req.user._id };
  res.json({ offers: await Offer.find(filter).sort({ createdAt: -1 }).select('-documentPath -extractedText') });
});
router.get('/verified', protect, async (_req, res) => {
  const offers = await Offer.find({ verificationStatus: 'Verified' }).select('companyName role location createdAt');
  res.json({ offers });
});
router.get('/:id', protect, async (req, res) => {
  const offer = await Offer.findById(req.params.id).populate('candidate', 'name email').select('-documentPath');
  if (!offer) return res.status(404).json({ message: 'Offer not found.' });
  const owner = String(offer.candidate._id) === String(req.user._id) || String(offer.uploadedBy) === String(req.user._id);
  if (!owner && req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized to view this offer.' });
  res.json({ offer });
});
router.patch('/:id/status', protect, allow('candidate'), async (req, res) => {
  const allowed = ['Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid offer status.' });
  const offer = await Offer.findOneAndUpdate(
    { _id: req.params.id, candidate: req.user._id },
    { status: req.body.status, $push: { auditTrail: { action: 'STATUS_UPDATED', actor: req.user._id, note: req.body.status } } },
    { new: true, runValidators: true }
  ).select('-documentPath -extractedText');
  if (!offer) return res.status(404).json({ message: 'Offer not found.' });
  await audit(req.user._id, 'OFFER_STATUS_UPDATED', 'Offer', offer._id, req.body.status);
  res.json({ offer });
});
router.get('/:id/document', protect, async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) return res.status(404).json({ message: 'Offer not found.' });
  const permitted = req.user.role === 'admin' || String(offer.candidate) === String(req.user._id) || String(offer.uploadedBy) === String(req.user._id);
  if (!permitted) return res.status(403).json({ message: 'Document access denied.' });
  if (!offer.documentPath || !fs.existsSync(offer.documentPath)) return res.status(404).json({ message: 'Stored document is unavailable.' });
  res.download(path.resolve(offer.documentPath), offer.documentName);
});
export default router;

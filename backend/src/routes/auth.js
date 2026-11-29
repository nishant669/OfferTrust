import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, EmailOTP } from '../models.js';
import { protect } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
import { generateOTP, hashOTP, sendVerificationOTP } from '../services/emailService.js';

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role = 'candidate', phone, university, graduationYear, companyName, companyEmail } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!name || !emailPattern.test(normalizedEmail) || !password || String(password).length < 10) {
      return res.status(400).json({ message: 'Name, valid email and password (at least 10 characters) are required.' });
    }
    if (!['candidate', 'hr', 'placement'].includes(role)) return res.status(400).json({ message: 'Invalid registration role.' });
    if (role === 'hr' && (!companyName || !companyEmail || !emailPattern.test(String(companyEmail)))) {
      return res.status(400).json({ message: 'Company name and valid company email are required for HR registration.' });
    }
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'Email already registered.' });
    const user = await User.create({
      name: String(name).trim(), email: normalizedEmail,
      password: await bcrypt.hash(password, 12), role, phone, university, graduationYear,
      companyName, companyEmail: companyEmail ? String(companyEmail).trim().toLowerCase() : undefined,
      companyDomain: role === 'hr' ? String(companyEmail).split('@')[1]?.toLowerCase() : undefined
    });
    await audit(user._id, 'REGISTER', 'User', user._id);
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.status(201).json({ message: 'Registration successful. Verify your email to strengthen account trust.', token, user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.isBlacklisted) return res.status(403).json({ message: 'Account access is restricted. Contact OfferTrust support.' });
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    await audit(user._id, 'LOGIN', 'User', user._id);
    res.json({ token, user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/send-otp', protect, async (req, res, next) => {
  try {
    if (req.user.emailVerified) return res.json({ message: 'Email is already verified.' });
    const recent = await EmailOTP.findOne({ user: req.user._id, createdAt: { $gt: new Date(Date.now() - 60_000) }, consumedAt: null });
    if (recent) return res.status(429).json({ message: 'Please wait 60 seconds before requesting another code.' });
    const otp = generateOTP();
    await EmailOTP.deleteMany({ user: req.user._id, consumedAt: null });
    const record = await EmailOTP.create({
      user: req.user._id, email: req.user.email, otpHash: hashOTP(otp),
      expiresAt: new Date(Date.now() + 10 * 60_000)
    });
    try {
      await sendVerificationOTP(req.user.email, otp);
    } catch (error) {
      await EmailOTP.deleteOne({ _id: record._id });
      throw error;
    }
    res.json({ message: 'Verification code sent. It expires in 10 minutes.', data: { email: req.user.email, expiresInSeconds: 600 } });
  } catch (e) { next(e); }
});

router.post('/verify-otp', protect, async (req, res, next) => {
  try {
    const otp = String(req.body.otp || '').trim();
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'Enter the six-digit verification code.' });
    const record = await EmailOTP.findOne({ user: req.user._id, consumedAt: null }).sort({ createdAt: -1 });
    if (!record || record.expiresAt <= new Date()) return res.status(400).json({ message: 'Code is invalid or expired. Request a new one.' });
    if (record.attempts >= 5) return res.status(429).json({ message: 'Too many incorrect attempts. Request a new code.' });
    if (record.otpHash !== hashOTP(otp)) {
      record.attempts += 1;
      if (record.attempts >= 5) record.consumedAt = new Date();
      await record.save();
      return res.status(400).json({ message: 'Incorrect verification code.' });
    }
    record.consumedAt = new Date();
    await record.save();
    const user = await User.findByIdAndUpdate(req.user._id, { emailVerified: true, emailVerifiedAt: new Date() }, { new: true });
    await audit(user._id, 'EMAIL_VERIFIED', 'User', user._id);
    res.json({ message: 'Email address verified.', user: publicUser(user) });
  } catch (e) { next(e); }
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

function publicUser(u) {
  return {
    id: u._id, name: u.name, email: u.email, role: u.role,
    emailVerified: Boolean(u.emailVerified), emailVerifiedAt: u.emailVerifiedAt,
    companyName: u.companyName, companyDomain: u.companyDomain,
    organizationStatus: u.organizationStatus, domainVerification: u.domainVerification,
    consentSettings: u.consentSettings
  };
}
export default router;

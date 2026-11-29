import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['candidate', 'hr', 'admin', 'placement'], default: 'candidate' },
  emailVerified: { type: Boolean, default: false },
  emailVerifiedAt: Date,
  phone: String, university: String, graduationYear: Number,
  companyName: String, companyEmail: String, companyDomain: String,
  domainVerification: {
    status: { type: String, enum: ['not_checked', 'inconclusive', 'matched', 'mismatch'], default: 'not_checked' },
    checkedAt: Date, hasMx: Boolean, hasA: Boolean, checkedDomain: String
  },
  organizationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  organizationVerificationEvidence: String,
  consentSettings: {
    allowHRViewOffers: { type: Boolean, default: false },
    allowCompensationView: { type: Boolean, default: false }
  },
  isBlacklisted: { type: Boolean, default: false }
}, { timestamps: true });

const otpSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  email: { type: String, required: true, lowercase: true, index: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  attempts: { type: Number, default: 0 },
  consumedAt: Date,
  createdAt: { type: Date, default: Date.now }
});

const offerSchema = new mongoose.Schema({
  offerId: { type: String, unique: true, required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyName: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  ctc: Number, fixed: Number, variable: Number, location: String,
  joiningDate: Date, expiryDate: Date,
  documentName: String, documentPath: String, documentHash: { type: String, index: true },
  extractedText: { type: String, select: false },
  extractionMethod: { type: String, default: 'none' },
  extractionConfidence: { type: Number, min: 0, max: 100, default: 0 },
  status: { type: String, enum: ['Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined'], default: 'Offered' },
  verificationStatus: { type: String, enum: ['Pending', 'Verified', 'Rejected', 'Expired'], default: 'Pending' },
  verificationReason: String, verificationEvidence: String,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date, isDuplicate: { type: Boolean, default: false },
  duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
  riskFlags: [String], riskLevel: { type: String, enum: ['low', 'review', 'high'], default: 'review' },
  auditTrail: [{ action: String, actor: mongoose.Schema.Types.ObjectId, note: String, at: { type: Date, default: Date.now } }]
}, { timestamps: true });

const fraudSchema = new mongoose.Schema({
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  offer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
  reportedEntity: String, reason: String, details: String, evidence: [String],
  status: { type: String, enum: ['Pending', 'Investigating', 'Resolved', 'Dismissed'], default: 'Pending' },
  decision: String
}, { timestamps: true });

const checkSchema = new mongoose.Schema({
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  checkType: { type: String, enum: ['pile', 'background', 'anchor', 'identity', 'referee', 'recording', 'equipment'], required: true },
  status: { type: String, enum: ['Pending', 'In Progress', 'Passed', 'Needs Review', 'Unable to Verify', 'Failed'], default: 'Pending' },
  response: String, reviewerNotes: String, consent: { type: Boolean, default: false },
  evidenceReference: String, reviewedBy: mongoose.Schema.Types.ObjectId, completedAt: Date
}, { timestamps: true });

const auditSchema = new mongoose.Schema({
  actor: mongoose.Schema.Types.ObjectId, action: String, entityType: String, entityId: String, details: String
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const EmailOTP = mongoose.model('EmailOTP', otpSchema);
export const Offer = mongoose.model('Offer', offerSchema);
export const FraudReport = mongoose.model('FraudReport', fraudSchema);
export const CandidateCheck = mongoose.model('CandidateCheck', checkSchema);
export const AuditLog = mongoose.model('AuditLog', auditSchema);

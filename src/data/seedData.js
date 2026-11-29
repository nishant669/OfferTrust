/**
 * Realistic pre-seeded data for VeriOffer covering 8 Indian campus/tech offers,
 * multiple student & HR personas, duplicate/fraud/blacklist/appeal records,
 * and a valid cryptographically chained SHA-256 audit trail.
 */

export const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

export const ROLE_PROFILES = {
  candidate: {
    id: 'CAND-22B030041',
    name: 'Ananya Verma',
    email: 'ananya.verma@iitb.ac.in',
    role: 'candidate',
    roleLabel: 'Candidate',
    university: 'IIT Bombay · B.Tech CSE',
    rollNo: '22B030041',
    trustScore: 96
  },
  hr: {
    id: 'HR-FLIPKART-09',
    name: 'Vikramaditya Rao',
    email: 'campus-hiring@flipkart.com',
    role: 'hr',
    roleLabel: 'HR / Company',
    company: 'Flipkart',
    domain: 'flipkart.com',
    organizationVerified: true,
    designation: 'Lead University Recruiter'
  },
  admin: {
    id: 'ADMIN-IITB-01',
    name: 'Dr. Kavita Iyer',
    email: 'placement.admin@iitb.ac.in',
    role: 'admin',
    roleLabel: 'Placement Admin',
    organization: 'IIT Bombay Placement & Trust Cell',
    designation: 'Chief Placement Coordinator'
  }
};

export const CANDIDATE_DIRECTORY = [
  {
    id: 'CAND-22B030041',
    name: 'Ananya Verma',
    email: 'ananya.verma@iitb.ac.in',
    university: 'IIT Bombay',
    rollNo: '22B030041',
    trustScore: 96
  },
  {
    id: 'CAND-22CS1084',
    name: 'Rohan Kulkarni',
    email: 'rohan.kulkarni@nitk.edu.in',
    university: 'NITK Surathkal',
    rollNo: '22CS1084',
    trustScore: 92
  },
  {
    id: 'CAND-22A7PS019',
    name: 'Meera Nair',
    email: 'meera.nair@bits-pilani.ac.in',
    university: 'BITS Pilani',
    rollNo: '22A7PS019',
    trustScore: 98
  }
];

export const INITIAL_OFFERS = [
  {
    offerId: 'VO-2026-4102',
    candidateId: 'CAND-22B030041',
    candidateName: 'Ananya Verma',
    candidateEmail: 'ananya.verma@iitb.ac.in',
    company: 'Flipkart',
    companyDomain: 'flipkart.com',
    organizationVerified: true,
    role: 'SDE-1',
    totalCtc: 2850000,
    fixedPay: 2400000,
    variablePay: 450000,
    joiningDate: '2026-07-13',
    hrEmail: 'campus-hiring@flipkart.com',
    verificationStatus: 'Verified',
    lifecycleStatus: 'Offered',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash: 'e1c52f8c9a80e628e4b6715740981533f161b66c2276a0b6c62939c1137888f4',
    issuedAt: '2026-11-12T10:15:00.000Z',
    source: 'HR Issued'
  },
  {
    offerId: 'VO-2026-5218',
    candidateId: 'CAND-22B030041',
    candidateName: 'Ananya Verma',
    candidateEmail: 'ananya.verma@iitb.ac.in',
    company: 'Atlassian',
    companyDomain: 'atlassian.com',
    organizationVerified: true,
    role: 'SDE-1',
    totalCtc: 3400000,
    fixedPay: 2600000,
    variablePay: 800000,
    joiningDate: '2026-07-06',
    hrEmail: 'talent@atlassian.com',
    verificationStatus: 'Verified',
    lifecycleStatus: 'Accepted',
    consentCompetingCheck: true,
    consentSalaryShare: true,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash: '8a49c01d5e87d112d8f0f9915d457054f9e2b33165b7bb794309d6e1f1c20911',
    issuedAt: '2026-11-14T11:30:00.000Z',
    source: 'HR Issued'
  },
  {
    offerId: 'VO-2026-6044',
    candidateId: 'CAND-22B030041',
    candidateName: 'Ananya Verma',
    candidateEmail: 'ananya.verma@iitb.ac.in',
    company: 'PhonePe',
    companyDomain: 'phonepe.com',
    organizationVerified: true,
    role: 'SDE-1',
    totalCtc: 3050000,
    fixedPay: 2550000,
    variablePay: 500000,
    joiningDate: '2026-07-20',
    hrEmail: 'university@phonepe.com',
    verificationStatus: 'Pending Verification',
    lifecycleStatus: 'Offered',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 12,
    flags: [
      {
        code: 'AWAITING_HR_SIGN',
        severity: 'medium',
        message: 'Candidate-uploaded PDF awaiting corporate HR cryptographic counter-signature.'
      }
    ],
    documentHash: '2290a8c7b34e2a61e9f0b3e77c9211d3a8a0c58d74a1c3f1d8c2a44e8b7120a9',
    issuedAt: '2026-11-22T09:20:00.000Z',
    source: 'Candidate Uploaded'
  },
  {
    offerId: 'VO-2026-6199',
    candidateId: 'CAND-22B030041',
    candidateName: 'Ananya Verma',
    candidateEmail: 'ananya.verma@iitb.ac.in',
    company: 'Flipkart',
    companyDomain: 'flipkart.com',
    organizationVerified: true,
    role: 'SDE-1',
    totalCtc: 2850000,
    fixedPay: 2400000,
    variablePay: 450000,
    joiningDate: '2026-07-13',
    hrEmail: 'campus-hiring@flipkart.com',
    verificationStatus: 'Pending Verification',
    lifecycleStatus: 'Offered',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: true,
    duplicateOf: 'VO-2026-4102',
    riskScore: 34,
    flags: [
      {
        code: 'DUPLICATE_OFFER_DETECTED',
        severity: 'high',
        message: 'Duplicate Candidate + Company + Role submission matches verified offer VO-2026-4102.'
      }
    ],
    documentHash: '91bc34ef81002348a9e2b45d2a7c8301a490de11f741c5d6f9e2a1b4c8097d31',
    issuedAt: '2026-11-25T15:05:00.000Z',
    source: 'Candidate Uploaded'
  },
  {
    offerId: 'VO-2026-7105',
    candidateId: 'CAND-22CS1084',
    candidateName: 'Rohan Kulkarni',
    candidateEmail: 'rohan.kulkarni@nitk.edu.in',
    company: 'Zepto',
    companyDomain: 'zeptonow.com',
    organizationVerified: true,
    role: 'Backend Intern',
    totalCtc: 1440000,
    fixedPay: 1200000,
    variablePay: 240000,
    joiningDate: '2026-05-18',
    hrEmail: 'campus@zeptonow.com',
    verificationStatus: 'Verified',
    lifecycleStatus: 'Accepted',
    consentCompetingCheck: true,
    consentSalaryShare: false,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash: '47c2e190b6a1d5e8c2a01948e6c7b3d1e5a2f9c80123d4e5f6a7b8c9d0e1f2a3',
    issuedAt: '2026-11-10T08:45:00.000Z',
    source: 'HR Issued'
  },
  {
    offerId: 'VO-2026-7380',
    candidateId: 'CAND-22CS1084',
    candidateName: 'Rohan Kulkarni',
    candidateEmail: 'rohan.kulkarni@nitk.edu.in',
    company: 'Zomato',
    companyDomain: 'zomato.com',
    organizationVerified: true,
    role: 'Product Analyst',
    totalCtc: 1950000,
    fixedPay: 1650000,
    variablePay: 300000,
    joiningDate: '2026-06-22',
    hrEmail: 'talent@zomato.com',
    verificationStatus: 'Verified',
    lifecycleStatus: 'Offered',
    consentCompetingCheck: true,
    consentSalaryShare: true,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash: '5f1e92a34b6c7d8e9f0a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6',
    issuedAt: '2026-11-16T14:10:00.000Z',
    source: 'HR Issued'
  },
  {
    offerId: 'VO-2026-8011',
    candidateId: 'CAND-22A7PS019',
    candidateName: 'Meera Nair',
    candidateEmail: 'meera.nair@bits-pilani.ac.in',
    company: 'Cred',
    companyDomain: 'cred.club',
    organizationVerified: true,
    role: 'ML Engineer',
    totalCtc: 3800000,
    fixedPay: 3100000,
    variablePay: 700000,
    joiningDate: '2026-07-01',
    hrEmail: 'people@cred.club',
    verificationStatus: 'Verified',
    lifecycleStatus: 'Joined',
    consentCompetingCheck: true,
    consentSalaryShare: true,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash: '6c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f7a8b9c0d1e2f',
    issuedAt: '2026-11-05T12:00:00.000Z',
    source: 'HR Issued'
  },
  {
    offerId: 'VO-2026-8450',
    candidateId: 'CAND-22A7PS019',
    candidateName: 'Meera Nair',
    candidateEmail: 'meera.nair@bits-pilani.ac.in',
    company: 'PhonePe',
    companyDomain: 'phonepe.com',
    organizationVerified: true,
    role: 'ML Engineer',
    totalCtc: 3600000,
    fixedPay: 2900000,
    variablePay: 700000,
    joiningDate: '2026-07-15',
    hrEmail: 'university@phonepe.com',
    verificationStatus: 'Verified',
    lifecycleStatus: 'Declined',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash: '7d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e',
    issuedAt: '2026-11-08T16:40:00.000Z',
    source: 'HR Issued'
  },
  {
    offerId: 'VO-2026-3910',
    candidateId: 'CAND-22CS1084',
    candidateName: 'Rohan Kulkarni',
    candidateEmail: 'rohan.kulkarni@nitk.edu.in',
    company: 'Razorpay',
    companyDomain: 'razorpay.com',
    organizationVerified: true,
    role: 'Backend Intern',
    totalCtc: 1350000,
    fixedPay: 1150000,
    variablePay: 200000,
    joiningDate: '2026-05-10',
    hrEmail: 'campus@razorpay.com',
    verificationStatus: 'Expired',
    lifecycleStatus: 'Withdrawn',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 6,
    flags: [],
    documentHash: '3a7b9c1d2e3f405162738495a6b7c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f',
    issuedAt: '2026-10-02T09:00:00.000Z',
    source: 'HR Issued'
  }
];

export const INITIAL_FRAUD_REPORTS = [
  {
    id: 'FR-2026-101',
    targetType: 'HR',
    targetName: 'hr.zepto.careers@gmail.com',
    offerId: 'VO-2026-9902',
    fraudType: 'Spoofed Domain',
    evidence:
      'Recruiter impersonating Zepto HR via a free Gmail address demanded ₹3,500 onboarding security deposit via UPI.',
    reportedBy: 'Rohan Kulkarni (Candidate)',
    status: 'Under Investigation',
    aiRiskScore: 91,
    aiFlags: [
      'Free webmail domain (gmail.com) impersonating zeptonow.com',
      'Advance-fee solicitation detected in letter text'
    ],
    decisionReason: '',
    createdAt: '2026-11-26T09:15:00.000Z'
  },
  {
    id: 'FR-2026-088',
    targetType: 'Candidate',
    targetName: 'kabir.sharma@demo-campus.in',
    offerId: 'VO-2026-3319',
    fraudType: 'Inflated CTC',
    evidence:
      'Uploaded offer letter altered Fixed Pay figure from ₹18,00,000 to ₹42,00,000; SHA-256 hash failed match against official Cred registry.',
    reportedBy: 'Cred University Hiring (HR)',
    status: 'Blacklisted',
    aiRiskScore: 84,
    aiFlags: [
      'CTC math mismatch (Fixed + Variable ≠ Total CTC)',
      'Hash mismatch against issuer cryptographic signature'
    ],
    decisionReason: 'Confirmed cryptographic tampering after independent verification with Cred HR signatory.',
    createdAt: '2026-11-19T14:20:00.000Z'
  }
];

export const INITIAL_BLACKLIST = [
  {
    id: 'BL-2026-014',
    reportId: 'FR-2026-088',
    entityType: 'Candidate',
    entityName: 'kabir.sharma@demo-campus.in',
    offerId: 'VO-2026-3319',
    fraudType: 'Inflated CTC',
    status: 'Blacklisted',
    reason: 'Confirmed cryptographic tampering after independent verification with Cred HR signatory.',
    blacklistedAt: '2026-11-20T10:30:00.000Z',
    appealStatus: 'Appeal Submitted',
    appealExplanation:
      'I received the PDF from a third-party campus consultant and did not alter the PDF myself. Attaching original email headers for placement board review.',
    appealSubmittedAt: '2026-11-24T17:15:00.000Z',
    appealDecisionReason: ''
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'NOTIF-1',
    recipientRole: 'candidate',
    title: 'Offer Verified by Atlassian',
    message: 'Offer VO-2026-5218 (SDE-1, Atlassian) passed SHA-256 signature verification.',
    type: 'verified',
    read: false,
    timestamp: '2026-11-26T11:20:00.000Z'
  },
  {
    id: 'NOTIF-2',
    recipientRole: 'candidate',
    title: 'Duplicate Offer Alert Flagged',
    message: 'Submission VO-2026-6199 matched existing Flipkart SDE-1 record VO-2026-4102 and is queued for HR review.',
    type: 'warning',
    read: false,
    timestamp: '2026-11-25T15:06:00.000Z'
  },
  {
    id: 'NOTIF-3',
    recipientRole: 'hr',
    title: '2 Offers Pending Corporate Verification',
    message: 'Candidate-submitted PhonePe and Flipkart duplicate records await HR verification action.',
    type: 'info',
    read: false,
    timestamp: '2026-11-25T15:10:00.000Z'
  },
  {
    id: 'NOTIF-4',
    recipientRole: 'admin',
    title: 'Active Fraud Investigation & Blacklist Appeal',
    message: 'FR-2026-101 (Spoofed Zepto Domain) and Appeal on BL-2026-014 require Placement Admin review.',
    type: 'alert',
    read: false,
    timestamp: '2026-11-26T09:30:00.000Z'
  }
];

export const INITIAL_AUDIT_EVENTS_BLUEPRINT = [
  {
    timestamp: '2026-11-12T10:15:00.000Z',
    actorRole: 'hr',
    actorName: 'Vikramaditya Rao (Flipkart)',
    action: 'OFFER_ISSUED',
    targetId: 'VO-2026-4102',
    details: 'Issued SHA-256 signed SDE-1 offer for Ananya Verma (ananya.verma@iitb.ac.in).'
  },
  {
    timestamp: '2026-11-14T11:30:00.000Z',
    actorRole: 'hr',
    actorName: 'Atlassian Talent Cell',
    action: 'OFFER_ISSUED',
    targetId: 'VO-2026-5218',
    details: 'Issued SHA-256 signed SDE-1 offer for Ananya Verma with verified corporate domain.'
  },
  {
    timestamp: '2026-11-20T10:30:00.000Z',
    actorRole: 'admin',
    actorName: 'Dr. Kavita Iyer',
    action: 'BLACKLIST_CONFIRMED',
    targetId: 'BL-2026-014',
    details: 'Blacklisted kabir.sharma@demo-campus.in for verified CTC tampering on VO-2026-3319.'
  },
  {
    timestamp: '2026-11-24T17:15:00.000Z',
    actorRole: 'candidate',
    actorName: 'kabir.sharma@demo-campus.in',
    action: 'APPEAL_SUBMITTED',
    targetId: 'BL-2026-014',
    details: 'Submitted formal appeal with original email headers for Placement Admin adjudication.'
  },
  {
    timestamp: '2026-11-26T09:15:00.000Z',
    actorRole: 'candidate',
    actorName: 'Rohan Kulkarni',
    action: 'FRAUD_REPORTED',
    targetId: 'FR-2026-101',
    details: 'Reported spoofed Gmail HR recruiter impersonating Zepto (VO-2026-9902).'
  }
];

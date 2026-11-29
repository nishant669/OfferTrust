/**
 * Corporate domain registry and 1-click AI scanner presets for instant evaluation.
 */

export const OFFICIAL_COMPANY_DOMAINS = {
  atlassian: 'atlassian.com',
  phonepe: 'phonepe.com',
  flipkart: 'flipkart.com',
  zepto: 'zeptonow.com',
  zomato: 'zomato.com',
  cred: 'cred.club',
  razorpay: 'razorpay.com',
  swiggy: 'swiggy.in'
};

export const SCANNER_DEMO_PRESETS = {
  genuine: {
    label: 'Sample Genuine Offer',
    fileName: 'Atlassian_SDE1_Offer_AnanyaVerma.txt',
    text: [
      'ATLASSIAN INDIA PRIVATE LIMITED — OFFICIAL OFFER OF EMPLOYMENT',
      'Offer ID: VO-2026-8841',
      'Candidate Name: Ananya Verma',
      'Candidate Email: ananya.verma@iitb.ac.in',
      'Company: Atlassian',
      'Role: SDE-1 (Backend Platform)',
      'Total CTC: INR 34,00,000',
      'Fixed Pay: INR 26,00,000',
      'Variable Pay: INR 8,00,000',
      'Joining Date: 2026-07-06',
      'HR Contact Email: talent@atlassian.com',
      'Location: Bengaluru, India',
      'Digitally Signed by Authorized Signatory, Talent Acquisition India — Atlassian'
    ].join('\n')
  },
  fake: {
    label: 'Sample Fake / Tampered Offer',
    fileName: 'PhonePe_URGENT_Offer_Letter.txt',
    text: [
      'PHONEPE PRIVATE LIMITED — URGENT EMPLOYMENT LETTER',
      'Offer ID: VO-2026-9910',
      'Candidate Name: Ananya Verma',
      'Candidate Email: ananya.verma@iitb.ac.in',
      'Company: PhonePe',
      'Role: SDE-1',
      'Total CTC: INR 92,00,000',
      'Fixed Pay: INR 36,00,000',
      'Variable Pay: INR 14,00,000',
      'Joining Date: 2026-06-15',
      'HR Contact Email: phonepe.hr.recruitment@gmail.com',
      'Please pay a refundable onboarding verification deposit of INR 4,500 within 24 hours to confirm seat.'
    ].join('\n')
  },
  duplicate: {
    label: 'Sample Duplicate Offer',
    fileName: 'Flipkart_SDE1_Duplicate_Submission.txt',
    text: [
      'FLIPKART INTERNET PRIVATE LIMITED — OFFER LETTER',
      'Offer ID: VO-2026-4102',
      'Candidate Name: Ananya Verma',
      'Candidate Email: ananya.verma@iitb.ac.in',
      'Company: Flipkart',
      'Role: SDE-1',
      'Total CTC: INR 28,50,000',
      'Fixed Pay: INR 24,00,000',
      'Variable Pay: INR 4,50,000',
      'Joining Date: 2026-07-13',
      'HR Contact Email: campus-hiring@flipkart.com',
      'Authorized Digital Signature: Flipkart University Recruiting'
    ].join('\n')
  }
};

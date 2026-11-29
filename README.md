# VeriOffer — Cryptographic Recruitment Offer Verification & Transparency Platform

> **Live Demo URL:** https://offer-trust-i4ak.vercel.app/

VeriOffer is a production-grade, 100% client-side cryptographic recruitment offer verification, consent governance, and fraud-accountability web application built for the **OfferTrust** challenge using **React (Vite)**, **Tailwind CSS**, **Lucide React**, **Recharts**, and the **Web Crypto API (SHA-256)**.

---

## 60-Second Judge Walkthrough

1. **Candidate Portal (Default View):**
   - Inspect Ananya Verma's verified student profile, Trust Score, and Notification Center.
   - Click **"Sample Fake / Tampered Offer"** in the AI Offer Scanner to watch the deterministic OCR & Fraud Risk Engine flag a spoofed `gmail.com` HR domain, a Fixed + Variable ≠ Total CTC math mismatch, and advance-fee scam language, while computing a genuine Web Crypto SHA-256 digest.
   - Click **"Sample Duplicate Offer"** to trigger the Automated Duplicate Offer Detector.
   - Toggle the per-offer **Granular Privacy & Consent Controls** and watch the live *"What External HR Sees"* preview update immediately.
2. **1-Click Role Switcher → HR / Company:**
   - Issue a SHA-256 signed official offer letter directly to the Candidate Portal.
   - Inspect candidate-submitted offers in the **Pending Verification Queue** (`Verify & Sign` or `Reject & Flag`).
   - Run the **Consent-Gated Competing Offer Checker** on `ananya.verma@iitb.ac.in` to test `"Restricted by Candidate Privacy"` + `"Request Candidate Consent"` vs. unlocked visibility.
3. **Verify & Audit Trail:**
   - Look up `VO-2026-4102` in **Public Verify Lookup** (verifies authenticity and SHA-256 hash integrity with zero PII or compensation leakage).
   - Click **"Verify Chain Integrity"** to cryptographically validate every chained SHA-256 block in the Digital Audit Trail.
4. **Transparency Analytics:**
   - Explore anonymized Recharts benchmarks (Company Average CTC vs. Fixed Pay & Role Ranges) and Placement KPIs protected by the Privacy Shield.
5. **1-Click Role Switcher → Placement Admin (Blacklist & Fraud):**
   - Review active investigation `FR-2026-101` with mandatory decision reasons (`Confirm Fraud & Blacklist` or `Dismiss Report`).
   - Adjudicate active blacklist appeal `BL-2026-014` (`Appeal Approved (Reinstated)` or `Appeal Rejected`) with permanent SHA-256 audit logging.

---

## Tech Stack & Security Architecture

- **Frontend Stack:** React 18, Vite 6, Tailwind CSS 3, Lucide React, Recharts 2
- **Cryptography:** Native **Web Crypto API** (`crypto.subtle.digest('SHA-256', ...)`) for document fingerprinting and tamper-evident chained audit trails (`previousHash → currentHash`)
- **Optional Live AI + Safe Deterministic Fallback:** Users may enter a session-only API key (OpenAI-compatible / Gemini / Adaption AI) inside the **AI Settings** modal (stored strictly in React state, never persisted to disk or source code), automatically falling back to the deterministic OCR & Fraud Risk Engine
- **Security Hardening:**
  - All user inputs sanitized via `src/utils/sanitize.js` (strips `<script>`, HTML markup, `javascript:`/`data:` URIs, control characters)
  - Zero `dangerouslySetInnerHTML`, zero `eval()`, zero hardcoded secrets
  - Strict role-based and consent-gated checks inside `src/context/AppContext.jsx`
  - React `ErrorBoundary` wrapping the workspace

---

## Testing Instructions

Run the complete Vitest + React Testing Library suite:

```bash
npm install
npm test
```

Run tests with coverage report, lint checks, and production bundle verification:

```bash
npm run test:coverage
npm run lint
npm run build
```

---

## 1-to-1 Requirement Coverage Table

| OfferTrust Requirement | Implementation File(s) |
|---|---|
| Candidate Profile, Notifications & Lifecycle Status | `src/components/CandidatePortal.jsx`, `src/components/CandidateOfferCard.jsx`, `src/components/Topbar.jsx`, `src/context/AppContext.jsx` |
| AI Offer Scanner, OCR Extraction & Fraud Risk Diagnostics | `src/utils/aiEngine.js`, `src/components/OfferScanner.jsx` |
| Web Crypto SHA-256 Hashing & Unique Offer ID (`VO-2026-XXXX`) | `src/utils/crypto.js` |
| Automated Duplicate Offer Detector | `src/utils/aiEngine.js`, `src/context/AppContext.jsx` |
| Side-by-Side Offer Comparison Calculator | `src/components/OfferComparison.jsx` |
| Granular Per-Offer Privacy & Consent Controls | `src/components/CandidateOfferCard.jsx`, `src/context/AppContext.jsx` |
| HR Verified Org Banner, Offer Issuance & Verification Queue | `src/components/HRPortal.jsx`, `src/components/HRPendingQueue.jsx`, `src/context/AppContext.jsx` |
| Consent-Gated Competing Offer Checker & Consent Request | `src/components/HRCompetingChecker.jsx`, `src/context/AppContext.jsx` |
| Public Verify Lookup (Zero PII / Salary Exposure) | `src/components/VerificationAuditPortal.jsx`, `src/context/AppContext.jsx` |
| Chained SHA-256 Digital Audit Trail & Integrity Check | `src/utils/crypto.js`, `src/components/VerificationAuditPortal.jsx` |
| Transparency & Compensation Analytics Dashboard (Recharts) | `src/components/TransparencyDashboard.jsx` |
| Fraud Reporting, Admin Investigation, Blacklist & Appeals | `src/components/ReportFraudModal.jsx`, `src/components/BlacklistAdminPortal.jsx`, `src/context/AppContext.jsx` |
| 1-Click Role Switcher, Sign In/Register, Reset Demo & ErrorBoundary | `src/components/Topbar.jsx`, `src/components/AuthModal.jsx`, `src/components/ErrorBoundary.jsx` |
| Session-Only AI Settings Modal + Deterministic Fallback | `src/components/AISettingsModal.jsx`, `src/utils/aiEngine.js` |
| Input Sanitization & Security Guards | `src/utils/sanitize.js` |
| Unit & Integration Test Suite (Vitest + RTL) | `src/test/setup.js`, `src/__tests__/cryptoAndAI.test.js`, `src/__tests__/AppContext.test.jsx`, `src/__tests__/Portals.integration.test.jsx` |
| Vercel SPA Deployment & Chunk Optimization | `vercel.json`, `vite.config.js`, `.gitignore` |

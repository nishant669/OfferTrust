# OfferTrust — Updated Verification MVP

OfferTrust is a MERN application for candidate offer records, HR onboarding, document integrity checks, evidence-led human review, candidate consent workflows and fraud reports.

> **Status:** This is an improved, runnable MVP foundation, not a certified production identity-verification service. A successful upload, email OTP, DNS result or AI output does not prove an offer or recruiter is genuine. Production launch still requires independent company/recruiter verification, security review, privacy/legal review, deployment hardening and end-to-end testing in your environment.

## What's updated in this ZIP

### Implemented in code
- JWT authentication and bcrypt password hashing.
- Account email OTP endpoints with hashed OTP storage, 10-minute expiry, one-time use, 5-attempt limit and resend cooldown.
- Rate limits for login, registration and OTP endpoints.
- HR company-domain DNS signals (MX/A records) and comparison against the logged-in account email domain.
- Private local offer document storage with 5 MB upload limit and file-signature checks.
- PDF text extraction and local Tesseract OCR for PNG/JPEG uploads.
- SHA-256 exact-file duplicate detection and shingle-based text similarity checks.
- Rule-based offer text triage flags. These are not a fraud classifier and do not automatically reject an offer.
- Admin offer and HR-organization decisions require a reason and evidence reference.
- Candidate compensation visibility remains consent-gated.
- Security headers, bounded request bodies, CORS allowlist and centralized error responses.
- Account verification screen for email OTP and HR domain checks.

### Not included / requires external setup
- Adaption API: no official API reference, endpoint schema or credentials were supplied with the project. No fictional Adaption endpoints are called. See `docs/ADAPTION_INTEGRATION.md`.
- Hugging Face fraud classification: intentionally not wired to the example sentiment model from the supplied guide. Sentiment is not fraud detection. A validated offer-fraud model and its documented inference contract are required.
- Scanned PDF OCR: image uploads use Tesseract. Text-based PDFs use PDF text extraction; scanned PDFs may return no text and need a PDF rasterization/OCR pipeline.
- MCA/company registration and recruiter employment confirmation: DNS is not company verification. Admins must record independent evidence from official sources and verify recruiter authority.
- Video identity proofing, referee calls, recording, live ID validation, blacklisting appeal workflow, malware scanning and cloud object storage.
- Automated notifications beyond OTP email.

## Requirements
- Node.js 20+
- npm
- MongoDB local or MongoDB Atlas
- Gmail SMTP App Password (only if you want email OTP to work)

## Windows PowerShell setup

Open PowerShell in the extracted `OfferTrust` project root (the folder containing the root `package.json`).

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Edit `backend/.env`:
- Set `MONGODB_URI`.
- Set `JWT_SECRET` to a random secret of at least 32 characters.
- Set a different random `OTP_SECRET` of at least 32 characters.
- For OTP emails, set `EMAIL_USER` and `EMAIL_PASS` to a Gmail account and its 16-character App Password. Do not use your normal Gmail password.

Generate random secrets in PowerShell:

```powershell
[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Run it twice and use separate values for `JWT_SECRET` and `OTP_SECRET`.

Install and run:

```powershell
npm install
npm run install:all
npm run dev
```

Frontend: http://localhost:5173  
API health: http://localhost:5000/api/health

Run the included backend unit tests (no MongoDB required for these pure-service tests):

```powershell
npm test --prefix backend
```

If `npm install` reports a package version unavailable in your registry, stop and share the exact error rather than silently substituting a different dependency.

## First admin account

1. Register a normal account through the UI.
2. In MongoDB, promote that account:

```javascript
use offertrust
db.users.updateOne(
  { email: "your-email@example.com" },
  { $set: { role: "admin", emailVerified: true } }
)
```

3. Log out and sign in again so the JWT includes the admin role.

For a real deployment, use a one-time admin bootstrap script and remove public/operational database access. Do not leave manual database promotion as your production process.

## Test the verification flow

1. Register a candidate and an HR account. Use the HR person's corporate email as the login email if you want to check that domain.
2. Sign in and open **Account verification**.
3. Send OTP and verify it. If SMTP is not configured, the endpoint returns HTTP 503; it never reports a fake successful email.
4. For HR, check the company domain. A matching DNS domain returns **INCONCLUSIVE**, not verified.
5. An administrator independently checks the company through official records/contact channels and records the evidence when approving the organization.
6. HR can then upload an offer for an existing candidate.
7. The upload response reports extraction availability, duplicate signals and rule-based flags. It remains pending for human review.
8. Admin verifies/rejects only after recording a reason; verification additionally requires an evidence reference.
9. Candidate can view their own offer and control consent for HR visibility.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register candidate/HR/placement account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/send-otp` | Send OTP to signed-in account email |
| POST | `/api/auth/verify-otp` | Verify OTP |
| GET | `/api/auth/me` | Current account |
| POST | `/api/verify/company-domain` | HR domain/DNS signals |
| POST | `/api/offers` | Authenticated PDF/image offer upload (`document` field) |
| GET | `/api/offers/mine` | Current user's offers |
| GET | `/api/offers/:id/document` | Authorized private document download |
| PATCH | `/api/admin/offers/:id/verify` | Admin decision with reason/evidence |
| PATCH | `/api/admin/organizations/:id` | HR organization review |
| GET/POST | `/api/candidate/checks` | Candidate check workflow |
| POST | `/api/fraud/report` | Submit a fraud concern |

## Important security notes before production

- Use HTTPS and secure deployment secrets. Never commit `.env`, API keys or SMTP credentials.
- Local uploaded files are not encrypted at rest. Use private object storage with encryption, malware scanning, retention/deletion policies and short-lived authorized downloads.
- Add request/schema validation, CSRF protection if switching to cookies, MFA for administrators, account recovery, audit-log integrity, monitoring and automated tests.
- Add a notice, appeal and independent review process before adverse action/blacklisting.
- Keep salary and identity information private and access logged. Collect only what is needed, with explicit purpose and consent.
- Use company switchboard/official careers pages/official corporate registries independently. Never trust contact details solely because they appear on an offer letter.
- Do not treat a missing check, AI score, similarity score, email OTP or DNS result as proof of fraud.

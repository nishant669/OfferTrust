# OfferTrust updated ZIP — change summary

- Added real email OTP persistence and verification (SMTP configuration required).
- Added HR company-domain DNS signal endpoint and account-security UI.
- Added PDF text extraction, optional Tesseract image OCR, file signature validation and private document download authorization.
- Added SHA-256 exact duplicate and normalized text-similarity detection.
- Added transparent rule-based offer risk indicators.
- Added evidence requirements for admin offer/organization approvals.
- Added API rate limiting, Helmet security headers, centralized error handling and stricter JWT secret startup checks.
- Added backend unit tests.

Not implemented because the required vendor/API contract was not supplied: Adaption API calls and Hugging Face fraud classification. See `docs/ADAPTION_INTEGRATION.md`.

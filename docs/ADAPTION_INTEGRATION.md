# Adaption API integration — awaiting official API contract

The supplied material describes Adaption capabilities (dataset workflows and model training) but does not provide a verifiable API reference, request/response schemas, authentication method, endpoint URLs, SDK version or model deployment contract.

For that reason this codebase does **not** invent API paths or send candidate/offer data to an unknown service.

Before integrating Adaption, provide:
1. Official API documentation URL or OpenAPI/Swagger specification.
2. Authentication method and required scopes.
3. Dataset upload and job creation endpoint schemas.
4. Job status polling and result retrieval schemas.
5. Data retention, deletion, region, encryption and training-use terms.
6. Pricing/credit limits and rate limits.

Integration design:
- Keep Adaption behind a backend-only provider adapter; never expose its API key in React.
- Send only minimized, redacted offer text or synthetic/consented training records.
- Do not send candidate identity documents, phone numbers, email addresses, salary details or other personal data unless the provider's contractual/privacy terms and the product's legal basis explicitly permit it.
- Treat model output as a risk signal with version, timestamp and explanation. Never auto-reject or blacklist from a model score.
- Preserve a deterministic fallback when the provider is unavailable.
- Log provider failures without logging API keys or full offer documents.

The API guide's sentiment-analysis example is not a valid fraud classifier: positive/negative sentiment labels cannot reliably mean genuine/fraudulent. Do not deploy it as a decision engine.

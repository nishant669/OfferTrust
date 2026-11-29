import { describe, expect, it, vi } from 'vitest';
import {
  analyzeOfferWithOptionalAI,
  detectDuplicateOffer,
  evaluateOfferRiskDeterministic,
  extractOfferDetails,
  SCANNER_DEMO_PRESETS
} from '../utils/aiEngine';
import {
  createChainedAuditEntry,
  generateOfferHash,
  sha256Hex,
  verifyAuditChain
} from '../utils/crypto';
import { sanitizeEmail, sanitizeMultilineText, sanitizeText } from '../utils/sanitize';
import {
  downloadOfferCertificate,
  formatINR,
  formatTimestamp,
  getBadgeClasses,
  shortHash,
  toLpa
} from '../utils/formatters';
import { GENESIS_HASH, INITIAL_OFFERS } from '../data/seedData';

describe('Cryptographic Hashing & Audit Chain', () => {
  it('computes deterministic 64-char SHA-256 digests and detects input changes', async () => {
    const h1 = await sha256Hex('VeriOffer-2026-Test');
    const h2 = await sha256Hex('VeriOffer-2026-Test');
    const h3 = await sha256Hex('VeriOffer-2026-Tampered');

    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);

    const offerHashA = await generateOfferHash({
      offerId: 'VO-2026-1001',
      candidateEmail: 'ananya@iitb.ac.in',
      company: 'Atlassian',
      role: 'SDE-1',
      totalCtc: 3400000,
      fixedPay: 2600000,
      variablePay: 800000,
      documentText: 'Official offer letter'
    });
    const offerHashB = await generateOfferHash({
      offerId: 'VO-2026-1001',
      candidateEmail: 'ananya@iitb.ac.in',
      company: 'Atlassian',
      role: 'SDE-1',
      totalCtc: 3400000,
      fixedPay: 2600000,
      variablePay: 800000,
      documentText: 'Official offer letter'
    });
    expect(offerHashA).toBe(offerHashB);
  });

  it('verifies valid chained SHA-256 audit trails and catches tampering', async () => {
    const e1 = await createChainedAuditEntry({
      previousHash: GENESIS_HASH,
      actorRole: 'hr',
      actorName: 'Flipkart HR',
      action: 'OFFER_ISSUED',
      targetId: 'VO-2026-4102',
      details: 'Issued official offer',
      timestamp: '2026-11-20T10:00:00.000Z'
    });
    const e2 = await createChainedAuditEntry({
      previousHash: e1.currentHash,
      actorRole: 'candidate',
      actorName: 'Ananya Verma',
      action: 'CONSENT_UPDATED',
      targetId: 'VO-2026-4102',
      details: 'Enabled competing offer check',
      timestamp: '2026-11-20T10:05:00.000Z'
    });

    const validCheck = await verifyAuditChain([e1, e2]);
    expect(validCheck.valid).toBe(true);
    expect(validCheck.checkedCount).toBe(2);

    // Tamper with details without recomputing hash
    const tampered = [e1, { ...e2, details: 'Tampered salary change' }];
    const tamperedCheck = await verifyAuditChain(tampered);
    expect(tamperedCheck.valid).toBe(false);
    expect(tamperedCheck.brokenIndex).toBe(1);

    // Broken link check and empty chain check
    const brokenLinkCheck = await verifyAuditChain([e1, { ...e2, previousHash: 'wrong-prev' }]);
    expect(brokenLinkCheck.valid).toBe(false);
    const emptyCheck = await verifyAuditChain([]);
    expect(emptyCheck.valid).toBe(false);
  });
});

describe('AI OCR Extractor, Fraud Risk & Duplicate Engine', () => {
  it('scores genuine offer with low risk and no critical flags', async () => {
    const res = await analyzeOfferWithOptionalAI({
      rawText: SCANNER_DEMO_PRESETS.genuine.text,
      fileName: SCANNER_DEMO_PRESETS.genuine.fileName,
      existingOffers: INITIAL_OFFERS
    });

    expect(res.parsed.company).toBe('Atlassian');
    expect(res.parsed.totalCtc).toBe(3400000);
    expect(res.parsed.fixedPay).toBe(2600000);
    expect(res.parsed.variablePay).toBe(800000);
    expect(res.riskScore).toBeLessThan(20);
    expect(res.flags).toHaveLength(0);
    expect(res.duplicateCheck.isDuplicate).toBe(false);
  });

  it('flags spoofed HR domain, CTC math mismatch, and advance-fee scams on fake offer', async () => {
    const res = await analyzeOfferWithOptionalAI({
      rawText: SCANNER_DEMO_PRESETS.fake.text,
      fileName: SCANNER_DEMO_PRESETS.fake.fileName,
      existingOffers: INITIAL_OFFERS
    });

    const codes = res.flags.map((f) => f.code);
    expect(codes).toContain('SPOOFED_FREE_DOMAIN');
    expect(codes).toContain('CTC_MATH_MISMATCH');
    expect(codes).toContain('ADVANCE_FEE_SIGNAL');
    expect(codes).toContain('MISSING_SIGNATURE');
    expect(res.riskScore).toBeGreaterThanOrEqual(70);
    expect(res.riskLevel).toBe('Critical');
  });

  it('detects duplicate offers by Offer ID, SHA-256 hash, or Candidate + Company + Role', () => {
    const parsed = extractOfferDetails(SCANNER_DEMO_PRESETS.duplicate.text);
    const dupByIdAndComposite = detectDuplicateOffer(
      { ...parsed, documentHash: 'unique-new-hash' },
      INITIAL_OFFERS
    );
    expect(dupByIdAndComposite.isDuplicate).toBe(true);
    expect(dupByIdAndComposite.matchedOfferIds).toContain('VO-2026-4102');

    const dupByHash = detectDuplicateOffer(
      {
        offerId: 'VO-2026-9999',
        candidateEmail: 'someone.else@iitb.ac.in',
        company: 'OtherCo',
        role: 'Analyst',
        documentHash: INITIAL_OFFERS[0].documentHash
      },
      INITIAL_OFFERS
    );
    expect(dupByHash.isDuplicate).toBe(true);
    expect(dupByHash.matchedOfferIds).toContain('VO-2026-4102');
  });

  it('detects CTC arithmetic mismatch independently in deterministic evaluator', () => {
    const risk = evaluateOfferRiskDeterministic(
      {
        company: 'Flipkart',
        role: 'SDE-1',
        totalCtc: 5000000,
        fixedPay: 2000000,
        variablePay: 500000,
        hrEmail: 'campus@flipkart.com',
        hasSignature: true
      },
      'Flipkart offer',
      INITIAL_OFFERS
    );

    expect(risk.flags.some((f) => f.code === 'CTC_MATH_MISMATCH')).toBe(true);
  });

  it('falls back safely to deterministic engine when live AI fetch fails', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));

    try {
      const res = await analyzeOfferWithOptionalAI({
        rawText: SCANNER_DEMO_PRESETS.genuine.text,
        existingOffers: INITIAL_OFFERS,
        aiConfig: { provider: 'openai', apiKey: 'session-test-key' }
      });

      expect(res.analysisMode).toMatch(/Safe Fallback/i);
      expect(res.parsed.company).toBe('Atlassian');
      expect(res.documentHash).toMatch(/^[a-f0-9]{64}$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('uses live OpenAI and Gemini responses when session key succeeds', async () => {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Live OpenAI verification complete.' } }]
      })
    });

    try {
      const openAiRes = await analyzeOfferWithOptionalAI({
        rawText: SCANNER_DEMO_PRESETS.genuine.text,
        existingOffers: INITIAL_OFFERS,
        aiConfig: { provider: 'openai', apiKey: 'session-key-1' }
      });
      expect(openAiRes.analysisMode).toMatch(/Live AI \(openai\)/i);
      expect(openAiRes.aiSummary).toContain('Live OpenAI verification complete.');

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'Live Gemini verification complete.' }] } }]
        })
      });

      const geminiRes = await analyzeOfferWithOptionalAI({
        rawText: SCANNER_DEMO_PRESETS.genuine.text,
        existingOffers: INITIAL_OFFERS,
        aiConfig: { provider: 'gemini', apiKey: 'session-key-2' }
      });
      expect(geminiRes.analysisMode).toMatch(/Live AI \(gemini\)/i);
      expect(geminiRes.aiSummary).toContain('Live Gemini verification complete.');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('Formatters & Certificate Export Utilities', () => {
  it('formats INR, LPA, hashes, timestamps, badges, and exports offer certificate', () => {
    expect(formatINR(2850000)).toContain('28,50,000');
    expect(formatINR(2850000, true)).toBe('₹28.50 LPA');
    expect(formatINR(0)).toBe('₹0');
    expect(toLpa(1440000)).toBe(14.4);
    expect(toLpa(-10)).toBe(0);
    expect(shortHash('abcdef1234567890abcdef1234567890', 4)).toBe('abcd...7890');
    expect(shortHash('short', 4)).toBe('short');
    expect(formatTimestamp('')).toBe('—');
    expect(formatTimestamp('not-a-date')).toBe('not-a-date');

    expect(getBadgeClasses('Verified')).toContain('emerald');
    expect(getBadgeClasses('Pending Verification')).toContain('amber');
    expect(getBadgeClasses('Rejected')).toContain('rose');
    expect(getBadgeClasses('Expired')).toContain('slate');

    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    downloadOfferCertificate(INITIAL_OFFERS[0]);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');

    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
    clickSpy.mockRestore();
  });
});

describe('Input Sanitization Security Guards', () => {
  it('strips script tags, HTML markup, and javascript URIs', () => {
    const dirty = '<script>alert(1)</script><b>Atlassian</b> javascript:evil()';
    const clean = sanitizeText(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('<b>');
    expect(clean.toLowerCase()).not.toContain('javascript:');
    expect(clean).toContain('Atlassian');

    const multiline = sanitizeMultilineText('<img src=x onerror=alert(1)>\nOffer ID: VO-2026-1111');
    expect(multiline).not.toContain('<img');
    expect(multiline).toContain('VO-2026-1111');

    expect(sanitizeEmail('  Ananya.Verma@IITB.AC.IN  ')).toBe('ananya.verma@iitb.ac.in');
  });
});

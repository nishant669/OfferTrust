import test from 'node:test';
import assert from 'node:assert/strict';
import { hashDocument, textSimilarity } from '../src/services/duplicateService.js';
import { analyzeOfferText } from '../src/services/verify.js';
import { inspectCompanyDomain } from '../src/services/domainService.js';

test('SHA-256 document hash is stable and changes with content', () => {
  assert.equal(hashDocument(Buffer.from('offer')), hashDocument(Buffer.from('offer')));
  assert.notEqual(hashDocument(Buffer.from('offer')), hashDocument(Buffer.from('different')));
});

test('text similarity recognizes near-identical extracted text', () => {
  const a = 'Dear candidate this is an official employment offer for software engineer position with annual compensation';
  const b = 'Dear candidate this is an official employment offer for software engineer position with annual compensation package';
  assert.ok(textSimilarity(a, b) > 0.65);
  assert.equal(textSimilarity('', b), 0);
});

test('offer analysis reports transparent risk indicators, not a fraud verdict', () => {
  const result = analyzeOfferText('Pay a registration fee immediately to receive your employment offer');
  assert.ok(result.flags.length > 0);
  assert.ok(['review', 'high'].includes(result.riskLevel));
  assert.match(result.disclaimer, /not determine/i);
});

test('public mailbox domain is never treated as verified company affiliation', async () => {
  const result = await inspectCompanyDomain('person@gmail.com', 'gmail.com');
  assert.equal(result.status, 'INCONCLUSIVE');
  assert.equal(result.domainMatches, true);
});

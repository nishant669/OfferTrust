import crypto from 'node:crypto';

export const hashDocument = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
function normalize(text = '') {
  return String(text).toLowerCase().replace(/[^a-z0-9₹]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function shingles(text, size = 4) {
  const words = normalize(text).split(' ').filter(Boolean);
  const out = new Set();
  if (words.length <= size) { if (words.length) out.add(words.join(' ')); return out; }
  for (let i = 0; i <= words.length - size; i++) out.add(words.slice(i, i + size).join(' '));
  return out;
}
export function textSimilarity(a, b) {
  const A = shingles(a), B = shingles(b);
  if (!A.size || !B.size) return 0;
  let intersection = 0;
  for (const item of A) if (B.has(item)) intersection++;
  return intersection / (A.size + B.size - intersection);
}

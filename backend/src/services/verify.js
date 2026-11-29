export function analyzeOfferText(text = '') {
  const t = String(text).toLowerCase();
  const flags = [];
  const paymentPattern = /\b(registration fee|security deposit|processing fee|training fee|placement fee|pay money|transfer money|pay to receive|deposit amount|refundable fee)\b/;
  if (paymentPattern.test(t)) flags.push('Possible candidate payment request detected. Never pay a recruitment fee; independently review the original wording.');
  if (/\b(urgent|within 24 hours|immediately|act now|limited time)\b/.test(t)) flags.push('Pressure-oriented wording detected; context and sender must be checked.');
  if (!/\b(offer|appointment|employment|joining)\b/.test(t)) flags.push('Expected employment-offer terminology was not detected.');
  if (!/\b(salary|ctc|compensation|remuneration|pay structure)\b/.test(t)) flags.push('Compensation information was not detected in extracted text.');
  if (!/\b(interview|discussion|selection|assessment)\b/.test(t)) flags.push('No interview or selection-process reference was detected; this is not proof of fraud.');
  const riskLevel = flags.length >= 3 ? 'high' : flags.length ? 'review' : 'low';
  return {
    flags, riskLevel,
    disclaimer: 'Automated text indicators are triage signals only. They do not determine whether an offer, company or person is genuine.'
  };
}

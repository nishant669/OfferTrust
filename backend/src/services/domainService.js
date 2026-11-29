import dns from 'node:dns/promises';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com','yahoo.com','yahoo.in','outlook.com','hotmail.com','live.com',
  'icloud.com','proton.me','protonmail.com','rediffmail.com'
]);
function normalizeDomain(value = '') {
  return String(value).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split(':')[0];
}
export async function inspectCompanyDomain(email, claimedDomain) {
  const emailDomain = normalizeDomain(String(email).split('@')[1] || '');
  const companyDomain = normalizeDomain(claimedDomain);
  if (!emailDomain || !companyDomain || !String(email).includes('@')) {
    const error = new Error('A valid email and company domain are required.');
    error.status = 400; throw error;
  }
  if (FREE_EMAIL_DOMAINS.has(emailDomain)) {
    return {
      status: emailDomain === companyDomain ? 'INCONCLUSIVE' : 'MISMATCH',
      emailDomain, companyDomain, domainMatches: emailDomain === companyDomain,
      hasMX: false, hasA: false,
      limitations: ['A public email provider cannot establish company affiliation.', 'A company may use a different legitimate email domain.']
    };
  }
  const [mx, a] = await Promise.allSettled([dns.resolveMx(emailDomain), dns.resolve(emailDomain)]);
  const hasMX = mx.status === 'fulfilled' && mx.value.length > 0;
  const hasA = a.status === 'fulfilled' && a.value.length > 0;
  const domainMatches = emailDomain === companyDomain;
  return {
    status: !domainMatches ? 'MISMATCH' : 'INCONCLUSIVE',
    emailDomain, companyDomain, domainMatches, hasMX, hasA,
    mxHosts: hasMX ? mx.value.slice(0, 5).map(x => x.exchange) : [],
    limitations: [
      'DNS records show that a domain exists and can receive email; they do not prove that the sender works for the named company.',
      'A matching domain is a supporting signal only. Independent company and recruiter authorization checks are still required.'
    ]
  };
}

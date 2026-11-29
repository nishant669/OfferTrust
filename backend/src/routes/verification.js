import { Router } from 'express';
import { protect, allow } from '../middleware/auth.js';
import { inspectCompanyDomain } from '../services/domainService.js';
import { User } from '../models.js';
import { audit } from '../utils/audit.js';

const router = Router();
router.post('/company-domain', protect, allow('hr'), async (req, res, next) => {
  try {
    const claimedDomain = String(req.body.companyDomain || req.user.companyDomain || '').trim();
    if (!claimedDomain) return res.status(400).json({ message: 'Provide the company email domain, for example company.com.' });
    const result = await inspectCompanyDomain(req.user.email, claimedDomain);
    const domainStatus = result.domainMatches ? 'inconclusive' : 'mismatch';
    const user = await User.findByIdAndUpdate(req.user._id, {
      companyDomain: claimedDomain.toLowerCase(),
      domainVerification: {
        status: domainStatus, checkedAt: new Date(), hasMx: result.hasMX,
        hasA: result.hasA, checkedDomain: result.emailDomain
      }
    }, { new: true }).select('-password');
    await audit(req.user._id, 'COMPANY_DOMAIN_CHECKED', 'User', req.user._id, JSON.stringify({
      emailDomain: result.emailDomain, claimedDomain: result.companyDomain,
      domainMatches: result.domainMatches, hasMX: result.hasMX
    }));
    res.json({
      message: 'Domain signals checked. This is not proof of company ownership or recruiter authorization.',
      result, account: { companyDomain: user.companyDomain, domainVerification: user.domainVerification }
    });
  } catch (e) { next(e); }
});
export default router;

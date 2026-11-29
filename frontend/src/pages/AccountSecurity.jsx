import { useState } from 'react';
import { ShieldCheck, MailCheck, Globe } from 'lucide-react';
import api from '../api';
import { useAuth } from '../state/AuthContext';
import toast from 'react-hot-toast';

export default function AccountSecurity() {
  const { user } = useAuth();
  const [otp, setOtp] = useState('');
  const [domain, setDomain] = useState(user?.companyDomain || user?.companyEmail?.split('@')[1] || '');
  const [busy, setBusy] = useState(false);
  const [domainResult, setDomainResult] = useState(null);
  const sendOtp = async () => {
    setBusy(true);
    try { const { data } = await api.post('/auth/send-otp'); toast.success(data.message); }
    catch (e) { toast.error(e.response?.data?.message || 'Could not send verification code'); }
    finally { setBusy(false); }
  };
  const verifyOtp = async e => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post('/auth/verify-otp', { otp }); toast.success(data.message); setOtp(''); window.location.reload(); }
    catch (e) { toast.error(e.response?.data?.message || 'Email verification failed'); }
    finally { setBusy(false); }
  };
  const checkDomain = async e => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post('/verify/company-domain', { companyDomain: domain }); setDomainResult(data.result); toast.success('Domain signals checked'); }
    catch (e) { toast.error(e.response?.data?.message || 'Domain check failed'); }
    finally { setBusy(false); }
  };
  return <div className="page narrow">
    <div className="page-heading"><div><span className="eyebrow">ACCOUNT TRUST</span><h1>Account verification</h1><p>Verify mailbox access and review company-domain signals.</p></div></div>
    <section className="panel admin-section">
      <div className="panel-head"><div><h3><MailCheck size={16}/> Email ownership</h3><p>{user?.email}</p></div><span className={`status ${user?.emailVerified?'verified':'pending'}`}>{user?.emailVerified?'Verified':'Not verified'}</span></div>
      {!user?.emailVerified && <><p className="muted">A one-time code verifies access to this mailbox. It does not establish employment or recruiter authority.</p><button className="secondary" disabled={busy} onClick={sendOtp}>Send verification code</button><form className="stack-form admin-section" onSubmit={verifyOtp}><label>Six-digit code<input inputMode="numeric" maxLength="6" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))} required/></label><button className="primary" disabled={busy || otp.length!==6}>Verify email</button></form></>}
    </section>
    {user?.role==='hr' && <section className="panel admin-section">
      <div className="panel-head"><div><h3><Globe size={16}/> Company email-domain signals</h3><p>Check DNS records and compare the logged-in email domain.</p></div></div>
      <form className="stack-form" onSubmit={checkDomain}><label>Claimed company domain<input value={domain} onChange={e=>setDomain(e.target.value)} placeholder="example.com" required/></label><button className="primary" disabled={busy || !user?.emailVerified}>Check domain</button></form>
      {domainResult && <div className="notice admin-section"><div><b>Result: {domainResult.status}</b><span>Mailbox domain: {domainResult.emailDomain} · Claimed domain: {domainResult.companyDomain} · Match: {domainResult.domainMatches?'Yes':'No'} · MX: {domainResult.hasMX?'Found':'Not found'} · A: {domainResult.hasA?'Found':'Not found'}<br/>This result is supporting technical evidence only. Admin must independently confirm the company and recruiter.</span></div></div>}
    </section>}
    <div className="notice admin-section"><ShieldCheck/><div><b>Verification is layered</b><span>Email access, DNS records, company registration and recruiter authorization are different checks. OfferTrust does not treat one as proof of the others.</span></div></div>
  </div>;
}

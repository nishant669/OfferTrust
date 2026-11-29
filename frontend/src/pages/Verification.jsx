import { useEffect, useState } from 'react';
import { ShieldCheck, UserRoundCheck, MessageCircleQuestion, Fingerprint, PhoneCall, Video, Laptop } from 'lucide-react';
import api from '../api';
import toast from 'react-hot-toast';
const meta={
 pile:['Pile check','Find duplicate contact details and near-identical candidate records.'],
 background:['Background questions','Answer two questions about information you supplied in your profile or CV.'],
 anchor:['Anchor question','Respond to the same role-related question at each interview stage.'],
 identity:['Live identity check','Arrange a consent-based live or in-person identity check.'],
 referee:['Referee call','Authorize a reference check with an independently verified contact.'],
 recording:['Recording consent','Manage consent for a recorded verification or interview.'],
 equipment:['Equipment verification','Confirm company equipment delivery or handover where applicable.']
};
const icons={pile:ShieldCheck,background:MessageCircleQuestion,anchor:Fingerprint,identity:UserRoundCheck,referee:PhoneCall,recording:Video,equipment:Laptop};
export default function Verification(){
 const [checks,setChecks]=useState([]);const [selected,setSelected]=useState(null);const [response,setResponse]=useState('');const [consent,setConsent]=useState(false);const [busy,setBusy]=useState(false);
 const load=()=>api.get('/candidate/checks').then(r=>setChecks(r.data.checks));useEffect(()=>{load();},[]);
 const submit=async e=>{e.preventDefault();setBusy(true);try{await api.post(`/candidate/checks/${selected._id}/submit`,{response,consent});toast.success('Submitted for review');setSelected(null);setResponse('');setConsent(false);load();}catch(e){toast.error(e.response?.data?.message||'Could not submit');}finally{setBusy(false);}};
 return <div className="page"><div className="page-heading"><div><span className="eyebrow">CANDIDATE TRUST</span><h1>Verification checks</h1><p>Complete applicable checks with clear consent and a human review process.</p></div><div className="trust-score"><b>{checks.filter(c=>c.status==='Passed').length}/{checks.length||7}</b><small>Passed checks</small></div></div><div className="notice"><ShieldCheck/><div><b>Your privacy matters</b><span>Some checks are optional or may not apply. A missing check or inability to verify is not proof of misconduct.</span></div></div><div className="check-grid">{checks.map(c=>{const Icon=icons[c.checkType];return <article className="check-card" key={c._id}><div className="check-icon"><Icon/></div><div className="check-title"><h3>{meta[c.checkType][0]}</h3><span className={`status ${c.status.toLowerCase().replaceAll(' ','-')}`}>{c.status}</span></div><p>{meta[c.checkType][1]}</p>{c.reviewerNotes&&<small className="muted">Reviewer: {c.reviewerNotes}</small>}<button className="secondary full-btn" onClick={()=>{setSelected(c);setResponse(c.response||'');setConsent(c.consent||false);}}>Open check</button></article>;})}</div>{selected&&<div className="modal-backdrop"><form className="modal" onSubmit={submit}><button type="button" className="modal-close" onClick={()=>setSelected(null)}>×</button><span className="eyebrow">CANDIDATE VERIFICATION</span><h2>{meta[selected.checkType][0]}</h2><p>{meta[selected.checkType][1]}</p><label>Information / response<textarea value={response} onChange={e=>setResponse(e.target.value)} rows="5" placeholder="Provide the requested information or explain if this check is not applicable."/></label>{['identity','referee','recording','equipment'].includes(selected.checkType)&&<label className="consent-line"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I consent to this specific verification activity.</label>}<button className="primary full" disabled={busy}>{busy?'Submitting…':'Submit for review'}</button></form></div>}</div>;
}

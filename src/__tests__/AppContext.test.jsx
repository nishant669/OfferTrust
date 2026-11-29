import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProvider, useApp } from '../context/AppContext';

function wrapper({ children }) {
  return <AppProvider>{children}</AppProvider>;
}

describe('AppContext RBAC, Consent, Fraud, Appeals & Audit Chain', () => {
  it('enforces HR role for issuing offers and chains SHA-256 audit entries', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    await waitFor(() => {
      expect(result.current.auditTrail.length).toBeGreaterThan(0);
    });

    // Candidate cannot issue official HR offer
    let blocked;
    await act(async () => {
      blocked = await result.current.issueOfficialOffer({
        candidateEmail: 'ananya.verma@iitb.ac.in',
        role: 'SDE-1',
        totalCtc: 3000000,
        fixedPay: 2500000,
        variablePay: 500000
      });
    });
    expect(blocked.ok).toBe(false);

    // Switch to HR and issue official SHA-256 signed offer
    act(() => {
      result.current.switchRole('hr');
    });

    let issued;
    await act(async () => {
      issued = await result.current.issueOfficialOffer({
        candidateEmail: 'ananya.verma@iitb.ac.in',
        candidateName: 'Ananya Verma',
        role: 'Platform Engineer',
        totalCtc: 3200000,
        fixedPay: 2700000,
        variablePay: 500000,
        joiningDate: '2026-07-20'
      });
    });

    expect(issued.ok).toBe(true);
    expect(issued.offer.verificationStatus).toBe('Verified');
    expect(issued.offer.documentHash).toMatch(/^[a-f0-9]{64}$/);

    const chainCheck = await act(async () => result.current.verifyFullAuditChain());
    expect(chainCheck.valid).toBe(true);
  });

  it('handles HR verification approval and requires mandatory reason on rejection', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    await waitFor(() => {
      expect(result.current.pendingVerificationQueue.length).toBeGreaterThanOrEqual(2);
    });

    act(() => {
      result.current.switchRole('hr');
    });

    const targetId = result.current.pendingVerificationQueue[0].offerId;

    // Rejection without reason must fail
    let missingReasonRes;
    await act(async () => {
      missingReasonRes = await result.current.verifyPendingOffer(targetId, 'Rejected', '');
    });
    expect(missingReasonRes.ok).toBe(false);

    // Approval succeeds
    let approvedRes;
    await act(async () => {
      approvedRes = await result.current.verifyPendingOffer(
        targetId,
        'Verified',
        'Verified against HR ledger'
      );
    });
    expect(approvedRes.ok).toBe(true);
    expect(
      result.current.offers.find((o) => o.offerId === targetId)?.verificationStatus
    ).toBe('Verified');
  });

  it('strictly enforces candidate privacy consent before HR competing-offer lookup', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    await waitFor(() => {
      expect(result.current.offers.length).toBeGreaterThanOrEqual(7);
    });

    // Switch to HR and inspect Ananya's Flipkart offer VO-2026-4102 (initially locked)
    act(() => {
      result.current.switchRole('hr');
    });

    const initialLookup = result.current.checkCandidateCompetingOffers('ananya.verma@iitb.ac.in');
    const flipkartEntry = initialLookup.results.find((r) => r.offerId === 'VO-2026-4102');
    expect(flipkartEntry.locked).toBe(true);
    expect(flipkartEntry.totalCtc).toBeUndefined();

    // Switch back to Candidate and unlock competing check (without salary share)
    act(() => {
      result.current.switchRole('candidate');
    });

    await act(async () => {
      await result.current.toggleOfferConsent('VO-2026-4102', 'consentCompetingCheck');
    });

    act(() => {
      result.current.switchRole('hr');
    });

    const unlockedNoSalary = result.current.checkCandidateCompetingOffers('ananya.verma@iitb.ac.in');
    const unlockedEntry = unlockedNoSalary.results.find((r) => r.offerId === 'VO-2026-4102');
    expect(unlockedEntry.locked).toBe(false);
    expect(unlockedEntry.company).toBe('Flipkart');
    expect(unlockedEntry.salaryAuthorized).toBe(false);
    expect(unlockedEntry.totalCtc).toBeNull();
  });

  it('executes full fraud report -> admin investigation -> blacklist -> appeal approval & rejection', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    await waitFor(() => {
      expect(result.current.auditTrail.length).toBeGreaterThan(0);
    });

    // Candidate submits fraud report (must start Under Investigation, never instant blacklist)
    let reportRes;
    await act(async () => {
      reportRes = await result.current.submitFraudReport({
        targetType: 'Company',
        targetName: 'FakeTech Pvt Ltd',
        offerId: 'VO-2026-0001',
        fraudType: 'Fake Letter',
        evidence: 'Demanded onboarding payment from personal UPI address.'
      });
    });
    expect(reportRes.ok).toBe(true);
    expect(reportRes.report.status).toBe('Under Investigation');

    // Switch to Placement Admin and blacklist with mandatory reason
    act(() => {
      result.current.switchRole('admin');
    });

    let blacklistRes;
    await act(async () => {
      blacklistRes = await result.current.adjudicateFraudReport(
        reportRes.report.id,
        'Blacklist',
        'Verified fraudulent UPI demand and forged CIN number.'
      );
    });
    expect(blacklistRes.ok).toBe(true);
    expect(blacklistRes.blacklistEntry.status).toBe('Blacklisted');

    // Entity submits formal appeal
    const blId = blacklistRes.blacklistEntry.id;
    await act(async () => {
      await result.current.submitAppeal(
        blId,
        'Our official domain was spoofed by an unauthorized agency; attaching police complaint.'
      );
    });

    // Admin approves appeal -> entity reinstated
    await act(async () => {
      await result.current.adjudicateAppeal(
        blId,
        'Approve',
        'Police FIR and domain ownership verified; entity reinstated.'
      );
    });
    expect(result.current.blacklist.find((b) => b.id === blId)?.appealStatus).toBe(
      'Appeal Approved (Reinstated)'
    );

    // Also test Appeal Rejected on seeded BL-2026-014
    await act(async () => {
      await result.current.adjudicateAppeal(
        'BL-2026-014',
        'Reject',
        'Forensic PDF metadata confirmed local salary alteration.'
      );
    });
    expect(result.current.blacklist.find((b) => b.id === 'BL-2026-014')?.appealStatus).toBe(
      'Appeal Rejected'
    );

    // Verify full SHA-256 audit chain remains unbroken
    const chainCheck = await act(async () => result.current.verifyFullAuditChain());
    expect(chainCheck.valid).toBe(true);
  });

  it('strips candidate PII and salary details from Public Verify Lookup', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    const lookup = result.current.publicVerifyOffer('VO-2026-4102');
    expect(lookup.found).toBe(true);
    expect(lookup.company).toBe('Flipkart');
    expect(lookup.verificationStatus).toBe('Verified');
    expect(lookup.candidateName).toBeUndefined();
    expect(lookup.candidateEmail).toBeUndefined();
    expect(lookup.totalCtc).toBeUndefined();
    expect(lookup.fixedPay).toBeUndefined();

    // Expired offer lookup also preserves status without exposing PII
    const expiredLookup = result.current.publicVerifyOffer('VO-2026-3910');
    expect(expiredLookup.found).toBe(true);
    expect(expiredLookup.verificationStatus).toBe('Expired');
    expect(expiredLookup.candidateEmail).toBeUndefined();
  });

  it('verifies corporate HR domains against official registry', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    await waitFor(() => {
      expect(result.current.auditTrail.length).toBeGreaterThan(0);
    });

    let validDomain;
    await act(async () => {
      validDomain = await result.current.verifyCorporateDomain('Flipkart', 'talent@flipkart.com');
    });
    expect(validDomain.verified).toBe(true);

    let spoofedDomain;
    await act(async () => {
      spoofedDomain = await result.current.verifyCorporateDomain('Flipkart', 'hr@gmail.com');
    });
    expect(spoofedDomain.verified).toBe(false);
  });
});

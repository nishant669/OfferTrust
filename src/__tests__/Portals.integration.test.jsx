import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { ErrorBoundary } from '../components/ErrorBoundary';

function BrokenChild() {
  throw new Error('Simulated UI failure');
}

describe('VeriOffer Portals Integration & Accessibility', () => {
  it('switches roles smoothly via 1-Click Role Switcher without crashes', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('Candidate Portal')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ananya Verma' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'HR / Company' }));
    expect(
      await screen.findByText(/Flipkart — Talent & Offer Governance/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Placement Admin' }));
    expect(
      await screen.findByText(/Fraud Investigation, Blacklist & Appeals Ledger/i)
    ).toBeInTheDocument();
  });

  it('runs AI scanner 1-click presets and submits scanned offer into verification queue', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Sample Fake / Tampered Offer' }));
    expect(await screen.findByText(/SPOOFED_FREE_DOMAIN:/i)).toBeInTheDocument();
    expect(screen.getByText(/CTC_MATH_MISMATCH:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sample Duplicate Offer' }));
    expect(await screen.findByText(/Automated Duplicate Offer Alert/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sample Genuine Offer' }));
    expect(
      await screen.findByText(/All deterministic checks passed/i)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Submit Offer to Verification Queue/i })
    );
    expect(
      await screen.findByText(/hashed \(SHA-256\) and queued for verification/i)
    ).toBeInTheDocument();
  });

  it('enforces HR consent lock vs unlock flow and dispatches live consent notification', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Go to HR portal and look up Ananya Verma
    await user.click(screen.getByRole('button', { name: 'HR / Company' }));
    const checkBtn = await screen.findByRole('button', { name: 'Check Offers' });
    await user.click(checkBtn);

    expect(await screen.findAllByText(/Restricted by Candidate Privacy/i)).not.toHaveLength(0);

    // HR sends consent request
    await user.click(screen.getByRole('button', { name: /Request Candidate Consent/i }));

    // Switch to Candidate and unlock VO-2026-4102 competing offer check
    await user.click(screen.getByRole('button', { name: 'Candidate' }));
    const lockButtons = await screen.findAllByRole('button', { name: 'Locked' });
    await user.click(lockButtons[0]);

    // Switch back to HR and re-check
    await user.click(screen.getByRole('button', { name: 'HR / Company' }));
    await user.click(await screen.findByRole('button', { name: 'Check Offers' }));

    expect(
      await screen.findByText(/Competing offer confirmed; compensation breakdown hidden/i)
    ).toBeInTheDocument();
  });

  it('issues official SHA-256 offer and verifies/rejects pending queue in HR Portal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'HR / Company' }));

    // Issue official SHA-256 signed offer
    const issueBtn = await screen.findByRole('button', {
      name: /Issue & SHA-256 Sign Official Offer/i
    });
    await user.click(issueBtn);
    expect(await screen.findByText(/signed with SHA-256 and sent/i)).toBeInTheDocument();

    // Verify a pending offer in the queue
    const pendingSection = screen.getByRole('region', { name: /Pending Verification Queue/i });
    const verifyButtons = within(pendingSection).getAllByRole('button', {
      name: /Verify & Sign/i
    });
    await user.click(verifyButtons[0]);
    expect(await screen.findByText(/verified & signed/i)).toBeInTheDocument();
  });

  it('performs Public Verify Lookup without leaking candidate PII or salary and verifies SHA-256 chain', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Verify & Audit Trail/i }));

    const verifyRegion = await screen.findByRole('region', {
      name: /Public Offer Authenticity Lookup/i
    });
    const input = within(verifyRegion).getByLabelText(/Enter Unique Offer ID or SHA-256 Hash/i);
    await user.clear(input);
    await user.type(input, 'VO-2026-4102');
    await user.click(within(verifyRegion).getByRole('button', { name: /Verify Authenticity/i }));

    expect(await within(verifyRegion).findByText(/Verified Corporate Issuer/i)).toBeInTheDocument();
    expect(within(verifyRegion).queryByText(/28,50,000/)).not.toBeInTheDocument();
    expect(within(verifyRegion).queryByText(/ananya\.verma@iitb\.ac\.in/i)).not.toBeInTheDocument();
    expect(within(verifyRegion).queryByText(/Ananya Verma/i)).not.toBeInTheDocument();

    // Verify SHA-256 audit chain integrity
    const auditRegion = screen.getByRole('region', {
      name: /Chained SHA-256 Digital Audit Trail/i
    });
    await user.click(within(auditRegion).getByRole('button', { name: /Verify Chain Integrity/i }));
    expect(
      await within(auditRegion).findByText(/chained SHA-256 audit entries verified cleanly/i)
    ).toBeInTheDocument();
  });

  it('renders Transparency Analytics KPIs and Recharts dashboard with Privacy Shield', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Transparency Analytics/i }));
    expect(
      await screen.findByText(/Strict Anonymized Privacy Shield Active/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Total Verified Offers/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Verified Average CTC vs\. Fixed Pay by Company/i)
    ).toBeInTheDocument();
  });

  it('supports Admin fraud adjudication and Escape-key accessible modal closing', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open AI Settings modal, save session fallback, and verify Escape close
    await user.click(screen.getByRole('button', { name: 'Open AI Settings' }));
    const dialog = await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(dialog).not.toBeInTheDocument();

    // Switch to Admin and adjudicate seeded FR-2026-101
    await user.click(screen.getByRole('button', { name: 'Placement Admin' }));
    const reasonInput = await screen.findByLabelText(/Mandatory Decision Reason for FR-2026-101/i);
    await user.type(reasonInput, 'Confirmed phishing domain and UPI scam evidence.');
    await user.click(screen.getByRole('button', { name: /Confirm Fraud & Blacklist/i }));

    const matches = await screen.findAllByText(
      /Confirmed phishing domain and UPI scam evidence\./i
    );
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  it('handles Sign In modal, Notification Center popover, and Reset Demo Data cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Notification Center popover
    const notifBtn = screen.getByRole('button', { name: /Notifications/i });
    await user.click(notifBtn);
    const notifRegion = await screen.findByRole('region', { name: /Notification Center/i });
    await user.click(within(notifRegion).getByRole('button', { name: /Mark all read/i }));
    await user.keyboard('{Escape}');

    // Sign In / Register modal flow for HR
    await user.click(screen.getByRole('button', { name: /Sign In \/ Register/i }));
    const authDialog = await screen.findByRole('dialog');
    await user.selectOptions(within(authDialog).getByLabelText(/Portal Role/i), 'hr');
    await user.type(within(authDialog).getByLabelText(/Full Name/i), 'Priya Mehta');
    await user.type(within(authDialog).getByLabelText(/Organization Name/i), 'Atlassian');
    await user.type(within(authDialog).getByLabelText(/Email Address/i), 'priya@atlassian.com');
    await user.type(within(authDialog).getByLabelText(/Session Passphrase/i), 'SecurePass2026');
    await user.click(
      within(authDialog).getByRole('button', { name: /Sign In & Activate Role/i })
    );

    expect(
      await screen.findByText(/Atlassian — Talent & Offer Governance/i)
    ).toBeInTheDocument();

    // Reset Demo Data returns to baseline candidate persona
    await user.click(screen.getByRole('button', { name: 'Reset Demo Data' }));
    expect(await screen.findByText(/Demo state reset to baseline/i)).toBeInTheDocument();
  });

  it('submits a fraud report via ReportFraudModal into Under Investigation queue', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Report Fraud/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/Target Email or Entity Name/i),
      'fake.recruiter@gmail.com'
    );
    await user.type(within(dialog).getByLabelText(/Related Offer ID/i), 'VO-2026-7777');
    await user.type(
      within(dialog).getByLabelText(/Evidence & Detailed Description/i),
      'Asked for registration deposit via personal UPI ID.'
    );
    await user.click(within(dialog).getByRole('button', { name: /Submit for Investigation/i }));

    expect(await screen.findByText(/fake\.recruiter@gmail\.com/i)).toBeInTheDocument();
  });

  it('catches rendering crashes inside ErrorBoundary and recovers cleanly', async () => {
    const user = userEvent.setup();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    render(
      <ErrorBoundary onReset={onReset}>
        <BrokenChild />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Workspace Protection Triggered/i);
    await user.click(screen.getByRole('button', { name: /Recover & Reset Demo Workspace/i }));
    expect(onReset).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });

  it('saves and clears AI Settings, validates OfferScanner file upload, and exercises HR domain & rejection flows', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Save and clear AI Settings modal
    await user.click(screen.getByRole('button', { name: 'Open AI Settings' }));
    const aiDialog = await screen.findByRole('dialog');
    await user.type(within(aiDialog).getByLabelText(/Session API Key/i), 'sk-session-123');
    await user.click(within(aiDialog).getByRole('button', { name: /Save Session Settings/i }));
    expect(await screen.findByText(/AI Live/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open AI Settings' }));
    const aiDialog2 = await screen.findByRole('dialog');
    await user.click(within(aiDialog2).getByRole('button', { name: /Clear Key/i }));
    expect(await screen.findByText(/AI Settings/i)).toBeInTheDocument();

    // Upload a valid .txt offer file into OfferScanner
    const fileInput = screen.getByLabelText(/Upload Offer Letter/i);
    const sampleFile = new File(
      ['Company: Atlassian\nRole: SDE-1\nTotal CTC: INR 34,00,000'],
      'sample_offer.txt',
      { type: 'text/plain' }
    );
    await user.upload(fileInput, sampleFile);
    expect(await screen.findByText(/sample_offer\.txt/i)).toBeInTheDocument();

    // HR Portal domain check + reject pending offer with reason
    await user.click(screen.getByRole('button', { name: 'HR / Company' }));
    const verifyDomainBtn = await screen.findByRole('button', { name: /Verify Org Domain/i });
    await user.click(verifyDomainBtn);
    expect(await screen.findByText(/Corporate domain flipkart\.com verified/i)).toBeInTheDocument();

    const rejectInput = screen.getByLabelText(/Mandatory reason if rejecting|Rejection reason for VO-2026-6044/i);
    await user.type(rejectInput, 'Signature hash mismatch in HR system');
    const pendingSection = screen.getByRole('region', { name: /Pending Verification Queue/i });
    const rejectBtns = within(pendingSection).getAllByRole('button', { name: /Reject & Flag/i });
    await user.click(rejectBtns[0]);
    expect(await screen.findByText(/rejected & flagged/i)).toBeInTheDocument();

    // Filter HR registry by source
    const sourceFilterGroup = screen.getByRole('group', { name: /Filter registry by source/i });
    await user.click(within(sourceFilterGroup).getByRole('button', { name: 'HR Issued' }));
    expect(screen.getByText('VO-2026-4102')).toBeInTheDocument();

    // Switch back to Candidate and test Verification Status Filter
    await user.click(screen.getByRole('button', { name: 'Candidate' }));
    const statusFilterGroup = await screen.findByRole('group', {
      name: /Filter offers by verification status/i
    });
    await user.click(within(statusFilterGroup).getByRole('button', { name: 'Verified' }));
    expect(screen.getByText(/Atlassian · SDE-1/i)).toBeInTheDocument();
  });
});

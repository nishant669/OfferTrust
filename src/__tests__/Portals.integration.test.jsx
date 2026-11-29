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
    expect(
      await screen.findByRole('heading', { name: 'Ananya Verma' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'HR / Company' }));
    expect(
      await screen.findByText(/Flipkart — Talent & Offer Governance/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Placement Admin' }));
    expect(
      await screen.findByText(/Fraud Investigation, Blacklist & Appeals Ledger/i)
    ).toBeInTheDocument();
  });

  it('runs AI scanner 1-click presets for genuine, fake, and duplicate offers', async () => {
    const user = userEvent.setup();
    render(<App />);

    const fakeBtn = await screen.findByRole('button', { name: 'Sample Fake / Tampered Offer' });
    await user.click(fakeBtn);
    expect(await screen.findByText(/SPOOFED_FREE_DOMAIN:/i)).toBeInTheDocument();
    expect(screen.getByText(/CTC_MATH_MISMATCH:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sample Duplicate Offer' }));
    expect(await screen.findByText(/Automated Duplicate Offer Alert/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sample Genuine Offer' }));
    expect(await screen.findByText(/All deterministic checks passed/i)).toBeInTheDocument();
  });

  it('enforces HR consent lock vs unlock flow and dispatches live consent notification', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Wait for initial lazy Candidate portal, then go to HR portal and look up Ananya Verma
    await screen.findByRole('heading', { name: 'Ananya Verma' });
    await user.click(screen.getByRole('button', { name: 'HR / Company' }));
    const checkOffersBtn = await screen.findByRole('button', { name: 'Check Offers' });
    await user.click(checkOffersBtn);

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

    // Open AI Settings modal and close via Escape key
    await user.click(screen.getByRole('button', { name: 'Open AI Settings' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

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
});

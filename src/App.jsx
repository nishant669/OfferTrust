import { lazy, Suspense, useCallback, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { useToast } from './context/ToastContext';
import { AISettingsModal } from './components/AISettingsModal';
import { AuthModal } from './components/AuthModal';
import { CandidatePortal } from './components/CandidatePortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReportFraudModal } from './components/ReportFraudModal';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';

const HRPortal = lazy(() =>
  import('./components/HRPortal').then((m) => ({ default: m.HRPortal }))
);
const VerificationAuditPortal = lazy(() =>
  import('./components/VerificationAuditPortal').then((m) => ({
    default: m.VerificationAuditPortal
  }))
);
const TransparencyDashboard = lazy(() =>
  import('./components/TransparencyDashboard').then((m) => ({
    default: m.TransparencyDashboard
  }))
);
const BlacklistAdminPortal = lazy(() =>
  import('./components/BlacklistAdminPortal').then((m) => ({
    default: m.BlacklistAdminPortal
  }))
);

function PortalLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs font-medium text-slate-600 shadow-xs"
    >
      Loading VeriOffer module…
    </div>
  );
}

function ToastRegion() {
  const { toast } = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-50">
      {toast && (
        <div
          role="status"
          className={`pointer-events-auto max-w-sm rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : toast.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

function VeriOfferWorkspace() {
  const { resetDemoData } = useApp();
  const [activeTab, setActiveTab] = useState('candidate');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [reportFraudOpen, setReportFraudOpen] = useState(false);

  const toggleMobileMenu = useCallback(() => setMobileMenuOpen((prev) => !prev), []);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);
  const openAuth = useCallback(() => setAuthOpen(true), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const openAISettings = useCallback(() => setAiSettingsOpen(true), []);
  const closeAISettings = useCallback(() => setAiSettingsOpen(false), []);
  const openReportFraud = useCallback(() => setReportFraudOpen(true), []);
  const closeReportFraud = useCallback(() => setReportFraudOpen(false), []);
  const handleReportSubmitted = useCallback(() => setActiveTab('blacklist'), []);

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'candidate':
        return <CandidatePortal />;
      case 'hr':
        return <HRPortal />;
      case 'verify':
        return <VerificationAuditPortal />;
      case 'analytics':
        return <TransparencyDashboard />;
      case 'blacklist':
        return <BlacklistAdminPortal onOpenReportModal={openReportFraud} />;
      default:
        return <CandidatePortal />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 lg:flex">
      <a href="#main-content" className="sr-skip-link">
        Skip to main content
      </a>

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={closeMobileMenu}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onToggleMobileMenu={toggleMobileMenu}
          onSelectTab={setActiveTab}
          onOpenAuth={openAuth}
          onOpenAISettings={openAISettings}
          onOpenReportFraud={openReportFraud}
        />

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <ErrorBoundary onReset={resetDemoData}>
            <Suspense fallback={<PortalLoadingFallback />}>{renderActiveModule()}</Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <ToastRegion />

      <AuthModal isOpen={authOpen} onClose={closeAuth} onSuccessRedirect={setActiveTab} />
      <AISettingsModal isOpen={aiSettingsOpen} onClose={closeAISettings} />
      <ReportFraudModal
        isOpen={reportFraudOpen}
        onClose={closeReportFraud}
        onSubmitted={handleReportSubmitted}
      />
    </div>
  );
}

/**
 * Root VeriOffer Application component.
 */
export default function App() {
  return (
    <AppProvider>
      <VeriOfferWorkspace />
    </AppProvider>
  );
}

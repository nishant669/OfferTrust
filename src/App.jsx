import { lazy, Suspense, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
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

function VeriOfferWorkspace() {
  const { toast, resetDemoData } = useApp();
  const [activeTab, setActiveTab] = useState('candidate');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [reportFraudOpen, setReportFraudOpen] = useState(false);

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
        return <BlacklistAdminPortal onOpenReportModal={() => setReportFraudOpen(true)} />;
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
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          onSelectTab={setActiveTab}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenAISettings={() => setAiSettingsOpen(true)}
          onOpenReportFraud={() => setReportFraudOpen(true)}
        />

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <ErrorBoundary onReset={resetDemoData}>
            <Suspense fallback={<PortalLoadingFallback />}>{renderActiveModule()}</Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Accessible Live Toast Alert */}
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

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccessRedirect={(tab) => setActiveTab(tab)}
      />

      <AISettingsModal
        isOpen={aiSettingsOpen}
        onClose={() => setAiSettingsOpen(false)}
      />

      <ReportFraudModal
        isOpen={reportFraudOpen}
        onClose={() => setReportFraudOpen(false)}
        onSubmitted={() => setActiveTab('blacklist')}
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

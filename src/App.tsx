import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AccountingPage } from './pages/AccountingPage';
import { AdministrationPage } from './pages/AdministrationPage';
import { AuditPage } from './pages/AuditPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { FinancialReportsPage } from './pages/FinancialReportsPage';
import { LendingPage } from './pages/LendingPage';
import { ManagementPage } from './pages/ManagementPage';
import { MembershipPage } from './pages/MembershipPage';
import { OverviewPage } from './pages/OverviewPage';
import { PortfolioAnalyticsPage } from './pages/PortfolioAnalyticsPage';
import { SavingsPage } from './pages/SavingsPage';
import { ShareCapitalPage } from './pages/ShareCapitalPage';
import { TreasuryPage } from './pages/TreasuryPage';
import { CoopProvider } from './state/coopStore';

function NotFoundPage() {
  return (
    <section className="panel" aria-labelledby="not-found-title">
      <div className="panel-body empty-state">
        <h1 id="not-found-title" className="page-title">
          Route Not Found
        </h1>
        <p className="text-secondary">
          The requested cooperative workspace route does not exist. Select a valid module from navigation or return to Overview.
        </p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: 'var(--space-2)' }}>
          Return to Overview
        </Link>
      </div>
    </section>
  );
}

export function App() {
  return (
    <CoopProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/membership" element={<MembershipPage />} />
            <Route path="/share-capital" element={<ShareCapitalPage />} />
            <Route path="/savings" element={<SavingsPage />} />
            <Route path="/lending" element={<LendingPage />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/accounting" element={<AccountingPage />} />
            <Route path="/treasury" element={<TreasuryPage />} />
            <Route path="/reports" element={<FinancialReportsPage />} />
            <Route path="/analytics" element={<PortfolioAnalyticsPage />} />
            <Route path="/management" element={<ManagementPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/administration" element={<AdministrationPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </CoopProvider>
  );
}

export default App;

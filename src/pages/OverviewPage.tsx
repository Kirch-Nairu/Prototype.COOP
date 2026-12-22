import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CreditCard,
  FilePlus2,
  UserPlus,
} from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { JournalEntryWizard } from '../components/wizards/JournalEntryWizard';
import { LoanApplicationWizard } from '../components/wizards/LoanApplicationWizard';
import { MemberRegistrationWizard } from '../components/wizards/MemberRegistrationWizard';
import { PaymentCollectionWizard } from '../components/wizards/PaymentCollectionWizard';
import { formatPercent, formatPhp } from '../domain/money';
import { useCoop } from '../state/coopStore';

export function OverviewPage() {
  const { state, derived } = useCoop();
  const [chartView, setChartView] = useState<'chart' | 'table'>('chart');
  const [memberWizardOpen, setMemberWizardOpen] = useState(false);
  const [loanWizardOpen, setLoanWizardOpen] = useState(false);
  const [paymentWizardOpen, setPaymentWizardOpen] = useState(false);
  const [journalWizardOpen, setJournalWizardOpen] = useState(false);

  const overdueLoans = state.loans.filter((l) => l.status === 'overdue' || l.daysPastDue > 0);
  const chartData = derived.monthlyCollectionsVsDisbursements;
  const maxVal = Math.max(
    1,
    ...chartData.flatMap((d) => [d.collectionsMinor, d.disbursementsMinor]),
  );

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Executive Cooperative Workspace"
        title="Financial &amp; Operational Overview"
        description={`Consolidated live snapshot for ${state.settings.cooperativeName} as of ${state.settings.reportingDate}. All metrics reconcile directly against the simulated General Ledger.`}
        actions={
          <>
            <button type="button" className="btn btn-primary" onClick={() => setPaymentWizardOpen(true)}>
              <CreditCard size={15} aria-hidden="true" />
              <span>Collect Payment</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setLoanWizardOpen(true)}>
              <FilePlus2 size={15} aria-hidden="true" />
              <span>New Loan</span>
            </button>
            <button type="button" className="btn" onClick={() => setMemberWizardOpen(true)}>
              <UserPlus size={15} aria-hidden="true" />
              <span>Register Member</span>
            </button>
            <button type="button" className="btn" onClick={() => setJournalWizardOpen(true)}>
              <BookOpen size={15} aria-hidden="true" />
              <span>Post Journal</span>
            </button>
          </>
        }
      />

      {/* Top Financial Position KPI Strip */}
      <section aria-label="Key cooperative financial indicators" className="kpi-grid kpi-grid--six">
        <div className="kpi-card">
          <span className="kpi-label">Total Assets</span>
          <span className="kpi-value">{formatPhp(derived.totalAssetsMinor, { compact: true })}</span>
          <span className="kpi-meta num">{formatPhp(derived.totalAssetsMinor)}</span>
        </div>
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Gross Loan Portfolio</span>
          <span className="kpi-value">{formatPhp(derived.grossLoansReceivableMinor, { compact: true })}</span>
          <span className="kpi-meta">{derived.activeAndPastDueLoanCount} open loan accounts</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Paid-Up Share Capital</span>
          <span className="kpi-value">{formatPhp(derived.paidUpShareCapitalMinor, { compact: true })}</span>
          <span className="kpi-meta">{state.members.length} registered members</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cash &amp; Bank Liquidity</span>
          <span className="kpi-value">{formatPhp(derived.totalCashMinor, { compact: true })}</span>
          <span className="kpi-meta">Vault + LandBank operating</span>
        </div>
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Net Surplus (YTD)</span>
          <span className="kpi-value">{formatPhp(derived.currentNetSurplusMinor, { compact: true })}</span>
          <span className="kpi-meta">Reconciled to Statement of Ops</span>
        </div>
        <div className={`kpi-card ${derived.par30Pct > 5 ? 'kpi-card--overdue' : 'kpi-card--pending'}`}>
          <span className="kpi-label">PAR &gt; 30 Days</span>
          <span className="kpi-value">{formatPercent(derived.par30Pct)}</span>
          <span className="kpi-meta num">{formatPhp(derived.par30Minor)} at risk</span>
        </div>
      </section>

      {/* Main Chart + Operational Alerts */}
      <div className="grid-main-aside">
        <section className="panel" aria-labelledby="cashflow-chart-heading">
          <div className="panel-header">
            <div>
              <h2 id="cashflow-chart-heading" className="panel-title">
                Monthly Collections vs. Loan Disbursements (H2 2026)
              </h2>
              <p className="panel-subtitle">
                December reflects live collections and disbursements posted during this session.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                type="button"
                className={`btn btn-sm ${chartView === 'chart' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setChartView('chart')}
                aria-pressed={chartView === 'chart'}
              >
                Chart
              </button>
              <button
                type="button"
                className={`btn btn-sm ${chartView === 'table' ? 'btn-secondary' : 'btn-ghost'}`}
                onClick={() => setChartView('table')}
                aria-pressed={chartView === 'table'}
              >
                Data Table
              </button>
            </div>
          </div>

          <div className="panel-body">
            {chartView === 'chart' ? (
              <div>
                <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', marginBottom: 'var(--space-3)', fontSize: 'var(--text-xs)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '12px', height: '12px', background: '#24364B', display: 'inline-block', borderRadius: '2px' }} />
                    <span>Collections Received</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '12px', height: '12px', background: '#315E91', display: 'inline-block', borderRadius: '2px' }} />
                    <span>Loan Disbursements</span>
                  </span>
                </div>
                <svg
                  viewBox="0 0 600 220"
                  className="chart-svg"
                  role="img"
                  aria-label="Bar chart comparing monthly collections and loan disbursements from July to December 2026"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = 185 - ratio * 155;
                    return (
                      <g key={ratio}>
                        <line x1="48" x2="588" y1={y} y2={y} stroke="#E2E5E9" strokeWidth="1" />
                        <text x="42" y={y + 4} textAnchor="end" fontSize="10" fill="#596375">
                          {Math.round((maxVal * ratio) / 100_000)}k
                        </text>
                      </g>
                    );
                  })}
                  {chartData.map((d, i) => {
                    const groupX = 68 + i * 86;
                    const colH = Math.max(4, (d.collectionsMinor / maxVal) * 155);
                    const disH = Math.max(4, (d.disbursementsMinor / maxVal) * 155);
                    return (
                      <g key={d.month}>
                        <rect
                          x={groupX}
                          y={185 - colH}
                          width="24"
                          height={colH}
                          rx="2"
                          fill="#24364B"
                        >
                          <title>{`${d.month} Collections: ${formatPhp(d.collectionsMinor)}`}</title>
                        </rect>
                        <rect
                          x={groupX + 28}
                          y={185 - disH}
                          width="24"
                          height={disH}
                          rx="2"
                          fill="#315E91"
                        >
                          <title>{`${d.month} Disbursements: ${formatPhp(d.disbursementsMinor)}`}</title>
                        </rect>
                        <text x={groupX + 26} y="205" textAnchor="middle" fontSize="11" fill="#20252B" fontWeight="600">
                          {d.month}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              <div className="table-region" tabIndex={0} role="region" aria-label="Monthly collections and disbursements table">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month (2026)</th>
                      <th className="num">Collections</th>
                      <th className="num">Disbursements</th>
                      <th className="num">Net Cash Flow</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartData.map((d) => (
                      <tr key={d.month}>
                        <th>{d.month} 2026</th>
                        <td className="num">{formatPhp(d.collectionsMinor)}</td>
                        <td className="num">{formatPhp(d.disbursementsMinor)}</td>
                        <td className="num">{formatPhp(d.collectionsMinor - d.disbursementsMinor, { signed: true })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="panel" aria-labelledby="operational-alerts-heading">
          <div className="panel-header">
            <h2 id="operational-alerts-heading" className="panel-title">
              Operational Alerts &amp; Governance Queue
            </h2>
            <span className="badge badge--pending">
              {derived.overdueLoanCount + derived.pendingApprovalCount + derived.approvedAwaitingReleaseCount} Action Items
            </span>
          </div>
          <div className="panel-body stack-sm">
            <div className="notice notice--overdue">
              <AlertTriangle size={16} aria-hidden="true" />
              <div style={{ flex: 1 }}>
                <strong>{derived.overdueLoanCount} Overdue Loan Accounts ({formatPhp(derived.par30Minor)} PAR &gt; 30d)</strong>
                <div style={{ fontSize: 'var(--text-xs)', marginTop: '2px' }}>
                  Priority follow-up required for 31–180 DPD accounts to protect Enhanced PESOS Portfolio Quality.
                </div>
                <Link to="/collections" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 'var(--text-xs)', fontWeight: 600, marginTop: '4px', color: 'var(--color-overdue-ink)' }}>
                  Open Collections Queue <ArrowRight size={12} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="notice notice--pending">
              <div style={{ flex: 1 }}>
                <strong>
                  {derived.pendingApprovalCount} Pending Credit Evaluation · {derived.approvedAwaitingReleaseCount} Approved Awaiting Disbursement
                </strong>
                <div style={{ fontSize: 'var(--text-xs)', marginTop: '2px' }}>
                  Review loan applications in Management Approval Queue or release approved funds in Treasury.
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: '4px', flexWrap: 'wrap' }}>
                  <Link to="/management" style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-pending-ink)' }}>
                    Approval Queue →
                  </Link>
                  <Link to="/treasury" style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-pending-ink)' }}>
                    Treasury Release →
                  </Link>
                </div>
              </div>
            </div>

            <div className="notice notice--info">
              <div style={{ flex: 1 }}>
                <strong>CDA Enhanced PESOS (MC 2025-12) Illustrative Score: {derived.pesosTotalScore}/100</strong>
                <div style={{ fontSize: 'var(--text-xs)', marginTop: '2px' }}>
                  Rating: {derived.pesosRatingLabel}. Per Feb 2026 CDA Advisory, rating disclosure remains mandatory in AFS Notes.
                </div>
                <Link to="/analytics" style={{ fontSize: 'var(--text-xs)', fontWeight: 600, marginTop: '4px', display: 'inline-block' }}>
                  Inspect PESOS Scorecard →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Registers: Overdue Exposure + Latest Posted Journals */}
      <div className="grid-2">
        <section className="panel" aria-labelledby="overdue-watch-heading">
          <div className="panel-header">
            <h2 id="overdue-watch-heading" className="panel-title">
              Delinquency &amp; Restructuring Watchlist
            </h2>
            <Link to="/lending" className="btn btn-ghost btn-sm">
              View Lending
            </Link>
          </div>
          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="overdue-watch-heading">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loan &amp; Member</th>
                  <th className="num">Principal</th>
                  <th className="num">DPD</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overdueLoans.map((loan) => {
                  const member = state.members.find((m) => m.id === loan.memberId);
                  return (
                    <tr key={loan.id}>
                      <th>
                        <div className="mono">{loan.loanNo}</div>
                        <div style={{ fontWeight: 400, fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                          {member?.fullName}
                        </div>
                      </th>
                      <td data-label="Principal" className="num">
                        {formatPhp(loan.outstandingPrincipalMinor)}
                      </td>
                      <td data-label="Days Past Due" className="num">
                        {loan.daysPastDue}d
                      </td>
                      <td data-label="Status">
                        <StatusBadge label={loan.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" aria-labelledby="recent-journals-heading">
          <div className="panel-header">
            <h2 id="recent-journals-heading" className="panel-title">
              Recent General Ledger Postings
            </h2>
            <Link to="/accounting" className="btn btn-ghost btn-sm">
              Open Accounting
            </Link>
          </div>
          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="recent-journals-heading">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Voucher</th>
                  <th>Description</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {state.journals.slice(0, 5).map((jv) => {
                  const amount = jv.lines.reduce((s, l) => s + l.debitMinor, 0);
                  return (
                    <tr key={jv.id}>
                      <th className="mono">
                        {jv.voucherNo}
                        <div style={{ fontWeight: 400, fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                          {jv.date}
                        </div>
                      </th>
                      <td data-label="Description">{jv.description}</td>
                      <td data-label="Amount" className="num">
                        {formatPhp(amount)}
                      </td>
                      <td data-label="Status">
                        <StatusBadge label={jv.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <MemberRegistrationWizard open={memberWizardOpen} onClose={() => setMemberWizardOpen(false)} />
      <LoanApplicationWizard open={loanWizardOpen} onClose={() => setLoanWizardOpen(false)} />
      <PaymentCollectionWizard open={paymentWizardOpen} onClose={() => setPaymentWizardOpen(false)} />
      <JournalEntryWizard open={journalWizardOpen} onClose={() => setJournalWizardOpen(false)} />
    </div>
  );
}

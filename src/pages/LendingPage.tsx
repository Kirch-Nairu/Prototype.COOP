import { useMemo, useState } from 'react';
import { Eye, FilePlus2, Search } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { SampleDocumentBanner } from '../components/ui/SampleDocumentBanner';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoanApplicationWizard } from '../components/wizards/LoanApplicationWizard';
import { formatPercent, formatPhp } from '../domain/money';
import type { LoanAccount, LoanStatus } from '../domain/types';
import { useCoop } from '../state/coopStore';

const PIPELINE_TABS: Array<{ id: 'all' | 'intake' | 'active' | 'exceptions' | 'closed'; label: string }> = [
  { id: 'all', label: 'All Loans' },
  { id: 'intake', label: 'Draft / Evaluation / Approved' },
  { id: 'active', label: 'Active Repaying' },
  { id: 'exceptions', label: 'Overdue / Restructured / Exceptions' },
  { id: 'closed', label: 'Settled / Closed' },
];

export function LendingPage() {
  const { state, derived, dispatch } = useCoop();
  const [tab, setTab] = useState<'all' | 'intake' | 'active' | 'exceptions' | 'closed'>('all');
  const [search, setSearch] = useState('');
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const selectedLoan: LoanAccount | undefined = state.loans.find((l) => l.id === selectedLoanId);
  const selectedMember = selectedLoan ? state.members.find((m) => m.id === selectedLoan.memberId) : undefined;
  const selectedProduct = selectedLoan ? state.loanProducts.find((p) => p.id === selectedLoan.productId) : undefined;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.loans.filter((l) => {
      if (tab === 'intake' && !['draft', 'applied', 'evaluation', 'approved'].includes(l.status)) return false;
      if (tab === 'active' && l.status !== 'active') return false;
      if (tab === 'exceptions' && !['overdue', 'restructured', 'rejected', 'cancelled', 'written_off'].includes(l.status)) return false;
      if (tab === 'closed' && !['settled', 'closed'].includes(l.status)) return false;

      if (!q) return true;
      const member = state.members.find((m) => m.id === l.memberId);
      return (
        l.loanNo.toLowerCase().includes(q) ||
        l.purpose.toLowerCase().includes(q) ||
        (member?.fullName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.loans, state.members, tab, search]);

  const transition = (loanId: string, targetStatus: LoanStatus, note: string) => {
    dispatch({ type: 'TRANSITION_LOAN', payload: { loanId, targetStatus, note } });
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Credit Operations (CDA MC 2024-07)"
        title="Lending &amp; Loan Lifecycle"
        description="End-to-end loan origination, credit evaluation, Board/Committee approval, disbursement release, repayment monitoring, and exception workflows."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setWizardOpen(true)}>
            <FilePlus2 size={15} aria-hidden="true" />
            <span>New Loan Application</span>
          </button>
        }
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Lending pipeline summary">
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Gross Loans Receivable</span>
          <span className="kpi-value">{formatPhp(derived.grossLoansReceivableMinor)}</span>
          <span className="kpi-meta">Current + Past Due + Restructured</span>
        </div>
        <div className="kpi-card kpi-card--pending">
          <span className="kpi-label">Evaluation &amp; Approval Queue</span>
          <span className="kpi-value">{derived.pendingApprovalCount}</span>
          <span className="kpi-meta">{derived.approvedAwaitingReleaseCount} approved awaiting release</span>
        </div>
        <div className="kpi-card kpi-card--overdue">
          <span className="kpi-label">Overdue Accounts</span>
          <span className="kpi-value">{derived.overdueLoanCount}</span>
          <span className="kpi-meta">PAR &gt; 30d: {formatPercent(derived.par30Pct)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Allowance for Probable Losses</span>
          <span className="kpi-value">{formatPhp(derived.allowanceProbableLossesMinor)}</span>
          <span className="kpi-meta">APLL Coverage: {Math.min(999, derived.apllCoverageRatioPct).toFixed(0)}%</span>
        </div>
      </section>

      <section className="panel" aria-labelledby="loan-register-heading">
        <div className="panel-header">
          <h2 id="loan-register-heading" className="panel-title">
            Loan Portfolio Register ({filtered.length})
          </h2>
        </div>

        <div className="panel-body" style={{ paddingBottom: 0 }}>
          <div className="tabs-bar" role="tablist" aria-label="Loan lifecycle stage filters">
            {PIPELINE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                className="tab-btn"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="toolbar">
            <div className="search-input-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                className="input"
                aria-label="Search loans by loan number, borrower name, or purpose"
                placeholder="Search loan no., borrower, or purpose..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="loan-register-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Loan Account</th>
                <th>Borrower</th>
                <th>Product</th>
                <th className="num">Principal</th>
                <th className="num">Outstanding</th>
                <th className="num">DTI</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <strong>No loan records in this view.</strong>
                      <span>Switch pipeline tabs or create a new loan application.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((loan) => {
                  const member = state.members.find((m) => m.id === loan.memberId);
                  const product = state.loanProducts.find((p) => p.id === loan.productId);
                  return (
                    <tr key={loan.id}>
                      <th>
                        <div className="mono">{loan.loanNo}</div>
                        <div className="text-secondary" style={{ fontWeight: 400, fontSize: 'var(--text-xs)' }}>
                          {loan.termMonths} mos · {loan.annualInterestRatePct}% p.a.
                        </div>
                      </th>
                      <td data-label="Borrower">{member?.fullName ?? loan.memberId}</td>
                      <td data-label="Product">{product?.code ?? loan.productId}</td>
                      <td data-label="Principal" className="num">{formatPhp(loan.principalMinor)}</td>
                      <td data-label="Outstanding" className="num" style={{ fontWeight: 600 }}>
                        {formatPhp(loan.outstandingPrincipalMinor)}
                      </td>
                      <td data-label="DTI" className="num">{formatPercent(loan.debtToIncomePct)}</td>
                      <td data-label="Status">
                        <StatusBadge label={loan.status} />
                      </td>
                      <td data-label="Actions" className="text-right">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setSelectedLoanId(loan.id)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Loan Dossier & Lifecycle Action Drawer */}
      <AppDialog
        open={Boolean(selectedLoan)}
        onClose={() => setSelectedLoanId(null)}
        title={selectedLoan ? `${selectedLoan.loanNo} — Loan Dossier` : 'Loan Dossier'}
        subtitle={selectedMember && selectedProduct ? `${selectedMember.fullName} · ${selectedProduct.name}` : undefined}
        variant="drawer-right"
      >
        {selectedLoan && selectedMember ? (
          <div className="stack-md">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <StatusBadge label={selectedLoan.status} />
              <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                Officer: {selectedLoan.loanOfficer} · Applied {selectedLoan.appliedDate}
              </span>
            </div>

            {/* Lifecycle & Exception Action Bar */}
            <div className="panel">
              <div className="panel-header">
                <span className="panel-title">Lifecycle &amp; Exception Controls</span>
              </div>
              <div className="panel-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {selectedLoan.status === 'draft' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => transition(selectedLoan.id, 'applied', 'Draft finalized and submitted for credit review.')}
                    >
                      Submit Application
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => transition(selectedLoan.id, 'cancelled', 'Application cancelled prior to evaluation.')}
                    >
                      Cancel Draft
                    </button>
                  </>
                ) : null}

                {selectedLoan.status === 'applied' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => transition(selectedLoan.id, 'evaluation', 'Credit evaluation initiated with DTI and KYC check.')}
                    >
                      Move to Credit Evaluation
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => transition(selectedLoan.id, 'cancelled', 'Member withdrew loan application.')}
                    >
                      Cancel Application
                    </button>
                  </>
                ) : null}

                {selectedLoan.status === 'evaluation' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => transition(selectedLoan.id, 'approved', 'Approved by Credit Committee.')}
                    >
                      Approve Loan
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => transition(selectedLoan.id, 'rejected', 'Declined after capacity-to-pay evaluation.')}
                    >
                      Reject Application
                    </button>
                  </>
                ) : null}

                {selectedLoan.status === 'approved' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => transition(selectedLoan.id, 'active', 'Disbursed net proceeds and posted GL release voucher.')}
                    >
                      Disburse Funds &amp; Post GL
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => transition(selectedLoan.id, 'cancelled', 'Approved facility cancelled before release.')}
                    >
                      Cancel Before Release
                    </button>
                  </>
                ) : null}

                {selectedLoan.status === 'active' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => transition(selectedLoan.id, 'overdue', 'Illustrative overdue escalation — reclassified to 11420.')}
                    >
                      Simulate Overdue Escalation
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => transition(selectedLoan.id, 'restructured', 'Illustrative term restructuring — reclassified to 11430.')}
                    >
                      Restructure Terms (+6 mos)
                    </button>
                  </>
                ) : null}

                {selectedLoan.status === 'overdue' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => transition(selectedLoan.id, 'restructured', 'Approved debt restructuring under revised amortization schedule.')}
                    >
                      Restructure Loan (+6 mos)
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => transition(selectedLoan.id, 'written_off', 'Illustrative write-off charged to Allowance for Probable Losses (11490).')}
                    >
                      Illustrative Write-Off
                    </button>
                  </>
                ) : null}

                {selectedLoan.status === 'restructured' ? (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => transition(selectedLoan.id, 'written_off', 'Illustrative write-off charged against APLL.')}
                  >
                    Illustrative Write-Off
                  </button>
                ) : null}

                {selectedLoan.status === 'settled' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => transition(selectedLoan.id, 'closed', 'Collateral pledge released and account formally closed.')}
                  >
                    Close Settled Account
                  </button>
                ) : null}

                {['closed', 'rejected', 'cancelled', 'written_off'].includes(selectedLoan.status) ? (
                  <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Terminal lifecycle status reached. Historical schedule and audit trail preserved.
                  </span>
                ) : null}
              </div>
            </div>

            <div className="sample-document">
              <SampleDocumentBanner documentTitle="Loan Account Summary" referenceNo={selectedLoan.loanNo} />
              <div className="kv-grid kv-grid--2">
                <div className="kv-item">
                  <span className="kv-label">Principal / Net Proceeds</span>
                  <span className="kv-value num">
                    {formatPhp(selectedLoan.principalMinor)} / {formatPhp(selectedLoan.netProceedsMinor)}
                  </span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Outstanding Principal</span>
                  <span className="kv-value num">{formatPhp(selectedLoan.outstandingPrincipalMinor)}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Accrued Interest / Penalties</span>
                  <span className="kv-value num">
                    {formatPhp(selectedLoan.accruedInterestMinor)} / {formatPhp(selectedLoan.accruedPenaltyMinor)}
                  </span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Service Fee / Share Retention</span>
                  <span className="kv-value num">
                    {formatPhp(selectedLoan.serviceFeeMinor)} / {formatPhp(selectedLoan.shareRetentionMinor)}
                  </span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Co-Maker &amp; DTI</span>
                  <span className="kv-value">
                    {selectedLoan.coMakerName} · {formatPercent(selectedLoan.debtToIncomePct)}
                  </span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Purpose</span>
                  <span className="kv-value">{selectedLoan.purpose}</span>
                </div>
              </div>
            </div>

            <div>
              <h2 className="panel-title" style={{ marginBottom: 'var(--space-2)' }}>
                Repayment Schedule ({selectedLoan.schedule.length} Installments)
              </h2>
              <div className="table-region" tabIndex={0} role="region" aria-label="Loan amortization schedule">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Due</th>
                      <th className="num">Total Due</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedLoan.schedule.slice(0, 12).map((inst) => (
                      <tr key={inst.installmentNo}>
                        <td className="num">{inst.installmentNo}</td>
                        <td className="mono">{inst.dueDate}</td>
                        <td className="num">{formatPhp(inst.totalDueMinor)}</td>
                        <td><StatusBadge label={inst.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 className="panel-title" style={{ marginBottom: 'var(--space-2)' }}>
                Status Audit Timeline
              </h2>
              <div className="stack-sm">
                {selectedLoan.history.map((ev, i) => (
                  <div
                    key={`${ev.date}-${ev.status}-${i}`}
                    style={{
                      padding: 'var(--space-2) var(--space-3)',
                      borderLeft: '2px solid var(--color-primary)',
                      background: 'var(--color-surface-subtle)',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>
                      {ev.status.toUpperCase()} · {ev.date} ({ev.actor})
                    </div>
                    <div className="text-secondary">{ev.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </AppDialog>

      <LoanApplicationWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}

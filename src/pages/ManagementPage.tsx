import { Check, X } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPercent, formatPhp } from '../domain/money';
import { useCoop } from '../state/coopStore';

export function ManagementPage() {
  const { state, derived, dispatch } = useCoop();

  const approvalQueue = state.loans.filter((l) => l.status === 'applied' || l.status === 'evaluation');

  const handleDecision = (loanId: string, approve: boolean) => {
    dispatch({
      type: 'TRANSITION_LOAN',
      payload: {
        loanId,
        targetStatus: approve ? 'approved' : 'rejected',
        note: approve
          ? 'Approved via Executive Management Approval Queue.'
          : 'Declined by Credit Committee / Management Queue.',
      },
    });
  };

  const expenseRatio =
    derived.totalRevenueMinor > 0 ? (derived.totalExpenseMinor / derived.totalRevenueMinor) * 100 : 0;
  const loanToShareRatio =
    derived.paidUpShareCapitalMinor > 0
      ? (derived.grossLoansReceivableMinor / derived.paidUpShareCapitalMinor) * 100
      : 0;

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Executive & Credit Committee"
        title="Management Workspace &amp; Approvals"
        description="Review credit committee approval queues, monitor cooperative capital deployment ratios, and track governance performance."
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Executive management summary">
        <div className="kpi-card kpi-card--pending">
          <span className="kpi-label">Pending Credit Approvals</span>
          <span className="kpi-value">{approvalQueue.length}</span>
          <span className="kpi-meta">Loans awaiting decision</span>
        </div>
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Operating Expense Ratio</span>
          <span className="kpi-value">{formatPercent(expenseRatio)}</span>
          <span className="kpi-meta">Target ≤ 65.0% of gross revenue</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Loans-to-Share Capital</span>
          <span className="kpi-value">{formatPercent(loanToShareRatio)}</span>
          <span className="kpi-meta">Capital leverage utilization</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Enhanced PESOS Score</span>
          <span className="kpi-value">{derived.pesosTotalScore} / 100</span>
          <span className="kpi-meta">{derived.pesosRatingLabel}</span>
        </div>
      </section>

      <section className="panel" aria-labelledby="approval-queue-heading">
        <div className="panel-header">
          <div>
            <h2 id="approval-queue-heading" className="panel-title">
              Credit Committee Approval Queue ({approvalQueue.length})
            </h2>
            <p className="panel-subtitle">
              Approving moves loans to the Treasury Disbursement Queue and appends a permanent Audit Trail entry.
            </p>
          </div>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="approval-queue-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Loan Ref</th>
                <th>Borrower &amp; Purpose</th>
                <th className="num">Principal</th>
                <th className="num">DTI Ratio</th>
                <th>Stage</th>
                <th className="text-right">Decision</th>
              </tr>
            </thead>
            <tbody>
              {approvalQueue.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <strong>All pending credit applications have been dispositioned.</strong>
                      <span>Submit a new loan application in Lending to test the approval queue.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                approvalQueue.map((ln) => {
                  const member = state.members.find((m) => m.id === ln.memberId);
                  return (
                    <tr key={ln.id}>
                      <th className="mono">
                        {ln.loanNo}
                        <div className="text-secondary" style={{ fontWeight: 400 }}>{ln.appliedDate}</div>
                      </th>
                      <td data-label="Borrower & Purpose">
                        <div style={{ fontWeight: 600 }}>{member?.fullName}</div>
                        <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>{ln.purpose}</div>
                      </td>
                      <td data-label="Principal" className="num">{formatPhp(ln.principalMinor)}</td>
                      <td data-label="DTI Ratio" className="num">{formatPercent(ln.debtToIncomePct)}</td>
                      <td data-label="Stage"><StatusBadge label={ln.status} /></td>
                      <td data-label="Actions" className="text-right">
                        <div style={{ display: 'inline-flex', gap: 'var(--space-2)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleDecision(ln.id, true)}
                          >
                            <Check size={14} aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDecision(ln.id, false)}
                          >
                            <X size={14} aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid-2">
        <section className="panel" aria-labelledby="financial-digest-heading">
          <div className="panel-header">
            <h2 id="financial-digest-heading" className="panel-title">
              Executive Financial Digest
            </h2>
          </div>
          <div className="panel-body">
            <div className="kv-grid kv-grid--2">
              <div className="kv-item">
                <span className="kv-label">Gross Revenues YTD</span>
                <span className="kv-value num">{formatPhp(derived.totalRevenueMinor)}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Total Operating Expenses YTD</span>
                <span className="kv-value num">{formatPhp(derived.totalExpenseMinor)}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Net Surplus for Statutory Allocation</span>
                <span className="kv-value num">{formatPhp(derived.currentNetSurplusMinor)}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Proposed Reserve Fund Addition (10%)</span>
                <span className="kv-value num">{formatPhp(derived.statutoryAllocations.reserveFundMinor)}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="governance-readiness-heading">
          <div className="panel-header">
            <h2 id="governance-readiness-heading" className="panel-title">
              CDA Regulatory &amp; Board Readiness Tracker
            </h2>
          </div>
          <div className="panel-body stack-sm">
            {[
              { item: 'CDA MC 2024-07 Credit Manual & RA 11765 Disclosures', status: 'Verified' },
              { item: 'CDA MC 2022-24 Standard Chart of Accounts Alignment', status: 'Balanced' },
              { item: 'CDA MC 2025-12 Enhanced PESOS Note 14 AFS Disclosure', status: 'Pending' },
              { item: 'General Assembly Annual Statutory Fund Ratification', status: 'Pending' },
            ].map((row) => (
              <div
                key={row.item}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  padding: 'var(--space-2) var(--space-3)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <span style={{ fontSize: 'var(--text-sm)' }}>{row.item}</span>
                <StatusBadge label={row.status} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

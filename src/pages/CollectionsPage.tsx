import { useState } from 'react';
import { CreditCard, Eye, Printer } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { SampleDocumentBanner } from '../components/ui/SampleDocumentBanner';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PaymentCollectionWizard } from '../components/wizards/PaymentCollectionWizard';
import { formatPhp } from '../domain/money';
import type { PaymentReceipt } from '../domain/types';
import { useCoop } from '../state/coopStore';

export function CollectionsPage() {
  const { state, derived } = useCoop();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ memberId?: string; loanId?: string }>({});
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceipt | null>(null);

  const overdueLoans = state.loans
    .filter((l) => l.status === 'overdue' || (l.status === 'restructured' && l.daysPastDue > 0))
    .sort((a, b) => b.daysPastDue - a.daysPastDue);

  const totalCollectedMtd = state.payments.reduce((s, p) => s + p.totalPaidMinor, 0);
  const totalOverdueObligations = overdueLoans.reduce(
    (s, l) => s + l.outstandingPrincipalMinor + l.accruedInterestMinor + l.accruedPenaltyMinor,
    0,
  );

  const launchCollectFor = (memberId?: string, loanId?: string) => {
    setPrefill({ memberId, loanId });
    setWizardOpen(true);
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Cashier & Recovery Operations"
        title="Collections &amp; Overdue Monitoring"
        description="Process loan repayments with Penalty → Interest → Principal allocation, issue Sample Official Receipts, and track delinquent accounts."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => launchCollectFor()}>
            <CreditCard size={15} aria-hidden="true" />
            <span>Process Payment Collection</span>
          </button>
        }
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Collections summary metrics">
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Posted Receipts (Dec 2026)</span>
          <span className="kpi-value">{formatPhp(totalCollectedMtd)}</span>
          <span className="kpi-meta">{state.payments.length} sample official receipts</span>
        </div>
        <div className="kpi-card kpi-card--overdue">
          <span className="kpi-label">Delinquent Accounts Queue</span>
          <span className="kpi-value">{overdueLoans.length}</span>
          <span className="kpi-meta">Requires collection follow-up</span>
        </div>
        <div className="kpi-card kpi-card--overdue">
          <span className="kpi-label">Overdue Exposure (Total)</span>
          <span className="kpi-value">{formatPhp(totalOverdueObligations)}</span>
          <span className="kpi-meta">Principal + interest + penalties</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Vault Cash on Hand</span>
          <span className="kpi-value">{formatPhp(derived.cashOnHandMinor)}</span>
          <span className="kpi-meta">GL Acct 11110 live balance</span>
        </div>
      </section>

      <section className="panel" aria-labelledby="overdue-queue-heading">
        <div className="panel-header">
          <div>
            <h2 id="overdue-queue-heading" className="panel-title">
              Overdue &amp; Priority Collection Queue
            </h2>
            <p className="panel-subtitle">
              Accounts ordered by days past due (DPD). Launch collection directly with member and loan pre-selected.
            </p>
          </div>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="overdue-queue-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Loan Account</th>
                <th>Borrower</th>
                <th className="num">DPD</th>
                <th className="num">Principal</th>
                <th className="num">Interest + Penalty</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {overdueLoans.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <strong>No overdue accounts in queue.</strong>
                    </div>
                  </td>
                </tr>
              ) : (
                overdueLoans.map((ln) => {
                  const member = state.members.find((m) => m.id === ln.memberId);
                  return (
                    <tr key={ln.id}>
                      <th className="mono">{ln.loanNo}</th>
                      <td data-label="Borrower">
                        <div>{member?.fullName}</div>
                        <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>{member?.mobile}</div>
                      </td>
                      <td data-label="Days Past Due" className="num" style={{ fontWeight: 700, color: 'var(--color-overdue-ink)' }}>
                        {ln.daysPastDue} days
                      </td>
                      <td data-label="Principal" className="num">{formatPhp(ln.outstandingPrincipalMinor)}</td>
                      <td data-label="Interest + Penalty" className="num">
                        {formatPhp(ln.accruedInterestMinor + ln.accruedPenaltyMinor)}
                      </td>
                      <td data-label="Status">
                        <StatusBadge label={ln.status} />
                      </td>
                      <td data-label="Actions" className="text-right">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => launchCollectFor(ln.memberId, ln.id)}
                        >
                          Collect Payment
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

      <section className="panel" aria-labelledby="receipts-register-heading">
        <div className="panel-header">
          <h2 id="receipts-register-heading" className="panel-title">
            Official Receipt Register (SAMPLE — NOT VALID)
          </h2>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="receipts-register-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Receipt No.</th>
                <th>Member &amp; Loan</th>
                <th>Channel</th>
                <th className="num">Principal</th>
                <th className="num">Interest / Pen.</th>
                <th className="num">Total Paid</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.payments.map((pmt) => {
                const member = state.members.find((m) => m.id === pmt.memberId);
                const loan = state.loans.find((l) => l.id === pmt.loanId);
                return (
                  <tr key={pmt.id}>
                    <th className="mono">
                      {pmt.receiptNo}
                      <div className="text-secondary" style={{ fontWeight: 400 }}>{pmt.date}</div>
                    </th>
                    <td data-label="Member & Loan">
                      <div>{member?.fullName}</div>
                      <div className="mono text-secondary">{loan?.loanNo}</div>
                    </td>
                    <td data-label="Channel" style={{ textTransform: 'capitalize' }}>
                      {pmt.method.replace('_', ' ')}
                    </td>
                    <td data-label="Principal" className="num">{formatPhp(pmt.principalPaidMinor)}</td>
                    <td data-label="Interest / Pen." className="num">
                      {formatPhp(pmt.interestPaidMinor + pmt.penaltyPaidMinor)}
                    </td>
                    <td data-label="Total Paid" className="num" style={{ fontWeight: 700 }}>
                      {formatPhp(pmt.totalPaidMinor)}
                    </td>
                    <td data-label="Actions" className="text-right">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setSelectedReceipt(pmt)}
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>View Receipt</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <AppDialog
        open={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        title={selectedReceipt ? `Sample Receipt ${selectedReceipt.receiptNo}` : 'Sample Receipt'}
        subtitle="Demonstration payment acknowledgment — not an official BIR-registered receipt."
        footer={
          <>
            <button type="button" className="btn no-print" onClick={() => window.print()}>
              <Printer size={14} aria-hidden="true" />
              <span>Print Sample</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setSelectedReceipt(null)}>
              Close
            </button>
          </>
        }
      >
        {selectedReceipt ? (
          <div className="sample-document">
            <SampleDocumentBanner
              documentTitle={`${state.settings.cooperativeName} — Official Receipt`}
              referenceNo={selectedReceipt.receiptNo}
            />
            <div className="kv-grid kv-grid--2">
              <div className="kv-item">
                <span className="kv-label">Member</span>
                <span className="kv-value">
                  {state.members.find((m) => m.id === selectedReceipt.memberId)?.fullName}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Loan Account &amp; Date</span>
                <span className="kv-value">
                  {state.loans.find((l) => l.id === selectedReceipt.loanId)?.loanNo} · {selectedReceipt.date}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Principal Applied</span>
                <span className="kv-value num">{formatPhp(selectedReceipt.principalPaidMinor)}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Interest / Penalty Applied</span>
                <span className="kv-value num">
                  {formatPhp(selectedReceipt.interestPaidMinor)} / {formatPhp(selectedReceipt.penaltyPaidMinor)}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Cashier / Reference</span>
                <span className="kv-value">
                  {selectedReceipt.collectedBy} · {selectedReceipt.referenceNote}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Total Received</span>
                <span className="kv-value num" style={{ fontSize: 'var(--text-md)', color: 'var(--color-primary)' }}>
                  {formatPhp(selectedReceipt.totalPaidMinor)}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </AppDialog>

      <PaymentCollectionWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        initialMemberId={prefill.memberId}
        initialLoanId={prefill.loanId}
      />
    </div>
  );
}

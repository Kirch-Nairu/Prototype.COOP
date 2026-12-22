import { CheckSquare, Send, Square } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPhp } from '../domain/money';
import { useCoop } from '../state/coopStore';

export function TreasuryPage() {
  const { state, derived, dispatch } = useCoop();

  const approvedLoans = state.loans.filter((l) => l.status === 'approved');

  // Reconcile bank statement against book cash in bank (Acct 11130)
  const unclearedDeposits = state.bankReconItems
    .filter((i) => !i.cleared && i.type === 'deposit_in_transit')
    .reduce((s, i) => s + i.amountMinor, 0);
  const unclearedChecks = state.bankReconItems
    .filter((i) => !i.cleared && i.type === 'outstanding_check')
    .reduce((s, i) => s + i.amountMinor, 0);

  const bankStatementBalance = state.settings.bankStatementEndingMinor;
  const adjustedBankBalance = bankStatementBalance + unclearedDeposits - unclearedChecks;
  const bookBankBalance = derived.cashInBankMinor;
  const reconVariance = adjustedBankBalance - bookBankBalance;

  const handleDisburse = (loanId: string) => {
    dispatch({
      type: 'TRANSITION_LOAN',
      payload: {
        loanId,
        targetStatus: 'active',
        note: 'Treasury disbursement released via LandBank operating account.',
      },
    });
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Cash & Bank Operations"
        title="Treasury &amp; Bank Reconciliation"
        description="Monitor live cooperative liquidity across vault cash and bank accounts, release approved loan disbursements, and reconcile bank statements against book balances."
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Treasury cash positions">
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Total Liquid Cash</span>
          <span className="kpi-value">{formatPhp(derived.totalCashMinor)}</span>
          <span className="kpi-meta">Cash on Hand + Petty Cash + Bank</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cash in Bank (Book 11130)</span>
          <span className="kpi-value">{formatPhp(derived.cashInBankMinor)}</span>
          <span className="kpi-meta">LandBank Operating Account</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Vault Cash on Hand (11110)</span>
          <span className="kpi-value">{formatPhp(derived.cashOnHandMinor)}</span>
          <span className="kpi-meta">Plus {formatPhp(derived.pettyCashMinor)} Petty Cash</span>
        </div>
        <div className={`kpi-card ${reconVariance === 0 ? 'kpi-card--completed' : 'kpi-card--pending'}`}>
          <span className="kpi-label">Bank Recon Variance</span>
          <span className="kpi-value">{formatPhp(reconVariance)}</span>
          <span className="kpi-meta">{reconVariance === 0 ? 'Statement reconciled to book' : 'Reconciling items open'}</span>
        </div>
      </section>

      {/* Disbursement Release Queue */}
      <section className="panel" aria-labelledby="disbursement-queue-heading">
        <div className="panel-header">
          <div>
            <h2 id="disbursement-queue-heading" className="panel-title">
              Approved Loan Disbursement Release Queue ({approvedLoans.length})
            </h2>
            <p className="panel-subtitle">
              Releasing net proceeds immediately credits Cash in Bank (11130), debits Loans Receivable (11410), and posts standard fee/retention lines.
            </p>
          </div>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="disbursement-queue-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Loan Ref</th>
                <th>Member</th>
                <th className="num">Principal</th>
                <th className="num">Deductions</th>
                <th className="num">Net Proceeds</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {approvedLoans.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <strong>No approved loans waiting for disbursement.</strong>
                      <span>Approve pending loan applications in Lending or Management to queue releases here.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                approvedLoans.map((ln) => {
                  const member = state.members.find((m) => m.id === ln.memberId);
                  const deductions = ln.serviceFeeMinor + ln.shareRetentionMinor + ln.insuranceFeeMinor;
                  return (
                    <tr key={ln.id}>
                      <th className="mono">{ln.loanNo}</th>
                      <td data-label="Member">{member?.fullName}</td>
                      <td data-label="Principal" className="num">{formatPhp(ln.principalMinor)}</td>
                      <td data-label="Deductions" className="num">{formatPhp(deductions)}</td>
                      <td data-label="Net Proceeds" className="num" style={{ fontWeight: 700 }}>
                        {formatPhp(ln.netProceedsMinor)}
                      </td>
                      <td data-label="Status"><StatusBadge label={ln.status} /></td>
                      <td data-label="Actions" className="text-right">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleDisburse(ln.id)}
                        >
                          <Send size={14} aria-hidden="true" />
                          <span>Release Funds</span>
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

      {/* Bank Reconciliation Workspace */}
      <section className="panel" aria-labelledby="bank-recon-heading">
        <div className="panel-header">
          <div>
            <h2 id="bank-recon-heading" className="panel-title">
              Bank Reconciliation Worksheet — LandBank Operating (GL 11130)
            </h2>
            <p className="panel-subtitle">
              Toggle clearing status on outstanding checks and deposits in transit to inspect bank-to-book reconciliation impact.
            </p>
          </div>
          <StatusBadge label={reconVariance === 0 ? 'Balanced' : 'Unbalanced'} />
        </div>

        <div className="panel-body stack-md">
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Unadjusted Bank Statement Ending Balance</span>
              <span className="kv-value num">{formatPhp(bankStatementBalance)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Book Balance per General Ledger (Acct 11130)</span>
              <span className="kv-value num">{formatPhp(bookBankBalance)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Add: Deposits in Transit / Less: Outstanding Checks</span>
              <span className="kv-value num">
                +{formatPhp(unclearedDeposits)} / -{formatPhp(unclearedChecks)}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Adjusted Bank Balance (vs. Book Variance: {formatPhp(reconVariance)})</span>
              <span className="kv-value num" style={{ color: 'var(--color-primary)' }}>
                {formatPhp(adjustedBankBalance)}
              </span>
            </div>
          </div>

          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-label="Bank reconciling items">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Item Type</th>
                  <th>Description</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.bankReconItems.map((item) => (
                  <tr key={item.id}>
                    <th className="mono">{item.referenceNo}</th>
                    <td data-label="Date" className="mono">{item.date}</td>
                    <td data-label="Item Type" style={{ textTransform: 'capitalize' }}>
                      {item.type.replace(/_/g, ' ')}
                    </td>
                    <td data-label="Description">{item.description}</td>
                    <td data-label="Amount" className="num">{formatPhp(item.amountMinor)}</td>
                    <td data-label="Status">
                      <StatusBadge label={item.cleared ? 'Cleared' : 'Outstanding'} />
                    </td>
                    <td data-label="Actions" className="text-right">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => dispatch({ type: 'TOGGLE_BANK_RECON_ITEM', payload: { itemId: item.id } })}
                      >
                        {item.cleared ? <CheckSquare size={14} aria-hidden="true" /> : <Square size={14} aria-hidden="true" />}
                        <span>{item.cleared ? 'Reopen' : 'Mark Cleared'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

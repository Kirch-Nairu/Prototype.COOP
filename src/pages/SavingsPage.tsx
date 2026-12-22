import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Info } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPhp, parsePhpInputToMinor } from '../domain/money';
import { useCoop } from '../state/coopStore';

export function SavingsPage() {
  const { state, derived, dispatch } = useCoop();
  const [modalOpen, setModalOpen] = useState(false);
  const [txType, setTxType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [accountType, setAccountType] = useState<'regular_savings' | 'time_deposit'>('regular_savings');
  const [memberId, setMemberId] = useState(state.members[0]?.id ?? '');
  const [amountPhp, setAmountPhp] = useState('3000');
  const [note, setNote] = useState('Counter transaction (illustrative)');
  const [error, setError] = useState<string | null>(null);

  const regularSavingsTotal = state.members.reduce((s, m) => s + m.savingsBalanceMinor, 0);
  const timeDepositsTotal = state.members.reduce((s, m) => s + m.timeDepositBalanceMinor, 0);

  const openModal = (kind: 'deposit' | 'withdrawal') => {
    setTxType(kind);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = () => {
    const amountMinor = parsePhpInputToMinor(amountPhp);
    const member = state.members.find((m) => m.id === memberId);
    if (!member || amountMinor <= 0) {
      setError('Select a member and enter a valid positive amount.');
      return;
    }
    const available = accountType === 'regular_savings' ? member.savingsBalanceMinor : member.timeDepositBalanceMinor;
    if (txType === 'withdrawal' && amountMinor > available) {
      setError(`Insufficient illustrative balance (${formatPhp(available)}) for withdrawal.`);
      return;
    }
    dispatch({
      type: 'RECORD_SAVINGS_TX',
      payload: {
        submissionKey: `sav-${Date.now()}-${memberId}-${amountMinor}`,
        memberId,
        accountType,
        txType,
        amountMinor,
        note: note.trim(),
      },
    });
    setModalOpen(false);
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Illustrative Deposit Module (CDA Accts 21110 / 21120)"
        title="Member Savings &amp; Time Deposits"
        description="Illustrative deposit mobilization accounts demonstrating member savings ledgers and liquidity tracking."
        actions={
          <>
            <button type="button" className="btn btn-primary" onClick={() => openModal('deposit')}>
              <ArrowDownLeft size={15} aria-hidden="true" />
              <span>Record Deposit</span>
            </button>
            <button type="button" className="btn" onClick={() => openModal('withdrawal')}>
              <ArrowUpRight size={15} aria-hidden="true" />
              <span>Record Withdrawal</span>
            </button>
          </>
        }
      />

      <div className="notice notice--pending" role="note">
        <Info size={16} aria-hidden="true" />
        <div>
          <strong>Illustrative Scope Notice:</strong> Savings and time deposit mobilization surfaces are presented for commercial demonstration pending confirmation of the client cooperative’s CDA-authorized deposit-taking services and Articles of Cooperation.
        </div>
      </div>

      <section className="kpi-grid kpi-grid--four" aria-label="Savings summary metrics">
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Total Deposit Liabilities</span>
          <span className="kpi-value">{formatPhp(derived.totalDepositsMinor)}</span>
          <span className="kpi-meta">Reconciled to GL 21110 + 21120</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Regular Savings Deposits</span>
          <span className="kpi-value">{formatPhp(regularSavingsTotal)}</span>
          <span className="kpi-meta">Withdrawable demand savings</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Time Deposit Placements</span>
          <span className="kpi-value">{formatPhp(timeDepositsTotal)}</span>
          <span className="kpi-meta">Fixed-term member placements</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cash-to-Deposits Coverage</span>
          <span className="kpi-value">
            {derived.totalDepositsMinor > 0
              ? `${((derived.totalCashMinor / derived.totalDepositsMinor) * 100).toFixed(1)}%`
              : '—'}
          </span>
          <span className="kpi-meta">Liquid cash reserve vs. deposits</span>
        </div>
      </section>

      <div className="grid-main-aside">
        <section className="panel" aria-labelledby="savings-balances-heading">
          <div className="panel-header">
            <h2 id="savings-balances-heading" className="panel-title">
              Member Deposit Accounts (Illustrative)
            </h2>
          </div>
          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="savings-balances-heading">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th className="num">Regular Savings</th>
                  <th className="num">Time Deposit</th>
                  <th className="num">Total Deposits</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {state.members.map((m) => (
                  <tr key={m.id}>
                    <th>
                      <div>{m.fullName}</div>
                      <div className="mono text-secondary" style={{ fontWeight: 400 }}>{m.memberNo}</div>
                    </th>
                    <td data-label="Regular Savings" className="num">{formatPhp(m.savingsBalanceMinor)}</td>
                    <td data-label="Time Deposit" className="num">{formatPhp(m.timeDepositBalanceMinor)}</td>
                    <td data-label="Total Deposits" className="num" style={{ fontWeight: 600 }}>
                      {formatPhp(m.savingsBalanceMinor + m.timeDepositBalanceMinor)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge label={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" aria-labelledby="savings-tx-heading">
          <div className="panel-header">
            <h2 id="savings-tx-heading" className="panel-title">
              Recent Deposit Activity
            </h2>
          </div>
          <div className="panel-body stack-sm">
            {state.savingsTxs.slice(0, 8).map((tx) => {
              const member = state.members.find((m) => m.id === tx.memberId);
              return (
                <div
                  key={tx.id}
                  style={{
                    padding: 'var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ fontSize: 'var(--text-sm)' }}>{member?.fullName ?? tx.memberId}</strong>
                    <span
                      className="num"
                      style={{
                        fontWeight: 700,
                        color: tx.type === 'withdrawal' ? 'var(--color-overdue-ink)' : 'var(--color-completed-ink)',
                      }}
                    >
                      {tx.type === 'withdrawal' ? '-' : '+'}
                      {formatPhp(tx.amountMinor)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span className="mono text-secondary">{tx.referenceNo} · {tx.date}</span>
                    <StatusBadge label={tx.type} tone={tx.type === 'withdrawal' ? 'pending' : 'completed'} />
                  </div>
                  <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    {tx.note} · Balance: <span className="num">{formatPhp(tx.runningBalanceMinor)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <AppDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={txType === 'deposit' ? 'Record Illustrative Deposit' : 'Record Illustrative Withdrawal'}
        subtitle="Simulated posting updates member deposit balance and reconciles Cash on Hand (11110) with Deposit Liabilities."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSubmit}>
              Confirm {txType === 'deposit' ? 'Deposit' : 'Withdrawal'}
            </button>
          </>
        }
      >
        <div className="stack-md">
          {error ? <div className="notice notice--overdue" role="alert">{error}</div> : null}
          <div className="field">
            <label className="field-label" htmlFor="sav-member">Member</label>
            <select id="sav-member" className="select" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberNo} — {m.fullName} (Sav: {formatPhp(m.savingsBalanceMinor)}, TD: {formatPhp(m.timeDepositBalanceMinor)})
                </option>
              ))}
            </select>
          </div>
          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field-label" htmlFor="sav-acct-type">Account Type</label>
              <select
                id="sav-acct-type"
                className="select"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as 'regular_savings' | 'time_deposit')}
              >
                <option value="regular_savings">Regular Savings (21110)</option>
                <option value="time_deposit">Time Deposit (21120)</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="sav-amount">Amount (PHP)</label>
              <input
                id="sav-amount"
                type="number"
                min="100"
                step="500"
                className="input num"
                value={amountPhp}
                onChange={(e) => setAmountPhp(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="sav-note">Transaction Reference</label>
            <input id="sav-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
      </AppDialog>
    </div>
  );
}

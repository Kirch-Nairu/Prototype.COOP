import { useState } from 'react';
import { Plus } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPercent, formatPhp, parsePhpInputToMinor } from '../domain/money';
import { useCoop } from '../state/coopStore';

export function ShareCapitalPage() {
  const { state, derived, dispatch } = useCoop();
  const [modalOpen, setModalOpen] = useState(false);
  const [memberId, setMemberId] = useState(state.members[0]?.id ?? '');
  const [amountPhp, setAmountPhp] = useState('5000');
  const [note, setNote] = useState('Voluntary paid-up share capital build-up');
  const [error, setError] = useState<string | null>(null);

  const totalSubscribed = state.members.reduce((s, m) => s + m.subscribedShareCapitalMinor, 0);
  const totalPaidUp = state.members.reduce((s, m) => s + m.paidUpShareCapitalMinor, 0);
  const avgPaidUp = state.members.length > 0 ? Math.round(totalPaidUp / state.members.length) : 0;
  const paidRatio = totalSubscribed > 0 ? (totalPaidUp / totalSubscribed) * 100 : 0;

  const handleRecordContribution = () => {
    const amountMinor = parsePhpInputToMinor(amountPhp);
    if (!memberId || amountMinor <= 0) {
      setError('Select a member and enter a valid positive contribution amount.');
      return;
    }
    dispatch({
      type: 'ADD_SHARE_CAPITAL',
      payload: {
        submissionKey: `sc-${Date.now()}-${memberId}-${amountMinor}`,
        memberId,
        amountMinor,
        note: note.trim(),
      },
    });
    setError(null);
    setModalOpen(false);
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Members’ Equity (CDA Acct 30110)"
        title="Share Capital Ledger"
        description="Track subscribed versus paid-up common share capital contributions, loan retention credits, and capital build-up history."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} aria-hidden="true" />
            <span>Record Share Contribution</span>
          </button>
        }
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Share capital metrics">
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Total Paid-Up Share Capital</span>
          <span className="kpi-value">{formatPhp(derived.paidUpShareCapitalMinor)}</span>
          <span className="kpi-meta">Reconciled to GL Acct 30110</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Subscribed Capital</span>
          <span className="kpi-value">{formatPhp(totalSubscribed)}</span>
          <span className="kpi-meta">Common shares commitment</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Paid-Up Fulfillment Ratio</span>
          <span className="kpi-value">{formatPercent(paidRatio)}</span>
          <span className="kpi-meta">Paid-up vs. subscribed shares</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Average Paid-Up / Member</span>
          <span className="kpi-value">{formatPhp(avgPaidUp)}</span>
          <span className="kpi-meta">Across {state.members.length} members</span>
        </div>
      </section>

      <div className="grid-main-aside">
        <section className="panel" aria-labelledby="share-balances-heading">
          <div className="panel-header">
            <h2 id="share-balances-heading" className="panel-title">
              Member Share Capital Balances
            </h2>
          </div>
          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="share-balances-heading">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th className="num">Subscribed</th>
                  <th className="num">Paid-Up</th>
                  <th className="num">Unpaid Sub.</th>
                  <th>Completion</th>
                </tr>
              </thead>
              <tbody>
                {state.members.map((m) => {
                  const pct =
                    m.subscribedShareCapitalMinor > 0
                      ? Math.min(100, (m.paidUpShareCapitalMinor / m.subscribedShareCapitalMinor) * 100)
                      : 100;
                  const unpaid = Math.max(0, m.subscribedShareCapitalMinor - m.paidUpShareCapitalMinor);
                  return (
                    <tr key={m.id}>
                      <th>
                        <div>{m.fullName}</div>
                        <div className="mono text-secondary" style={{ fontWeight: 400 }}>{m.memberNo}</div>
                      </th>
                      <td data-label="Subscribed" className="num">{formatPhp(m.subscribedShareCapitalMinor)}</td>
                      <td data-label="Paid-Up" className="num" style={{ fontWeight: 600 }}>{formatPhp(m.paidUpShareCapitalMinor)}</td>
                      <td data-label="Unpaid Sub." className="num">{formatPhp(unpaid)}</td>
                      <td data-label="Completion" style={{ minWidth: '120px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div className="bar-track" style={{ flex: 1 }}>
                            <div className="bar-fill bar-fill--completed" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="num text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                            {Math.round(pct)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" aria-labelledby="share-tx-heading">
          <div className="panel-header">
            <h2 id="share-tx-heading" className="panel-title">
              Recent Capital Transactions
            </h2>
          </div>
          <div className="panel-body stack-sm">
            {state.shareCapitalTxs.slice(0, 8).map((tx) => {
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
                    <span className="num" style={{ fontWeight: 700, color: 'var(--color-completed-ink)' }}>
                      {formatPhp(tx.amountMinor, { signed: true })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="mono text-secondary">
                      {tx.referenceNo} · {tx.date}
                    </span>
                    <StatusBadge label={tx.type.replace('_', ' ')} tone="primary" />
                  </div>
                  <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    {tx.note} · Running: <span className="num">{formatPhp(tx.runningBalanceMinor)}</span>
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
        title="Record Share Capital Contribution"
        subtitle="Posts DR 11110 Cash on Hand / CR 30110 Paid-Up Share Capital to the General Ledger."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleRecordContribution}>
              Post Contribution
            </button>
          </>
        }
      >
        <div className="stack-md">
          {error ? <div className="notice notice--overdue" role="alert">{error}</div> : null}
          <div className="field">
            <label className="field-label" htmlFor="sc-member">Member</label>
            <select id="sc-member" className="select" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberNo} — {m.fullName} (Current Paid-Up: {formatPhp(m.paidUpShareCapitalMinor)})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="sc-amount">Contribution Amount (PHP)</label>
            <input
              id="sc-amount"
              type="number"
              min="100"
              step="500"
              className="input num"
              value={amountPhp}
              onChange={(e) => setAmountPhp(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="sc-note">Remarks</label>
            <input id="sc-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
      </AppDialog>
    </div>
  );
}

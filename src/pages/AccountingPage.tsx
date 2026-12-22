import { useState } from 'react';
import { BookOpen, Eye, RotateCcw } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { JournalEntryWizard } from '../components/wizards/JournalEntryWizard';
import { getAccountLedgerEntries } from '../domain/ledgerEngine';
import { formatPhp } from '../domain/money';
import type { JournalEntry } from '../domain/types';
import { useCoop } from '../state/coopStore';

type AccountingTab = 'coa' | 'journals' | 'ledger' | 'trial_balance';

export function AccountingPage() {
  const { state, derived, dispatch } = useCoop();
  const [tab, setTab] = useState<AccountingTab>('trial_balance');
  const [selectedAccountCode, setSelectedAccountCode] = useState('11130');
  const [selectedJournal, setSelectedJournal] = useState<JournalEntry | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const ledgerRows = getAccountLedgerEntries(state, selectedAccountCode);
  const selectedAccount = state.chartOfAccounts.find((a) => a.code === selectedAccountCode);

  const handleReverse = (jv: JournalEntry) => {
    if (jv.status === 'reversed') return;
    dispatch({
      type: 'REVERSE_JOURNAL',
      payload: {
        journalId: jv.id,
        reason: `Audited bookkeeper reversal of ${jv.voucherNo}`,
      },
    });
    setSelectedJournal(null);
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="CDA MC 2022-24 Standard Accounting"
        title="Accounting &amp; General Ledger"
        description="Double-entry bookkeeping built on the Revised Standard Chart of Accounts for Cooperatives with balanced Trial Balance and audited journal reversals."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setWizardOpen(true)}>
            <BookOpen size={15} aria-hidden="true" />
            <span>New Journal Entry</span>
          </button>
        }
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Accounting integrity summary">
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Trial Balance Status</span>
          <span className="kpi-value">{derived.trialBalance.isBalanced ? 'Balanced' : 'Variance'}</span>
          <span className="kpi-meta num">Variance: {formatPhp(derived.trialBalance.varianceMinor)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Ending Debits</span>
          <span className="kpi-value">{formatPhp(derived.trialBalance.totalDebitMinor)}</span>
          <span className="kpi-meta">Across {state.chartOfAccounts.length} CDA accounts</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Ending Credits</span>
          <span className="kpi-value">{formatPhp(derived.trialBalance.totalCreditMinor)}</span>
          <span className="kpi-meta">Exact centavo parity</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Posted Journal Vouchers</span>
          <span className="kpi-value">{state.journals.length}</span>
          <span className="kpi-meta">
            {state.journals.filter((j) => j.status === 'reversed').length} reversed entries preserved
          </span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-body" style={{ paddingBottom: 0 }}>
          <div className="tabs-bar" role="tablist" aria-label="Accounting views">
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'trial_balance'} onClick={() => setTab('trial_balance')}>
              Trial Balance
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'journals'} onClick={() => setTab('journals')}>
              Journal Register ({state.journals.length})
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'ledger'} onClick={() => setTab('ledger')}>
              General Ledger
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'coa'} onClick={() => setTab('coa')}>
              Chart of Accounts ({state.chartOfAccounts.length})
            </button>
          </div>
        </div>

        {tab === 'trial_balance' ? (
          <div className="table-region" tabIndex={0} role="region" aria-label="Trial balance">
            <table className="data-table">
              <caption>
                Unadjusted / Adjusted Trial Balance as of {state.settings.reportingDate} — CDA MC 2022-24 Account Coding
              </caption>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Account Name</th>
                  <th>Category</th>
                  <th className="num">Debit Balance</th>
                  <th className="num">Credit Balance</th>
                </tr>
              </thead>
              <tbody>
                {derived.trialBalance.rows.map((row) => (
                  <tr key={row.account.code}>
                    <td className="mono">{row.account.code}</td>
                    <th>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ border: 'none', padding: 0, textAlign: 'left', fontWeight: 600, color: 'var(--color-completed)' }}
                        onClick={() => {
                          setSelectedAccountCode(row.account.code);
                          setTab('ledger');
                        }}
                      >
                        {row.account.name}
                      </button>
                    </th>
                    <td style={{ textTransform: 'capitalize' }}>{row.account.category}</td>
                    <td className="num">{row.endingDebitMinor > 0 ? formatPhp(row.endingDebitMinor) : '—'}</td>
                    <td className="num">{row.endingCreditMinor > 0 ? formatPhp(row.endingCreditMinor) : '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>Total Trial Balance (Difference: {formatPhp(derived.trialBalance.varianceMinor)})</th>
                  <td className="num">{formatPhp(derived.trialBalance.totalDebitMinor)}</td>
                  <td className="num">{formatPhp(derived.trialBalance.totalCreditMinor)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : null}

        {tab === 'journals' ? (
          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-label="Journal voucher register">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Voucher</th>
                  <th>Module</th>
                  <th>Narration</th>
                  <th className="num">Balanced Total</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.journals.map((jv) => {
                  const total = jv.lines.reduce((s, l) => s + l.debitMinor, 0);
                  return (
                    <tr key={jv.id}>
                      <th className="mono">
                        {jv.voucherNo}
                        <div className="text-secondary" style={{ fontWeight: 400 }}>{jv.date}</div>
                      </th>
                      <td data-label="Module" style={{ textTransform: 'capitalize' }}>
                        {jv.module.replace('_', ' ')}
                      </td>
                      <td data-label="Narration">{jv.description}</td>
                      <td data-label="Balanced Total" className="num">{formatPhp(total)}</td>
                      <td data-label="Status">
                        <StatusBadge label={jv.status} />
                      </td>
                      <td data-label="Actions" className="text-right">
                        <button type="button" className="btn btn-sm" onClick={() => setSelectedJournal(jv)}>
                          <Eye size={14} aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'ledger' ? (
          <div className="panel-body stack-md">
            <div className="field" style={{ maxWidth: '460px' }}>
              <label className="field-label" htmlFor="gl-account-select">
                Select General Ledger Account
              </label>
              <select
                id="gl-account-select"
                className="select"
                value={selectedAccountCode}
                onChange={(e) => setSelectedAccountCode(e.target.value)}
              >
                {state.chartOfAccounts.map((acc) => (
                  <option key={acc.code} value={acc.code}>
                    {acc.code} — {acc.name} ({acc.category.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div className="table-region" tabIndex={0} role="region" aria-label="General ledger account entries">
              <table className="data-table">
                <caption>
                  {selectedAccount ? `${selectedAccount.code} ${selectedAccount.name} · Normal Balance: ${selectedAccount.normalBalance.toUpperCase()}` : ''}
                </caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Voucher</th>
                    <th>Description</th>
                    <th className="num">Debit</th>
                    <th className="num">Credit</th>
                    <th className="num">Running Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerRows.map((row, idx) => (
                    <tr key={`${row.journalId}-${idx}`}>
                      <td className="mono">{row.date}</td>
                      <th className="mono">{row.voucherNo}</th>
                      <td>{row.description}</td>
                      <td className="num">{row.debitMinor > 0 ? formatPhp(row.debitMinor) : '—'}</td>
                      <td className="num">{row.creditMinor > 0 ? formatPhp(row.creditMinor) : '—'}</td>
                      <td className="num" style={{ fontWeight: 600 }}>{formatPhp(row.runningBalanceMinor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === 'coa' ? (
          <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-label="CDA Chart of Accounts">
            <table className="data-table">
              <thead>
                <tr>
                  <th>CDA Code</th>
                  <th>Account Title</th>
                  <th>Category</th>
                  <th>CDA Grouping</th>
                  <th>Normal Bal.</th>
                  <th className="num">Current Balance</th>
                </tr>
              </thead>
              <tbody>
                {derived.trialBalance.rows.map((row) => (
                  <tr key={row.account.code}>
                    <th className="mono">{row.account.code}</th>
                    <td data-label="Account Title">
                      {row.account.name}
                      {row.account.isContra ? ' (Contra)' : ''}
                    </td>
                    <td data-label="Category" style={{ textTransform: 'capitalize' }}>{row.account.category}</td>
                    <td data-label="CDA Grouping">{row.account.cdaGroup}</td>
                    <td data-label="Normal Bal." style={{ textTransform: 'capitalize' }}>{row.account.normalBalance}</td>
                    <td data-label="Current Balance" className="num">{formatPhp(row.netBalanceMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <AppDialog
        open={Boolean(selectedJournal)}
        onClose={() => setSelectedJournal(null)}
        title={selectedJournal ? `Journal Voucher ${selectedJournal.voucherNo}` : 'Journal Voucher'}
        subtitle={selectedJournal ? `${selectedJournal.date} · Posted by ${selectedJournal.createdBy}` : undefined}
        variant="drawer-right"
        footer={
          selectedJournal ? (
            <>
              {selectedJournal.status === 'posted' && selectedJournal.module !== 'opening' ? (
                <button type="button" className="btn btn-secondary" onClick={() => handleReverse(selectedJournal)}>
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Post Reversing Entry</span>
                </button>
              ) : (
                <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  {selectedJournal.status === 'reversed' ? 'Already reversed via audited counter-voucher.' : 'Opening balances locked.'}
                </span>
              )}
              <button type="button" className="btn btn-primary" onClick={() => setSelectedJournal(null)}>
                Close
              </button>
            </>
          ) : undefined
        }
      >
        {selectedJournal ? (
          <div className="stack-md">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <StatusBadge label={selectedJournal.status} />
              <span className="mono text-secondary">Ref: {selectedJournal.referenceNo}</span>
            </div>
            <p>{selectedJournal.description}</p>
            <div className="table-region" tabIndex={0} role="region" aria-label="Journal lines">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th className="num">Debit</th>
                    <th className="num">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedJournal.lines.map((line, i) => {
                    const acc = state.chartOfAccounts.find((a) => a.code === line.accountCode);
                    return (
                      <tr key={`${line.accountCode}-${i}`}>
                        <th>
                          <div className="mono">{line.accountCode}</div>
                          <div style={{ fontWeight: 400, fontSize: 'var(--text-xs)' }}>{acc?.name}</div>
                        </th>
                        <td className="num">{line.debitMinor > 0 ? formatPhp(line.debitMinor) : '—'}</td>
                        <td className="num">{line.creditMinor > 0 ? formatPhp(line.creditMinor) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </AppDialog>

      <JournalEntryWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}

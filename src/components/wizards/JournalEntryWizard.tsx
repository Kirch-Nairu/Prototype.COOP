import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { formatPhp, parsePhpInputToMinor } from '../../domain/money';
import { useCoop } from '../../state/coopStore';
import { StatusBadge } from '../ui/StatusBadge';
import { WizardShell, type WizardStepDef } from '../ui/WizardShell';

const STEPS: WizardStepDef[] = [
  { id: 'draft', label: 'Journal Draft', shortLabel: 'Draft' },
  { id: 'entries', label: 'Account Selection & Entries', shortLabel: 'Lines' },
  { id: 'validation', label: 'Balance Validation & Review', shortLabel: 'Validate' },
  { id: 'posted', label: 'Ledger Visibility & Reversal', shortLabel: 'Posted' },
];

interface DraftLine {
  id: string;
  accountCode: string;
  debitPhp: string;
  creditPhp: string;
  memo: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function JournalEntryWizard({ open, onClose }: Props) {
  const { state, dispatch } = useCoop();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submissionKey, setSubmissionKey] = useState(() => `jv-${Date.now()}`);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [date, setDate] = useState(state.settings.reportingDate);
  const [referenceNo, setReferenceNo] = useState('ADJ-2026-12');
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([
    { id: 'l1', accountCode: '50220', debitPhp: '4500', creditPhp: '', memo: 'Office utilities bill accrual' },
    { id: 'l2', accountCode: '21310', debitPhp: '', creditPhp: '4500', memo: 'Accrued electric & water payable' },
  ]);
  const [postedJournalId, setPostedJournalId] = useState<string | null>(null);
  const [postedVoucherNo, setPostedVoucherNo] = useState<string | null>(null);
  const [reversedInSession, setReversedInSession] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(0);
      setError(null);
      setIsSubmitting(false);
      setPostedJournalId(null);
      setPostedVoucherNo(null);
      setReversedInSession(false);
      setDate(state.settings.reportingDate);
      setSubmissionKey(`jv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    }
  }, [open, state.settings.reportingDate]);

  const totals = useMemo(() => {
    const debitMinor = lines.reduce((sum, l) => sum + parsePhpInputToMinor(l.debitPhp), 0);
    const creditMinor = lines.reduce((sum, l) => sum + parsePhpInputToMinor(l.creditPhp), 0);
    return {
      debitMinor,
      creditMinor,
      varianceMinor: debitMinor - creditMinor,
      isBalanced: debitMinor > 0 && debitMinor === creditMinor,
    };
  }, [lines]);

  const updateLine = (id: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      { id: `l-${Date.now()}-${prev.length}`, accountCode: '11110', debitPhp: '', creditPhp: '', memo: '' },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (!date) return 'Select a posting date.';
      if (!description.trim() || description.trim().length < 6) {
        return 'Enter a clear journal narration (at least 6 characters).';
      }
    }
    if (targetStep === 1) {
      if (lines.length < 2) return 'Double-entry journal requires at least two lines.';
      for (const l of lines) {
        const d = parsePhpInputToMinor(l.debitPhp);
        const c = parsePhpInputToMinor(l.creditPhp);
        if (d > 0 && c > 0) return 'A single journal line cannot contain both Debit and Credit amounts.';
        if (d === 0 && c === 0) return 'Every journal line must specify either a Debit or Credit amount.';
      }
      if (!totals.isBalanced) {
        return `Journal entry is unbalanced by ${formatPhp(Math.abs(totals.varianceMinor))}. Total Debits must equal Total Credits.`;
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = () => {
    if (isSubmitting || !totals.isBalanced) return;
    setIsSubmitting(true);
    const expectedId = `jv-${state.journals.length + 10}`;
    const expectedVoucher = `JV-2026-${String(183 + state.journals.length).padStart(4, '0')}`;
    dispatch({
      type: 'POST_JOURNAL',
      payload: {
        submissionKey,
        date,
        description: description.trim(),
        referenceNo: referenceNo.trim(),
        lines: lines.map((l) => ({
          accountCode: l.accountCode,
          debitMinor: parsePhpInputToMinor(l.debitPhp),
          creditMinor: parsePhpInputToMinor(l.creditPhp),
          memo: l.memo.trim() || undefined,
        })),
      },
    });
    setPostedJournalId(expectedId);
    setPostedVoucherNo(expectedVoucher);
    setStep(3);
    setIsSubmitting(false);
  };

  const handleReverseNow = () => {
    if (!postedJournalId || reversedInSession) return;
    dispatch({
      type: 'REVERSE_JOURNAL',
      payload: {
        journalId: postedJournalId,
        reason: 'Illustrative reversal scenario executed from Accounting Wizard',
      },
    });
    setReversedInSession(true);
  };

  return (
    <WizardShell
      open={open}
      onClose={onClose}
      title="Accounting Journal Entry Wizard"
      subtitle="Post balanced double-entry vouchers against the CDA MC 2022-24 Revised Standard Chart of Accounts."
      steps={STEPS}
      currentStep={step}
      onStepChange={(next) => {
        setError(null);
        setStep(next);
      }}
      validationError={error}
      isDirty={description.trim().length > 0}
      isComplete={step === 3}
      isSubmitting={isSubmitting}
      submitLabel="Post Balanced Journal Voucher"
      onValidateAndNext={handleNext}
      onSubmit={handleSubmit}
    >
      {step === 0 ? (
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="jv-date">
              Posting Date<span className="field-required">*</span>
            </label>
            <input
              id="jv-date"
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="jv-ref">
              Supporting Document Reference
            </label>
            <input
              id="jv-ref"
              className="input"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g., BILL-2026-1201"
            />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label className="field-label" htmlFor="jv-desc">
              Journal Narration / Explanation<span className="field-required">*</span>
            </label>
            <textarea
              id="jv-desc"
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Accrual of December 2026 office electric and internet utilities"
            />
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="stack-md">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <StatusBadge label={totals.isBalanced ? 'Balanced' : 'Unbalanced'} />
              <span className="num text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                DR {formatPhp(totals.debitMinor)} · CR {formatPhp(totals.creditMinor)} · Diff{' '}
                {formatPhp(Math.abs(totals.varianceMinor))}
              </span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addLine}>
              <Plus size={14} aria-hidden="true" />
              <span>Add Entry Line</span>
            </button>
          </div>

          <div className="stack-sm">
            {lines.map((line, index) => (
              <div
                key={line.id}
                style={{
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-3)',
                  background: 'var(--color-surface-subtle)',
                }}
              >
                <div className="form-grid form-grid--3">
                  <div className="field">
                    <label className="field-label" htmlFor={`jv-acct-${line.id}`}>
                      Line {index + 1} Account (CDA COA)
                    </label>
                    <select
                      id={`jv-acct-${line.id}`}
                      className="select"
                      value={line.accountCode}
                      onChange={(e) => updateLine(line.id, { accountCode: e.target.value })}
                    >
                      {state.chartOfAccounts.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          {acc.code} — {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor={`jv-dr-${line.id}`}>
                      Debit (PHP)
                    </label>
                    <input
                      id={`jv-dr-${line.id}`}
                      type="number"
                      min="0"
                      step="100"
                      className="input num"
                      value={line.debitPhp}
                      onChange={(e) => updateLine(line.id, { debitPhp: e.target.value, creditPhp: e.target.value ? '' : line.creditPhp })}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor={`jv-cr-${line.id}`}>
                      Credit (PHP)
                    </label>
                    <input
                      id={`jv-cr-${line.id}`}
                      type="number"
                      min="0"
                      step="100"
                      className="input num"
                      value={line.creditPhp}
                      onChange={(e) => updateLine(line.id, { creditPhp: e.target.value, debitPhp: e.target.value ? '' : line.debitPhp })}
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)', alignItems: 'center' }}>
                  <input
                    aria-label={`Line ${index + 1} memo`}
                    className="input"
                    value={line.memo}
                    onChange={(e) => updateLine(line.id, { memo: e.target.value })}
                    placeholder="Line memo (optional)"
                  />
                  {lines.length > 2 ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove line ${index + 1}`}
                      onClick={() => removeLine(line.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="stack-md">
          <div className="notice notice--info">
            <span>
              Double-entry balance check passed: <strong>Total Debits ({formatPhp(totals.debitMinor)}) === Total Credits ({formatPhp(totals.creditMinor)})</strong>. Posting will immediately update the General Ledger, Trial Balance, and Financial Statements.
            </span>
          </div>
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Posting Date &amp; Reference</span>
              <span className="kv-value">
                {date} · {referenceNo}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Narration</span>
              <span className="kv-value">{description}</span>
            </div>
          </div>
          <div className="table-region" tabIndex={0} role="region" aria-label="Journal entry preview lines">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Account Name</th>
                  <th className="num">Debit</th>
                  <th className="num">Credit</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => {
                  const acc = state.chartOfAccounts.find((a) => a.code === l.accountCode);
                  return (
                    <tr key={l.id}>
                      <td className="mono">{l.accountCode}</td>
                      <td>{acc?.name ?? l.accountCode}</td>
                      <td className="num">{l.debitPhp ? formatPhp(parsePhpInputToMinor(l.debitPhp)) : '—'}</td>
                      <td className="num">{l.creditPhp ? formatPhp(parsePhpInputToMinor(l.creditPhp)) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={2}>Balanced Totals</th>
                  <td className="num">{formatPhp(totals.debitMinor)}</td>
                  <td className="num">{formatPhp(totals.creditMinor)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="stack-md">
          <div className="notice notice--info">
            <CheckCircle2 size={18} aria-hidden="true" />
            <div>
              <strong>Journal Voucher {postedVoucherNo} Posted.</strong> Now visible in Journal Register, General Ledger, Trial Balance, and Audit Trail.
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Illustrative Reversal Scenario</span>
              <StatusBadge label={reversedInSession ? 'Reversed' : 'Posted'} />
            </div>
            <div className="panel-body stack-sm">
              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                Cooperative accounting controls prohibit silent deletion of posted vouchers. To correct a posting error, issue an audited reversing journal entry that mirrors every debit and credit.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleReverseNow}
                  disabled={reversedInSession}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>{reversedInSession ? 'Reversing Entry Posted to Ledger' : `Post Reversal for ${postedVoucherNo}`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </WizardShell>
  );
}

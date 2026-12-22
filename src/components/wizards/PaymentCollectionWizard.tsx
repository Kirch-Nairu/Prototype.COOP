import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Printer } from 'lucide-react';
import { computePaymentAllocation, formatPhp, parsePhpInputToMinor } from '../../domain/money';
import type { PaymentMethod } from '../../domain/types';
import { useCoop } from '../../state/coopStore';
import { SampleDocumentBanner } from '../ui/SampleDocumentBanner';
import { StatusBadge } from '../ui/StatusBadge';
import { WizardShell, type WizardStepDef } from '../ui/WizardShell';

const STEPS: WizardStepDef[] = [
  { id: 'member', label: 'Member Search', shortLabel: 'Member' },
  { id: 'loan', label: 'Loan & Obligations', shortLabel: 'Loan' },
  { id: 'entry', label: 'Payment Entry', shortLabel: 'Entry' },
  { id: 'allocation', label: 'Allocation Preview', shortLabel: 'Allocation' },
  { id: 'review', label: 'Review Posting', shortLabel: 'Review' },
  { id: 'receipt', label: 'Sample Receipt', shortLabel: 'Receipt' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  initialMemberId?: string;
  initialLoanId?: string;
}

export function PaymentCollectionWizard({ open, onClose, initialMemberId, initialLoanId }: Props) {
  const { state, dispatch } = useCoop();

  const payableLoans = useMemo(
    () =>
      state.loans.filter(
        (l) =>
          (l.status === 'active' || l.status === 'overdue' || l.status === 'restructured') &&
          l.outstandingPrincipalMinor + l.accruedInterestMinor + l.accruedPenaltyMinor > 0,
      ),
    [state.loans],
  );

  const membersWithPayableLoans = useMemo(() => {
    const ids = new Set(payableLoans.map((l) => l.memberId));
    return state.members.filter((m) => ids.has(m.id));
  }, [payableLoans, state.members]);

  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [memberId, setMemberId] = useState(initialMemberId ?? '');
  const [loanId, setLoanId] = useState(initialLoanId ?? '');
  const [amountPhp, setAmountPhp] = useState('10000');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [referenceNote, setReferenceNote] = useState('Counter Collection Window 1');
  const [submissionKey, setSubmissionKey] = useState(() => `pmt-${Date.now()}`);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issuedReceiptNo, setIssuedReceiptNo] = useState<string | null>(null);
  const [postedAllocation, setPostedAllocation] = useState<{
    total: number;
    penalty: number;
    interest: number;
    principal: number;
  } | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    setError(null);
    setIsSubmitting(false);
    setIssuedReceiptNo(null);
    setPostedAllocation(null);
    setSearchQuery('');
    setSubmissionKey(`pmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);

    if (initialMemberId && initialLoanId) {
      setMemberId(initialMemberId);
      setLoanId(initialLoanId);
      const loan = payableLoans.find((l) => l.id === initialLoanId);
      if (loan) {
        const nextInst = loan.schedule.find((s) => s.status !== 'paid');
        const suggested = nextInst
          ? nextInst.totalDueMinor - nextInst.paidMinor + loan.accruedPenaltyMinor
          : loan.outstandingPrincipalMinor + loan.accruedInterestMinor + loan.accruedPenaltyMinor;
        setAmountPhp((suggested / 100).toFixed(2));
      }
      setStep(2);
    } else {
      const firstMember = membersWithPayableLoans[0];
      setMemberId(firstMember?.id ?? '');
      const firstLoan = payableLoans.find((l) => l.memberId === firstMember?.id);
      setLoanId(firstLoan?.id ?? '');
      setStep(0);
    }
  }, [open, initialMemberId, initialLoanId, membersWithPayableLoans, payableLoans]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return membersWithPayableLoans;
    return membersWithPayableLoans.filter(
      (m) => m.fullName.toLowerCase().includes(q) || m.memberNo.toLowerCase().includes(q),
    );
  }, [membersWithPayableLoans, searchQuery]);

  const memberLoans = useMemo(
    () => payableLoans.filter((l) => l.memberId === memberId),
    [payableLoans, memberId],
  );

  const selectedMember = state.members.find((m) => m.id === memberId);
  const selectedLoan =
    state.loans.find((l) => l.id === loanId) ?? payableLoans.find((l) => l.id === loanId) ?? memberLoans[0];

  const totalObligationMinor = selectedLoan
    ? selectedLoan.outstandingPrincipalMinor + selectedLoan.accruedInterestMinor + selectedLoan.accruedPenaltyMinor
    : 0;
  const paymentMinor = parsePhpInputToMinor(amountPhp);

  const allocation = useMemo(() => {
    if (!selectedLoan) {
      return { penaltyPaidMinor: 0, interestPaidMinor: 0, principalPaidMinor: 0, excessMinor: 0, remainingTotalMinor: 0 };
    }
    return computePaymentAllocation({
      paymentMinor,
      accruedPenaltyMinor: selectedLoan.accruedPenaltyMinor,
      accruedInterestMinor: selectedLoan.accruedInterestMinor,
      outstandingPrincipalMinor: selectedLoan.outstandingPrincipalMinor,
    });
  }, [selectedLoan, paymentMinor]);

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0 && !selectedMember) return 'Select a member with an active or overdue loan.';
    if (targetStep === 1 && !selectedLoan) return 'Select a loan account to collect against.';
    if (targetStep === 2) {
      if (paymentMinor <= 0) return 'Enter a payment amount greater than ₱0.00.';
      if (paymentMinor > totalObligationMinor) {
        return `Entered payment exceeds total outstanding obligation (${formatPhp(totalObligationMinor)}). Adjust amount to avoid overpayment.`;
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
    if (step === 0 && selectedMember) {
      const firstForMember = payableLoans.find((l) => l.memberId === selectedMember.id);
      if (firstForMember && firstForMember.memberId !== selectedLoan?.memberId) {
        setLoanId(firstForMember.id);
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = () => {
    if (isSubmitting || !selectedMember || !selectedLoan) return;
    setIsSubmitting(true);
    const receiptSeq = 860 + state.payments.length;
    const expectedOr = `OR-2026-0${receiptSeq}`;
    setPostedAllocation({
      total: allocation.penaltyPaidMinor + allocation.interestPaidMinor + allocation.principalPaidMinor,
      penalty: allocation.penaltyPaidMinor,
      interest: allocation.interestPaidMinor,
      principal: allocation.principalPaidMinor,
    });
    dispatch({
      type: 'COLLECT_PAYMENT',
      payload: {
        submissionKey,
        memberId: selectedMember.id,
        loanId: selectedLoan.id,
        paymentMinor,
        method,
        referenceNote: referenceNote.trim(),
      },
    });
    setIssuedReceiptNo(expectedOr);
    setStep(5);
    setIsSubmitting(false);
  };

  const nextDueInstallment = selectedLoan?.schedule.find((s) => s.status !== 'paid');

  return (
    <WizardShell
      open={open}
      onClose={onClose}
      title="Payment Collection Wizard"
      subtitle="Process cooperative loan repayments with transparent Penalty → Interest → Principal allocation and Sample Receipt."
      steps={STEPS}
      currentStep={step}
      onStepChange={(next) => {
        setError(null);
        setStep(next);
      }}
      validationError={error}
      isDirty={step >= 2 && step < 5}
      isComplete={step === 5}
      isSubmitting={isSubmitting}
      submitLabel="Post Collection & Issue Sample Receipt"
      onValidateAndNext={handleNext}
      onSubmit={handleSubmit}
    >
      {step === 0 ? (
        <div className="stack-md">
          <div className="field">
            <label className="field-label" htmlFor="pmt-member-search">
              Search Borrowing Member by Name or Member No.
            </label>
            <input
              id="pmt-member-search"
              type="search"
              className="input"
              placeholder="e.g., Caballes, Navarro, SICCC-2022..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="stack-sm" role="radiogroup" aria-label="Select member">
            {filteredMembers.map((m) => {
              const loansCount = payableLoans.filter((l) => l.memberId === m.id).length;
              const isSelected = m.id === memberId;
              return (
                <label
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3)',
                    border: `1px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    backgroundColor: isSelected ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <input
                      type="radio"
                      name="collection-member"
                      checked={isSelected}
                      onChange={() => {
                        setMemberId(m.id);
                        const first = payableLoans.find((l) => l.memberId === m.id);
                        if (first) setLoanId(first.id);
                      }}
                    />
                    <span>
                      <strong>{m.fullName}</strong> <span className="mono text-secondary">({m.memberNo})</span>
                    </span>
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      {loansCount} open loan{loansCount > 1 ? 's' : ''}
                    </span>
                    <StatusBadge label={m.status} />
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      {step === 1 && selectedMember ? (
        <div className="stack-md">
          <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
            Select loan account for <strong>{selectedMember.fullName}</strong> to inspect itemized obligations.
          </p>
          {memberLoans.map((ln) => {
            const totalDue = ln.outstandingPrincipalMinor + ln.accruedInterestMinor + ln.accruedPenaltyMinor;
            const isSelected = ln.id === selectedLoan?.id;
            return (
              <label
                key={ln.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2)',
                  padding: 'var(--space-3)',
                  border: `1px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  backgroundColor: isSelected ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <input
                      type="radio"
                      name="collection-loan"
                      checked={isSelected}
                      onChange={() => setLoanId(ln.id)}
                    />
                    <strong className="mono">{ln.loanNo}</strong>
                    <span>{ln.purpose}</span>
                  </span>
                  <StatusBadge label={ln.status} />
                </div>
                <div className="kv-grid kv-grid--2">
                  <div className="kv-item">
                    <span className="kv-label">Outstanding Principal</span>
                    <span className="kv-value num">{formatPhp(ln.outstandingPrincipalMinor)}</span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">Accrued Interest / Penalties</span>
                    <span className="kv-value num">
                      {formatPhp(ln.accruedInterestMinor)} / {formatPhp(ln.accruedPenaltyMinor)}
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                  Total Payoff Obligation: <strong className="num">{formatPhp(totalDue)}</strong>
                  {ln.daysPastDue > 0 ? ` · ${ln.daysPastDue} days past due` : ''}
                </div>
              </label>
            );
          })}
        </div>
      ) : null}

      {step === 2 && selectedLoan && selectedMember ? (
        <div className="stack-md">
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Selected Loan Account</span>
              <span className="kv-value">
                {selectedLoan.loanNo} — {selectedMember.fullName}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Total Payoff Obligation</span>
              <span className="kv-value num">{formatPhp(totalObligationMinor)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {nextDueInstallment ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setAmountPhp(
                    (
                      (nextDueInstallment.totalDueMinor -
                        nextDueInstallment.paidMinor +
                        selectedLoan.accruedPenaltyMinor) /
                      100
                    ).toFixed(2),
                  )
                }
              >
                Fill Next Installment + Penalty (
                {formatPhp(
                  nextDueInstallment.totalDueMinor - nextDueInstallment.paidMinor + selectedLoan.accruedPenaltyMinor,
                )}
                )
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setAmountPhp((totalObligationMinor / 100).toFixed(2))}
            >
              Fill Full Settlement ({formatPhp(totalObligationMinor)})
            </button>
          </div>

          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field-label" htmlFor="pmt-amount">
                Payment Amount Received (PHP)<span className="field-required">*</span>
              </label>
              <input
                id="pmt-amount"
                type="number"
                min="1"
                step="100"
                className="input num"
                value={amountPhp}
                onChange={(e) => setAmountPhp(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="pmt-method">
                Payment Channel
              </label>
              <select
                id="pmt-method"
                className="select"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              >
                <option value="cash">Cash at Counter (GL 11110 Cash on Hand)</option>
                <option value="bank_transfer">Bank Transfer / Deposit (GL 11130 Cash in Bank)</option>
                <option value="payroll_deduction">Payroll Deduction Remittance (GL 11130)</option>
                <option value="gcash_illustrative">E-Wallet / GCash Illustrative (GL 11110)</option>
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label className="field-label" htmlFor="pmt-ref">
                Collection Reference / Bank Slip Note
              </label>
              <input
                id="pmt-ref"
                className="input"
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 && selectedLoan ? (
        <div className="stack-md">
          <div className="notice notice--info">
            <span>
              Cooperative credit policy waterfall applies payment first to <strong>Penalties</strong>, then <strong>Accrued Interest</strong>, and the remainder to <strong>Loan Principal</strong>.
            </span>
          </div>
          <div className="table-region" tabIndex={0} role="region" aria-label="Payment allocation preview">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Allocation Component</th>
                  <th>CDA GL Account</th>
                  <th className="num">Current Due</th>
                  <th className="num">Applied Now</th>
                  <th className="num">Remaining</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1. Fines &amp; Overdue Penalties</td>
                  <td className="mono">40130</td>
                  <td className="num">{formatPhp(selectedLoan.accruedPenaltyMinor)}</td>
                  <td className="num">{formatPhp(allocation.penaltyPaidMinor)}</td>
                  <td className="num">{formatPhp(selectedLoan.accruedPenaltyMinor - allocation.penaltyPaidMinor)}</td>
                </tr>
                <tr>
                  <td>2. Accrued Loan Interest</td>
                  <td className="mono">40110</td>
                  <td className="num">{formatPhp(selectedLoan.accruedInterestMinor)}</td>
                  <td className="num">{formatPhp(allocation.interestPaidMinor)}</td>
                  <td className="num">{formatPhp(selectedLoan.accruedInterestMinor - allocation.interestPaidMinor)}</td>
                </tr>
                <tr>
                  <td>3. Outstanding Loan Principal</td>
                  <td className="mono">
                    {selectedLoan.status === 'overdue' ? '11420' : selectedLoan.status === 'restructured' ? '11430' : '11410'}
                  </td>
                  <td className="num">{formatPhp(selectedLoan.outstandingPrincipalMinor)}</td>
                  <td className="num">{formatPhp(allocation.principalPaidMinor)}</td>
                  <td className="num">{formatPhp(selectedLoan.outstandingPrincipalMinor - allocation.principalPaidMinor)}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>Total Payment Applied</th>
                  <td className="num">{formatPhp(paymentMinor)}</td>
                  <td className="num">{formatPhp(allocation.remainingTotalMinor)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : null}

      {step === 4 && selectedMember && selectedLoan ? (
        <div className="stack-md">
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Member / Loan Account</span>
              <span className="kv-value">
                {selectedMember.fullName} · {selectedLoan.loanNo}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Payment Channel &amp; Reference</span>
              <span className="kv-value">
                {method.replace('_', ' ')} · {referenceNote}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Debit Cash Account</span>
              <span className="kv-value num">{formatPhp(paymentMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Post-Payment Remaining Balance</span>
              <span className="kv-value num">{formatPhp(allocation.remainingTotalMinor)}</span>
            </div>
          </div>
        </div>
      ) : null}

      {step === 5 && selectedMember && selectedLoan && postedAllocation ? (
        <div className="sample-document">
          <SampleDocumentBanner
            documentTitle="Cooperative Official Receipt (Simulated)"
            referenceNo={issuedReceiptNo ?? 'OR-2026'}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-completed-ink)', fontWeight: 600 }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Payment posted to subledger, General Ledger, and Audit Trail.</span>
            </div>
            <button type="button" className="btn btn-sm no-print" onClick={() => window.print()}>
              <Printer size={14} aria-hidden="true" />
              <span>Print Sample Receipt</span>
            </button>
          </div>
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Received From</span>
              <span className="kv-value">
                {selectedMember.fullName} ({selectedMember.memberNo})
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Loan Account &amp; Date</span>
              <span className="kv-value">
                {selectedLoan.loanNo} · {state.settings.reportingDate}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Applied to Penalty / Interest</span>
              <span className="kv-value num">
                {formatPhp(postedAllocation.penalty)} / {formatPhp(postedAllocation.interest)}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Applied to Principal</span>
              <span className="kv-value num">{formatPhp(postedAllocation.principal)}</span>
            </div>
            <div className="kv-item" style={{ gridColumn: '1 / -1' }}>
              <span className="kv-label">Total Amount Receipted (SAMPLE — NOT VALID FOR BIR / OFFICIAL USE)</span>
              <span className="kv-value num" style={{ fontSize: 'var(--text-lg)', color: 'var(--color-primary)' }}>
                {formatPhp(postedAllocation.total)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </WizardShell>
  );
}

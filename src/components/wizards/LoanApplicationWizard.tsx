import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  computeCapacityToPay,
  computeLoanPreview,
  formatPercent,
  formatPhp,
  parsePhpInputToMinor,
} from '../../domain/money';
import type { RepaymentFrequency } from '../../domain/types';
import { useCoop } from '../../state/coopStore';
import { SampleDocumentBanner } from '../ui/SampleDocumentBanner';
import { WizardShell, type WizardStepDef } from '../ui/WizardShell';

const STEPS: WizardStepDef[] = [
  { id: 'member-product', label: 'Member & Loan Product', shortLabel: 'Member' },
  { id: 'terms', label: 'Amount, Terms & Deductions', shortLabel: 'Terms' },
  { id: 'capacity', label: 'Capacity-to-Pay & Security', shortLabel: 'Capacity' },
  { id: 'schedule', label: 'Documents & Schedule Preview', shortLabel: 'Schedule' },
  { id: 'review', label: 'Review Application', shortLabel: 'Review' },
  { id: 'confirmation', label: 'Confirmation & Disclosure', shortLabel: 'Done' },
];

const LOAN_DOCS = [
  'Accomplished Cooperative Loan Application Form',
  'Latest Proof of Income / Payslip / Business Cashflow Sheet',
  'Signed Co-Maker Conformity & Share Capital Pledge',
  'RA 11765 Loan Disclosure Statement & Amortization Acknowledgment',
];

interface Props {
  open: boolean;
  onClose: () => void;
  initialMemberId?: string;
}

export function LoanApplicationWizard({ open, onClose, initialMemberId }: Props) {
  const { state, dispatch } = useCoop();
  const eligibleMembers = useMemo(
    () => state.members.filter((m) => m.status === 'active' || m.status === 'probationary'),
    [state.members],
  );

  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submissionKey, setSubmissionKey] = useState(() => `ln-app-${Date.now()}`);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdLoanNo, setCreatedLoanNo] = useState<string | null>(null);
  const [savedAsDraft, setSavedAsDraft] = useState(false);

  const [memberId, setMemberId] = useState(initialMemberId ?? eligibleMembers[0]?.id ?? '');
  const [productId, setProductId] = useState(state.loanProducts[0]?.id ?? '');
  const [purpose, setPurpose] = useState('');
  const [amountPhp, setAmountPhp] = useState('60000');
  const [termMonths, setTermMonths] = useState(12);
  const [frequency, setFrequency] = useState<RepaymentFrequency>('monthly');
  const [coMakerName, setCoMakerName] = useState('Roberto S. Navarro');
  const [collateralNote, setCollateralNote] = useState('Share capital pledge + post-dated payment undertaking');
  const [supportingDocs, setSupportingDocs] = useState<string[]>([LOAN_DOCS[0]!, LOAN_DOCS[1]!, LOAN_DOCS[3]!]);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;

    setStep(0);
    setError(null);
    setIsSubmitting(false);
    setCreatedLoanNo(null);
    setSavedAsDraft(false);
    setSubmissionKey(`ln-app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    if (initialMemberId) setMemberId(initialMemberId);
    else if (!memberId && eligibleMembers[0]) setMemberId(eligibleMembers[0].id);
  }, [open, initialMemberId, eligibleMembers, memberId]);

  const selectedMember = state.members.find((m) => m.id === memberId) ?? eligibleMembers[0];
  const selectedProduct = state.loanProducts.find((p) => p.id === productId) ?? state.loanProducts[0]!;
  const principalMinor = parsePhpInputToMinor(amountPhp);

  const preview = useMemo(
    () =>
      computeLoanPreview({
        principalMinor: Math.max(0, principalMinor),
        product: selectedProduct,
        termMonths: Math.max(1, termMonths),
        frequency,
        startDateIso: state.settings.reportingDate,
      }),
    [principalMinor, selectedProduct, termMonths, frequency, state.settings.reportingDate],
  );

  // Sum existing monthly loan service for selected member
  const existingMonthlyServiceMinor = useMemo(() => {
    if (!selectedMember) return 0;
    return state.loans
      .filter((l) => l.memberId === selectedMember.id && (l.status === 'active' || l.status === 'overdue' || l.status === 'restructured'))
      .reduce((sum, l) => {
        const nextInst = l.schedule.find((s) => s.status !== 'paid');
        if (!nextInst) return sum;
        return sum + (l.frequency === 'semi_monthly' ? nextInst.totalDueMinor * 2 : nextInst.totalDueMinor);
      }, 0);
  }, [selectedMember, state.loans]);

  const capacity = useMemo(() => {
    if (!selectedMember) {
      return { netDisposableIncomeMinor: 0, projectedDebtToIncomePct: 0, netSurplusAfterLoanMinor: 0 };
    }
    return computeCapacityToPay({
      monthlyIncomeMinor: selectedMember.monthlyIncomeMinor,
      monthlyExpensesMinor: selectedMember.monthlyExpensesMinor,
      existingMonthlyLoanServiceMinor: existingMonthlyServiceMinor,
      proposedMonthlyLoanServiceMinor: preview.monthlyEquivalentDebtServiceMinor,
    });
  }, [selectedMember, existingMonthlyServiceMinor, preview.monthlyEquivalentDebtServiceMinor]);

  const exceedsDtiCap = capacity.projectedDebtToIncomePct > selectedProduct.maxDebtToIncomePct;

  const toggleDoc = (doc: string) => {
    setSupportingDocs((prev) => (prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]));
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (!selectedMember) return 'Select an eligible borrowing member.';
      if (!purpose.trim() || purpose.trim().length < 6) return 'Provide a clear loan purpose (at least 6 characters).';
    }
    if (targetStep === 1) {
      if (principalMinor < selectedProduct.minAmountMinor || principalMinor > selectedProduct.maxAmountMinor) {
        return `Loan amount must be between ${formatPhp(selectedProduct.minAmountMinor)} and ${formatPhp(selectedProduct.maxAmountMinor)} for ${selectedProduct.name}.`;
      }
      if (termMonths < 3 || termMonths > selectedProduct.maxTermMonths) {
        return `Term must be between 3 and ${selectedProduct.maxTermMonths} months for this product.`;
      }
    }
    if (targetStep === 2) {
      if (!coMakerName.trim()) return 'Specify a qualified co-maker or guarantor.';
    }
    if (targetStep === 3) {
      if (supportingDocs.length < 2) return 'Confirm at least 2 supporting documents before proceeding.';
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

  const commitLoan = (asDraft: boolean) => {
    if (isSubmitting || !selectedMember) return;
    setIsSubmitting(true);
    const seq = 187 + state.loans.length;
    const expectedLoanNo = `LN-2026-0${seq}`;
    dispatch({
      type: 'CREATE_LOAN',
      payload: {
        submissionKey: `${submissionKey}-${asDraft ? 'draft' : 'submit'}`,
        memberId: selectedMember.id,
        productId: selectedProduct.id,
        purpose: purpose.trim(),
        principalMinor,
        termMonths,
        frequency,
        coMakerName: coMakerName.trim(),
        collateralNote: collateralNote.trim(),
        supportingDocs,
        debtToIncomePct: Number(capacity.projectedDebtToIncomePct.toFixed(1)),
        saveAsDraft: asDraft,
      },
    });
    setSavedAsDraft(asDraft);
    setCreatedLoanNo(expectedLoanNo);
    setStep(5);
    setIsSubmitting(false);
  };

  return (
    <WizardShell
      open={open}
      onClose={onClose}
      title="Loan Application Wizard"
      subtitle="Structured CDA MC 2024-07 credit intake with deductions, capacity-to-pay assessment, and repayment schedule."
      steps={STEPS}
      currentStep={step}
      onStepChange={(next) => {
        setError(null);
        setStep(next);
      }}
      validationError={error}
      isDirty={purpose.trim().length > 0}
      isComplete={step === 5}
      isSubmitting={isSubmitting}
      submitLabel="Submit for Credit Evaluation"
      onValidateAndNext={handleNext}
      onSubmit={() => commitLoan(false)}
      extraFooterLeft={
        step === 4 ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => commitLoan(true)}
            disabled={isSubmitting}
          >
            Save as Draft
          </button>
        ) : null
      }
    >
      {step === 0 ? (
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="ln-member">
              Borrowing Member<span className="field-required">*</span>
            </label>
            <select
              id="ln-member"
              className="select"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
            >
              {eligibleMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberNo} — {m.fullName} (Paid-Up: {formatPhp(m.paidUpShareCapitalMinor)})
                </option>
              ))}
            </select>
            <span className="field-hint">Only active and probationary members appear for new intake.</span>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="ln-product">
              Loan Product<span className="field-required">*</span>
            </label>
            <select
              id="ln-product"
              className="select"
              value={productId}
              onChange={(e) => {
                const nextProd = state.loanProducts.find((p) => p.id === e.target.value);
                setProductId(e.target.value);
                if (nextProd && termMonths > nextProd.maxTermMonths) {
                  setTermMonths(nextProd.maxTermMonths);
                }
              }}
            >
              {state.loanProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name} ({p.annualInterestRatePct}% p.a., max {p.maxTermMonths} mos)
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label className="field-label" htmlFor="ln-purpose">
              Specific Purpose of Loan<span className="field-required">*</span>
            </label>
            <textarea
              id="ln-purpose"
              className="textarea"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Describe productive or provident purpose (e.g., working capital inventory restock, clinic equipment, tuition)..."
            />
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="stack-md">
          <div className="form-grid form-grid--3">
            <div className="field">
              <label className="field-label" htmlFor="ln-amount">
                Principal Amount (PHP)<span className="field-required">*</span>
              </label>
              <input
                id="ln-amount"
                type="number"
                step="1000"
                className="input num"
                value={amountPhp}
                onChange={(e) => setAmountPhp(e.target.value)}
              />
              <span className="field-hint">
                Range: {formatPhp(selectedProduct.minAmountMinor)} – {formatPhp(selectedProduct.maxAmountMinor)}
              </span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ln-term">
                Repayment Term (Months)<span className="field-required">*</span>
              </label>
              <input
                id="ln-term"
                type="number"
                min="3"
                max={selectedProduct.maxTermMonths}
                className="input num"
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
              />
              <span className="field-hint">Policy max: {selectedProduct.maxTermMonths} months</span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ln-frequency">
                Repayment Frequency
              </label>
              <select
                id="ln-frequency"
                className="select"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RepaymentFrequency)}
              >
                <option value="monthly">Monthly ({termMonths} installments)</option>
                <option value="semi_monthly">Semi-Monthly ({termMonths * 2} installments)</option>
              </select>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">Interest Assumptions &amp; Standard Deductions</span>
              <span className="badge badge--primary">
                {selectedProduct.annualInterestRatePct}% p.a. Diminishing Balance
              </span>
            </div>
            <div className="panel-body">
              <div className="kv-grid kv-grid--2">
                <div className="kv-item">
                  <span className="kv-label">Service &amp; Filing Fee ({selectedProduct.serviceFeePct}%)</span>
                  <span className="kv-value num">{formatPhp(preview.serviceFeeMinor)}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Share Capital Retention ({selectedProduct.shareRetentionPct}%)</span>
                  <span className="kv-value num">{formatPhp(preview.shareRetentionMinor)}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Credit Life Insurance ({selectedProduct.insuranceFeePct}%)</span>
                  <span className="kv-value num">{formatPhp(preview.insuranceFeeMinor)}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Estimated Net Proceeds to Member</span>
                  <span className="kv-value num" style={{ color: 'var(--color-primary)' }}>
                    {formatPhp(preview.netProceedsMinor)}
                  </span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Periodic Installment ({frequency === 'monthly' ? 'Monthly' : 'Semi-Monthly'})</span>
                  <span className="kv-value num">{formatPhp(preview.periodicInstallmentMinor)}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Total Illustrative Interest Over Term</span>
                  <span className="kv-value num">{formatPhp(preview.totalInterestMinor)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {step === 2 && selectedMember ? (
        <div className="stack-md">
          {exceedsDtiCap ? (
            <div className="notice notice--pending" role="status">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                Projected Debt-to-Income ratio ({formatPercent(capacity.projectedDebtToIncomePct)}) exceeds the {selectedProduct.maxDebtToIncomePct}% policy ceiling. Credit Committee exception justification will be required during evaluation.
              </span>
            </div>
          ) : (
            <div className="notice notice--info">
              <span>
                Capacity-to-pay ratio ({formatPercent(capacity.projectedDebtToIncomePct)}) is within the {selectedProduct.maxDebtToIncomePct}% Board credit policy limit.
              </span>
            </div>
          )}

          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Declared Monthly Gross Income</span>
              <span className="kv-value num">{formatPhp(selectedMember.monthlyIncomeMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Monthly Living Expenses</span>
              <span className="kv-value num">{formatPhp(selectedMember.monthlyExpensesMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Existing Monthly Cooperative Debt Service</span>
              <span className="kv-value num">{formatPhp(existingMonthlyServiceMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Proposed New Monthly Debt Service</span>
              <span className="kv-value num">{formatPhp(preview.monthlyEquivalentDebtServiceMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Projected Debt-to-Income Ratio (DTI)</span>
              <span className="kv-value num">{formatPercent(capacity.projectedDebtToIncomePct)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Net Monthly Surplus After All Loan Payments</span>
              <span className="kv-value num">{formatPhp(capacity.netSurplusAfterLoanMinor)}</span>
            </div>
          </div>

          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="field-label" htmlFor="ln-comaker">
                Qualified Co-Maker Name<span className="field-required">*</span>
              </label>
              <input
                id="ln-comaker"
                className="input"
                value={coMakerName}
                onChange={(e) => setCoMakerName(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ln-collateral">
                Collateral / Holdout Undertaking
              </label>
              <input
                id="ln-collateral"
                className="input"
                value={collateralNote}
                onChange={(e) => setCollateralNote(e.target.value)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="stack-md">
          <fieldset style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 'var(--space-3)' }}>
            <legend style={{ fontWeight: 600, fontSize: 'var(--text-xs)', padding: '0 6px' }}>
              Supporting Documents &amp; Consumer Protection Disclosures
            </legend>
            <div className="stack-sm">
              {LOAN_DOCS.map((doc) => (
                <label key={doc} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={supportingDocs.includes(doc)}
                    onChange={() => toggleDoc(doc)}
                  />
                  <span>{doc}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <h2 className="panel-title" style={{ marginBottom: 'var(--space-2)' }}>
              Illustrative Amortization Schedule Preview (First 6 Installments of {preview.schedule.length})
            </h2>
            <div className="table-region" tabIndex={0} role="region" aria-label="Repayment schedule preview">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Due Date</th>
                    <th className="num">Principal</th>
                    <th className="num">Interest</th>
                    <th className="num">Total Due</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.schedule.slice(0, 6).map((row) => (
                    <tr key={row.installmentNo}>
                      <td className="num">{row.installmentNo}</td>
                      <td className="mono">{row.dueDate}</td>
                      <td className="num">{formatPhp(row.principalDueMinor)}</td>
                      <td className="num">{formatPhp(row.interestDueMinor)}</td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {formatPhp(row.totalDueMinor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {step === 4 && selectedMember ? (
        <div className="stack-md">
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Borrower</span>
              <span className="kv-value">
                {selectedMember.fullName} ({selectedMember.memberNo})
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Loan Product</span>
              <span className="kv-value">
                {selectedProduct.name} ({selectedProduct.annualInterestRatePct}% p.a.)
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Principal / Net Proceeds</span>
              <span className="kv-value num">
                {formatPhp(principalMinor)} / {formatPhp(preview.netProceedsMinor)}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Installments &amp; Frequency</span>
              <span className="kv-value">
                {preview.installmentCount} {frequency === 'monthly' ? 'monthly' : 'semi-monthly'} payments of{' '}
                {formatPhp(preview.periodicInstallmentMinor)}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Projected DTI / Co-Maker</span>
              <span className="kv-value">
                {formatPercent(capacity.projectedDebtToIncomePct)} · {coMakerName}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Loan Purpose</span>
              <span className="kv-value">{purpose}</span>
            </div>
          </div>
        </div>
      ) : null}

      {step === 5 && selectedMember ? (
        <div className="sample-document">
          <SampleDocumentBanner
            documentTitle="Loan Application & RA 11765 Disclosure Summary"
            referenceNo={createdLoanNo ?? 'LN-2026'}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)', color: 'var(--color-completed-ink)', fontWeight: 600 }}>
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              {savedAsDraft
                ? 'Loan saved as Draft. Resume evaluation from the Lending pipeline.'
                : 'Loan application submitted to Credit Evaluation queue.'}
            </span>
          </div>
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Loan Account Reference</span>
              <span className="kv-value mono">{createdLoanNo}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Member</span>
              <span className="kv-value">{selectedMember.fullName}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Gross Principal Approved Request</span>
              <span className="kv-value num">{formatPhp(principalMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Estimated Net Proceeds Upon Release</span>
              <span className="kv-value num">{formatPhp(preview.netProceedsMinor)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </WizardShell>
  );
}

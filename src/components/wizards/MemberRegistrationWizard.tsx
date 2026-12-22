import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { formatPhp, parsePhpInputToMinor } from '../../domain/money';
import type { Member, MembershipType } from '../../domain/types';
import { useCoop } from '../../state/coopStore';
import { SampleDocumentBanner } from '../ui/SampleDocumentBanner';
import { WizardShell, type WizardStepDef } from '../ui/WizardShell';

const STEPS: WizardStepDef[] = [
  { id: 'personal', label: 'Personal Information', shortLabel: 'Personal' },
  { id: 'membership', label: 'Membership Details', shortLabel: 'Membership' },
  { id: 'documents', label: 'Supporting Documents', shortLabel: 'Documents' },
  { id: 'contributions', label: 'Initial Contributions', shortLabel: 'Contributions' },
  { id: 'review', label: 'Review Summary', shortLabel: 'Review' },
  { id: 'confirmation', label: 'Confirmation', shortLabel: 'Done' },
];

const AVAILABLE_DOCS = [
  'Philippine National ID (PhilSys) / Government ID',
  'Barangay Clearance or Proof of Residence',
  'Pre-Membership Education Seminar (PMES) Certificate',
  'Proof of Income / Business Permit / Latest Payslip',
  '2x2 ID Photograph & Specimen Signature Card',
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function MemberRegistrationWizard({ open, onClose }: Props) {
  const { state, dispatch } = useCoop();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submissionKey, setSubmissionKey] = useState(() => `mem-reg-${Date.now()}`);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdMemberNo, setCreatedMemberNo] = useState<string | null>(null);

  // Step 1: Personal Info
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('1990-05-14');
  const [civilStatus, setCivilStatus] = useState<Member['civilStatus']>('Married');
  const [tin, setTin] = useState('');
  const [mobile, setMobile] = useState('+63 917 ');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('Brgy. Poblacion Norte, San Isidro, Cebu');

  // Step 2: Membership Details
  const [membershipType, setMembershipType] = useState<MembershipType>('regular');
  const [occupation, setOccupation] = useState('');
  const [employerOrBusiness, setEmployerOrBusiness] = useState('');
  const [monthlyIncomePhp, setMonthlyIncomePhp] = useState('42000');
  const [monthlyExpensesPhp, setMonthlyExpensesPhp] = useState('20000');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryRelation, setBeneficiaryRelation] = useState('Spouse');
  const [pmesCompleted, setPmesCompleted] = useState(true);

  // Step 3: Documents
  const [docs, setDocs] = useState<string[]>([
    AVAILABLE_DOCS[0]!,
    AVAILABLE_DOCS[1]!,
    AVAILABLE_DOCS[2]!,
  ]);

  // Step 4: Initial Contributions
  const [subscribedPhp, setSubscribedPhp] = useState('20000');
  const [paidUpPhp, setPaidUpPhp] = useState('5000');
  const [initialSavingsPhp, setInitialSavingsPhp] = useState('1000');

  useEffect(() => {
    if (open) {
      setStep(0);
      setError(null);
      setIsSubmitting(false);
      setCreatedMemberNo(null);
      setSubmissionKey(`mem-reg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    }
  }, [open]);

  const subscribedMinor = parsePhpInputToMinor(subscribedPhp);
  const paidUpMinor = parsePhpInputToMinor(paidUpPhp);
  const savingsMinor = parsePhpInputToMinor(initialSavingsPhp);
  const membershipFeeMinor = state.settings.membershipFeeMinor;
  const totalCashDueMinor = paidUpMinor + savingsMinor + membershipFeeMinor;

  const isDirty = useMemo(
    () => firstName.trim().length > 0 || lastName.trim().length > 0 || occupation.trim().length > 0,
    [firstName, lastName, occupation],
  );

  const toggleDoc = (doc: string) => {
    setDocs((prev) => (prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]));
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 0) {
      if (!firstName.trim() || !lastName.trim()) return 'Enter both first name and last name.';
      if (!mobile.trim() || mobile.trim().length < 10) return 'Enter a valid Philippine mobile number.';
      if (!address.trim()) return 'Enter residential address.';
    }
    if (targetStep === 1) {
      if (!occupation.trim() || !employerOrBusiness.trim()) {
        return 'Enter occupation and employer or business name.';
      }
      if (parsePhpInputToMinor(monthlyIncomePhp) <= 0) return 'Monthly income must be greater than ₱0.00.';
      if (!beneficiaryName.trim()) return 'Specify at least one designated beneficiary.';
    }
    if (targetStep === 2) {
      if (docs.length < 2) return 'Select at least two verified supporting documents (ID + Residence/PMES).';
    }
    if (targetStep === 3) {
      if (subscribedMinor < state.settings.minimumSubscribedSharesMinor) {
        return `Minimum subscribed share capital is ${formatPhp(state.settings.minimumSubscribedSharesMinor)}.`;
      }
      if (paidUpMinor < state.settings.minInitialShareCapitalMinor) {
        return `Minimum initial paid-up share capital is ${formatPhp(state.settings.minInitialShareCapitalMinor)}.`;
      }
      if (paidUpMinor > subscribedMinor) {
        return 'Initial paid-up share capital cannot exceed subscribed share capital.';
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
    if (isSubmitting) return;
    setIsSubmitting(true);
    const nextSeq = 200 + state.members.length;
    const expectedNo = `SICCC-2026-0${nextSeq}`;
    dispatch({
      type: 'REGISTER_MEMBER',
      payload: {
        submissionKey,
        firstName: firstName.trim(),
        middleName: middleName.trim() || undefined,
        lastName: lastName.trim(),
        birthDate,
        civilStatus,
        tin: tin.trim() || 'Pending TIN',
        mobile: mobile.trim(),
        email: email.trim() || `${firstName.trim().toLowerCase()}.${lastName.trim().toLowerCase()}@example.ph`,
        address: address.trim(),
        occupation: occupation.trim(),
        employerOrBusiness: employerOrBusiness.trim(),
        monthlyIncomeMinor: parsePhpInputToMinor(monthlyIncomePhp),
        monthlyExpensesMinor: parsePhpInputToMinor(monthlyExpensesPhp),
        membershipType,
        beneficiaryName: beneficiaryName.trim(),
        beneficiaryRelation,
        pmesCompleted,
        documentsProvided: docs,
        subscribedShareCapitalMinor: subscribedMinor,
        initialPaidUpMinor: paidUpMinor,
        initialSavingsMinor: savingsMinor,
        membershipFeeMinor,
      },
    });
    setCreatedMemberNo(expectedNo);
    setStep(5);
    setIsSubmitting(false);
  };

  return (
    <WizardShell
      open={open}
      onClose={onClose}
      title="Member Registration Wizard"
      subtitle="Onboard a new cooperative member with KYC checklist and initial paid-up share capital posting."
      steps={STEPS}
      currentStep={step}
      onStepChange={(next) => {
        setError(null);
        setStep(next);
      }}
      validationError={error}
      isDirty={isDirty}
      isComplete={step === 5}
      isSubmitting={isSubmitting}
      submitLabel="Register Member & Post Initial Contributions"
      onValidateAndNext={handleNext}
      onSubmit={handleSubmit}
    >
      {step === 0 ? (
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="reg-first-name">
              First Name<span className="field-required">*</span>
            </label>
            <input
              id="reg-first-name"
              className="input"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g., Clarita"
              autoFocus
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-middle-name">
              Middle Name
            </label>
            <input
              id="reg-middle-name"
              className="input"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              placeholder="e.g., Mendoza"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-last-name">
              Last Name<span className="field-required">*</span>
            </label>
            <input
              id="reg-last-name"
              className="input"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g., Pangilinan"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-birth-date">
              Date of Birth
            </label>
            <input
              id="reg-birth-date"
              type="date"
              className="input"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-civil-status">
              Civil Status
            </label>
            <select
              id="reg-civil-status"
              className="select"
              value={civilStatus}
              onChange={(e) => setCivilStatus(e.target.value as Member['civilStatus'])}
            >
              <option value="Single">Single</option>
              <option value="Married">Married</option>
              <option value="Widowed">Widowed</option>
              <option value="Separated">Separated</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-tin">
              Tax Identification Number (TIN)
            </label>
            <input
              id="reg-tin"
              className="input"
              value={tin}
              onChange={(e) => setTin(e.target.value)}
              placeholder="000-000-000-000"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-mobile">
              Mobile Number<span className="field-required">*</span>
            </label>
            <input
              id="reg-mobile"
              className="input"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@example.ph"
            />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label className="field-label" htmlFor="reg-address">
              Complete Barangay / Municipal Address<span className="field-required">*</span>
            </label>
            <input
              id="reg-address"
              className="input"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="form-grid form-grid--2">
          <div className="field">
            <label className="field-label" htmlFor="reg-type">
              Membership Classification
            </label>
            <select
              id="reg-type"
              className="select"
              value={membershipType}
              onChange={(e) => setMembershipType(e.target.value as MembershipType)}
            >
              <option value="regular">Regular Member (Voting + Full Lending Rights)</option>
              <option value="associate">Associate Member (Non-Voting / Limited Credit)</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-occupation">
              Occupation / Primary Livelihood<span className="field-required">*</span>
            </label>
            <input
              id="reg-occupation"
              className="input"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="e.g., Retail Store Owner"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-employer">
              Employer or Business Name<span className="field-required">*</span>
            </label>
            <input
              id="reg-employer"
              className="input"
              value={employerOrBusiness}
              onChange={(e) => setEmployerOrBusiness(e.target.value)}
              placeholder="e.g., Pangilinan Mini-Mart"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-income">
              Gross Monthly Income (PHP)<span className="field-required">*</span>
            </label>
            <input
              id="reg-income"
              type="number"
              min="0"
              step="500"
              className="input num"
              value={monthlyIncomePhp}
              onChange={(e) => setMonthlyIncomePhp(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-expenses">
              Estimated Monthly Household Expenses (PHP)
            </label>
            <input
              id="reg-expenses"
              type="number"
              min="0"
              step="500"
              className="input num"
              value={monthlyExpensesPhp}
              onChange={(e) => setMonthlyExpensesPhp(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-beneficiary">
              Designated Beneficiary<span className="field-required">*</span>
            </label>
            <input
              id="reg-beneficiary"
              className="input"
              value={beneficiaryName}
              onChange={(e) => setBeneficiaryName(e.target.value)}
              placeholder="Full name of beneficiary"
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-relation">
              Relationship to Member
            </label>
            <select
              id="reg-relation"
              className="select"
              value={beneficiaryRelation}
              onChange={(e) => setBeneficiaryRelation(e.target.value)}
            >
              <option value="Spouse">Spouse</option>
              <option value="Child">Child</option>
              <option value="Parent">Parent</option>
              <option value="Sibling">Sibling</option>
            </select>
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={pmesCompleted}
                onChange={(e) => setPmesCompleted(e.target.checked)}
              />
              <span>
                <strong>Pre-Membership Education Seminar (PMES) completed</strong> — required under RA 9520 for active regular membership status. Unchecked sets member as Probationary.
              </span>
            </label>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="stack-md">
          <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
            Confirm supporting KYC and cooperative onboarding documents physically inspected by the membership desk.
          </p>
          <fieldset style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 'var(--space-3)' }}>
            <legend style={{ fontWeight: 600, fontSize: 'var(--text-xs)', padding: '0 6px' }}>
              Submitted Documentary Requirements (select at least 2)
            </legend>
            <div className="stack-sm">
              {AVAILABLE_DOCS.map((doc) => (
                <label key={doc} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={docs.includes(doc)}
                    onChange={() => toggleDoc(doc)}
                  />
                  <span>{doc}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="stack-md">
          <div className="form-grid form-grid--3">
            <div className="field">
              <label className="field-label" htmlFor="reg-subscribed">
                Subscribed Share Capital (PHP)<span className="field-required">*</span>
              </label>
              <input
                id="reg-subscribed"
                type="number"
                min="10000"
                step="1000"
                className="input num"
                value={subscribedPhp}
                onChange={(e) => setSubscribedPhp(e.target.value)}
              />
              <span className="field-hint">
                Policy minimum: {formatPhp(state.settings.minimumSubscribedSharesMinor)}
              </span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="reg-paidup">
                Initial Paid-Up Share Capital (PHP)<span className="field-required">*</span>
              </label>
              <input
                id="reg-paidup"
                type="number"
                min="2000"
                step="500"
                className="input num"
                value={paidUpPhp}
                onChange={(e) => setPaidUpPhp(e.target.value)}
              />
              <span className="field-hint">
                Policy minimum: {formatPhp(state.settings.minInitialShareCapitalMinor)}
              </span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="reg-savings">
                Opening Savings Deposit (PHP — Illustrative)
              </label>
              <input
                id="reg-savings"
                type="number"
                min="0"
                step="500"
                className="input num"
                value={initialSavingsPhp}
                onChange={(e) => setInitialSavingsPhp(e.target.value)}
              />
              <span className="field-hint">Illustrative pending savings authority confirmation</span>
            </div>
          </div>

          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">One-Time Membership Fee (Acct 40140)</span>
              <span className="kv-value num">{formatPhp(membershipFeeMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Total Initial Cash Due (Debit 11110 Cash on Hand)</span>
              <span className="kv-value num" style={{ color: 'var(--color-primary)' }}>
                {formatPhp(totalCashDueMinor)}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="stack-md">
          <div className="notice notice--info">
            <span>
              Review all member details and accounting impact before posting. Submitting creates the member profile, share capital ledger entry, and a balanced General Ledger journal voucher.
            </span>
          </div>
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Applicant Full Name</span>
              <span className="kv-value">{[firstName, middleName, lastName].filter(Boolean).join(' ')}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Classification &amp; Initial Status</span>
              <span className="kv-value">
                {membershipType === 'regular' ? 'Regular' : 'Associate'} · {pmesCompleted ? 'Active' : 'Probationary'}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Occupation &amp; Monthly Income</span>
              <span className="kv-value">
                {occupation} ({formatPhp(parsePhpInputToMinor(monthlyIncomePhp))}/mo)
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Verified Supporting Docs</span>
              <span className="kv-value">{docs.length} documents confirmed</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Paid-Up / Subscribed Share Capital</span>
              <span className="kv-value num">
                {formatPhp(paidUpMinor)} / {formatPhp(subscribedMinor)}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Total Initial Cash Posted (GL 11110)</span>
              <span className="kv-value num">{formatPhp(totalCashDueMinor)}</span>
            </div>
          </div>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="sample-document">
          <SampleDocumentBanner
            documentTitle="Member Onboarding & Share Subscription Confirmation"
            referenceNo={createdMemberNo ?? 'SICCC-2026'}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)', color: 'var(--color-completed-ink)', fontWeight: 600 }}>
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>Member registered and initial contributions posted to General Ledger.</span>
          </div>
          <div className="kv-grid kv-grid--2">
            <div className="kv-item">
              <span className="kv-label">Assigned Member Number</span>
              <span className="kv-value mono">{createdMemberNo}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Member Name</span>
              <span className="kv-value">{[firstName, middleName, lastName].filter(Boolean).join(' ')}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Initial Paid-Up Share Capital</span>
              <span className="kv-value num">{formatPhp(paidUpMinor)}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Total Cash Receipted (Sample)</span>
              <span className="kv-value num">{formatPhp(totalCashDueMinor)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </WizardShell>
  );
}

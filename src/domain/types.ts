export type SimulatedRoleId =
  | 'general_manager'
  | 'loan_officer'
  | 'cashier_collector'
  | 'bookkeeper'
  | 'audit_committee';

export interface SimulatedRole {
  id: SimulatedRoleId;
  label: string;
  actorName: string;
  department: string;
  description: string;
  primarySurfaces: string[];
}

export type MemberStatus = 'active' | 'probationary' | 'delinquent' | 'inactive';
export type MembershipType = 'regular' | 'associate';

export interface MemberDocument {
  id: string;
  type: string;
  referenceNo: string;
  status: 'verified' | 'pending' | 'expired';
  uploadedDate: string;
}

export interface Member {
  id: string;
  memberNo: string;
  fullName: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  birthDate: string;
  civilStatus: 'Single' | 'Married' | 'Widowed' | 'Separated';
  tin: string;
  mobile: string;
  email: string;
  address: string;
  occupation: string;
  employerOrBusiness: string;
  monthlyIncomeMinor: number;
  monthlyExpensesMinor: number;
  membershipType: MembershipType;
  status: MemberStatus;
  joinedDate: string;
  subscribedShareCapitalMinor: number;
  paidUpShareCapitalMinor: number;
  savingsBalanceMinor: number;
  timeDepositBalanceMinor: number;
  pmesCompleted: boolean;
  documents: MemberDocument[];
  beneficiaryName: string;
  beneficiaryRelation: string;
}

export type LoanStatus =
  | 'draft'
  | 'applied'
  | 'evaluation'
  | 'approved'
  | 'active'
  | 'overdue'
  | 'restructured'
  | 'settled'
  | 'closed'
  | 'rejected'
  | 'cancelled'
  | 'written_off';

export type RepaymentFrequency = 'monthly' | 'semi_monthly';

export interface LoanProduct {
  id: string;
  code: string;
  name: string;
  annualInterestRatePct: number;
  maxTermMonths: number;
  minAmountMinor: number;
  maxAmountMinor: number;
  serviceFeePct: number;
  shareRetentionPct: number;
  insuranceFeePct: number;
  monthlyPenaltyRatePct: number;
  maxDebtToIncomePct: number;
}

export interface LoanInstallment {
  installmentNo: number;
  dueDate: string;
  principalDueMinor: number;
  interestDueMinor: number;
  totalDueMinor: number;
  paidMinor: number;
  status: 'paid' | 'partial' | 'upcoming' | 'overdue';
}

export interface LoanStatusEvent {
  date: string;
  status: LoanStatus;
  actor: string;
  note: string;
}

export interface LoanAccount {
  id: string;
  loanNo: string;
  memberId: string;
  productId: string;
  purpose: string;
  principalMinor: number;
  annualInterestRatePct: number;
  termMonths: number;
  frequency: RepaymentFrequency;
  serviceFeeMinor: number;
  shareRetentionMinor: number;
  insuranceFeeMinor: number;
  netProceedsMinor: number;
  outstandingPrincipalMinor: number;
  accruedInterestMinor: number;
  accruedPenaltyMinor: number;
  daysPastDue: number;
  debtToIncomePct: number;
  status: LoanStatus;
  appliedDate: string;
  approvedDate?: string;
  disbursedDate?: string;
  maturityDate?: string;
  supportingDocs: string[];
  coMakerName: string;
  collateralNote: string;
  schedule: LoanInstallment[];
  history: LoanStatusEvent[];
  loanOfficer: string;
}

export type PaymentMethod = 'cash' | 'bank_transfer' | 'gcash_illustrative' | 'payroll_deduction';

export interface PaymentReceipt {
  id: string;
  receiptNo: string;
  date: string;
  memberId: string;
  loanId: string;
  totalPaidMinor: number;
  penaltyPaidMinor: number;
  interestPaidMinor: number;
  principalPaidMinor: number;
  method: PaymentMethod;
  referenceNote: string;
  collectedBy: string;
  journalId: string;
}

export interface ShareCapitalTx {
  id: string;
  referenceNo: string;
  date: string;
  memberId: string;
  type: 'initial_subscription' | 'capital_buildup' | 'loan_retention' | 'dividend_credit';
  amountMinor: number;
  runningBalanceMinor: number;
  journalId: string;
  note: string;
}

export interface SavingsTx {
  id: string;
  referenceNo: string;
  date: string;
  memberId: string;
  accountType: 'regular_savings' | 'time_deposit';
  type: 'deposit' | 'withdrawal' | 'interest_credit';
  amountMinor: number;
  runningBalanceMinor: number;
  journalId: string;
  note: string;
}

export type AccountCategory = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
export type NormalBalance = 'debit' | 'credit';

export interface ChartAccount {
  code: string;
  name: string;
  category: AccountCategory;
  normalBalance: NormalBalance;
  isContra?: boolean;
  cdaGroup: string;
  illustrative?: boolean;
}

export interface JournalLine {
  accountCode: string;
  debitMinor: number;
  creditMinor: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  voucherNo: string;
  date: string;
  description: string;
  module:
    | 'opening'
    | 'membership'
    | 'share_capital'
    | 'savings'
    | 'lending'
    | 'collections'
    | 'treasury'
    | 'accounting';
  referenceNo: string;
  status: 'posted' | 'reversed';
  createdBy: string;
  reversesJournalId?: string;
  reversedByJournalId?: string;
  lines: JournalLine[];
}

export interface BankReconciliationItem {
  id: string;
  date: string;
  referenceNo: string;
  description: string;
  type: 'deposit_in_transit' | 'outstanding_check' | 'bank_charge';
  amountMinor: number;
  cleared: boolean;
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  module: string;
  action: string;
  actor: string;
  simulatedRole: SimulatedRoleId;
  referenceNo: string;
  summary: string;
  beforeSnapshot?: Record<string, string>;
  afterSnapshot?: Record<string, string>;
}

export interface CooperativeSettings {
  cooperativeName: string;
  shortName: string;
  cdaRegistrationNo: string;
  address: string;
  fiscalYearLabel: string;
  reportingDate: string;
  membershipFeeMinor: number;
  minInitialShareCapitalMinor: number;
  minimumSubscribedSharesMinor: number;
  bankStatementEndingMinor: number;
  statutoryReservePct: number;
  statutoryCetfPct: number;
  statutoryCdfPct: number;
  statutoryOptionalPct: number;
}

export interface CoopState {
  settings: CooperativeSettings;
  activeRole: SimulatedRoleId;
  members: Member[];
  loanProducts: LoanProduct[];
  loans: LoanAccount[];
  payments: PaymentReceipt[];
  shareCapitalTxs: ShareCapitalTx[];
  savingsTxs: SavingsTx[];
  chartOfAccounts: ChartAccount[];
  journals: JournalEntry[];
  bankReconItems: BankReconciliationItem[];
  auditLogs: AuditRecord[];
  processedSubmissionKeys: string[];
}

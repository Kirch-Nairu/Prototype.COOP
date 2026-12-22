import React, { createContext, useContext, useMemo, useReducer } from 'react';
import { computeDerivedFinancials, type DerivedFinancials } from '../domain/ledgerEngine';
import { computeLoanPreview, computePaymentAllocation, formatPhp } from '../domain/money';
import { createInitialCoopState, SIMULATED_ROLES } from '../domain/seedData';
import type {
  AuditRecord,
  CoopState,
  JournalEntry,
  JournalLine,
  LoanAccount,
  LoanProduct,
  LoanStatus,
  Member,
  MembershipType,
  PaymentMethod,
  PaymentReceipt,
  RepaymentFrequency,
  SimulatedRoleId,
} from '../domain/types';

export interface RegisterMemberPayload {
  submissionKey: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  birthDate: string;
  civilStatus: Member['civilStatus'];
  tin: string;
  mobile: string;
  email: string;
  address: string;
  occupation: string;
  employerOrBusiness: string;
  monthlyIncomeMinor: number;
  monthlyExpensesMinor: number;
  membershipType: MembershipType;
  beneficiaryName: string;
  beneficiaryRelation: string;
  pmesCompleted: boolean;
  documentsProvided: string[];
  subscribedShareCapitalMinor: number;
  initialPaidUpMinor: number;
  initialSavingsMinor: number;
  membershipFeeMinor: number;
}

export interface CreateLoanPayload {
  submissionKey: string;
  memberId: string;
  productId: string;
  purpose: string;
  principalMinor: number;
  termMonths: number;
  frequency: RepaymentFrequency;
  coMakerName: string;
  collateralNote: string;
  supportingDocs: string[];
  debtToIncomePct: number;
  saveAsDraft?: boolean;
}

export interface CollectPaymentPayload {
  submissionKey: string;
  memberId: string;
  loanId: string;
  paymentMinor: number;
  method: PaymentMethod;
  referenceNote: string;
}

export interface PostJournalPayload {
  submissionKey: string;
  date: string;
  description: string;
  referenceNo: string;
  lines: JournalLine[];
}

export type CoopAction =
  | { type: 'SET_ROLE'; role: SimulatedRoleId }
  | { type: 'RESET_DEMO' }
  | { type: 'REGISTER_MEMBER'; payload: RegisterMemberPayload }
  | { type: 'ADD_SHARE_CAPITAL'; payload: { submissionKey: string; memberId: string; amountMinor: number; note: string } }
  | {
      type: 'RECORD_SAVINGS_TX';
      payload: {
        submissionKey: string;
        memberId: string;
        accountType: 'regular_savings' | 'time_deposit';
        txType: 'deposit' | 'withdrawal';
        amountMinor: number;
        note: string;
      };
    }
  | { type: 'CREATE_LOAN'; payload: CreateLoanPayload }
  | {
      type: 'TRANSITION_LOAN';
      payload: {
        loanId: string;
        targetStatus: LoanStatus;
        note: string;
        extendedTermMonths?: number;
      };
    }
  | { type: 'COLLECT_PAYMENT'; payload: CollectPaymentPayload }
  | { type: 'POST_JOURNAL'; payload: PostJournalPayload }
  | { type: 'REVERSE_JOURNAL'; payload: { journalId: string; reason: string } }
  | { type: 'TOGGLE_BANK_RECON_ITEM'; payload: { itemId: string } }
  | { type: 'UPDATE_LOAN_PRODUCT'; payload: LoanProduct };

function currentActor(state: CoopState): { name: string; role: SimulatedRoleId } {
  const found = SIMULATED_ROLES.find((r) => r.id === state.activeRole) ?? SIMULATED_ROLES[0]!;
  return { name: found.actorName, role: found.id };
}

function nowTimestamp(reportingDate: string): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${reportingDate} ${hh}:${mm}`;
}

function nextVoucherNo(journals: JournalEntry[]): string {
  const num = 183 + journals.length;
  return `JV-2026-${String(num).padStart(4, '0')}`;
}

function appendAudit(
  state: CoopState,
  entry: Omit<AuditRecord, 'id' | 'timestamp' | 'actor' | 'simulatedRole'>,
): AuditRecord[] {
  const actor = currentActor(state);
  const record: AuditRecord = {
    id: `aud-${Date.now()}-${state.auditLogs.length + 1}`,
    timestamp: nowTimestamp(state.settings.reportingDate),
    actor: actor.name,
    simulatedRole: actor.role,
    ...entry,
  };
  return [record, ...state.auditLogs];
}

export function coopReducer(state: CoopState, action: CoopAction): CoopState {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, activeRole: action.role };

    case 'RESET_DEMO':
      return createInitialCoopState();

    case 'REGISTER_MEMBER': {
      const p = action.payload;
      if (state.processedSubmissionKeys.includes(p.submissionKey)) return state;
      const actor = currentActor(state);
      const seq = 200 + state.members.length;
      const memberId = `mem-${seq}`;
      const memberNo = `SICCC-2026-0${seq}`;
      const fullName = [p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ');
      const today = state.settings.reportingDate;

      const newMember: Member = {
        id: memberId,
        memberNo,
        fullName,
        firstName: p.firstName,
        middleName: p.middleName,
        lastName: p.lastName,
        birthDate: p.birthDate,
        civilStatus: p.civilStatus,
        tin: p.tin,
        mobile: p.mobile,
        email: p.email,
        address: p.address,
        occupation: p.occupation,
        employerOrBusiness: p.employerOrBusiness,
        monthlyIncomeMinor: p.monthlyIncomeMinor,
        monthlyExpensesMinor: p.monthlyExpensesMinor,
        membershipType: p.membershipType,
        status: p.pmesCompleted ? 'active' : 'probationary',
        joinedDate: today,
        subscribedShareCapitalMinor: p.subscribedShareCapitalMinor,
        paidUpShareCapitalMinor: p.initialPaidUpMinor,
        savingsBalanceMinor: p.initialSavingsMinor,
        timeDepositBalanceMinor: 0,
        pmesCompleted: p.pmesCompleted,
        beneficiaryName: p.beneficiaryName,
        beneficiaryRelation: p.beneficiaryRelation,
        documents: p.documentsProvided.map((doc, idx) => ({
          id: `doc-${seq}-${idx + 1}`,
          type: doc,
          referenceNo: `SUB-${seq}-${idx + 1}`,
          status: 'verified',
          uploadedDate: today,
        })),
      };

      const totalCashIn = p.initialPaidUpMinor + p.initialSavingsMinor + p.membershipFeeMinor;
      const journalId = `jv-${state.journals.length + 10}`;
      const voucherNo = nextVoucherNo(state.journals);
      const lines: JournalLine[] = [
        { accountCode: '11110', debitMinor: totalCashIn, creditMinor: 0, memo: `Initial member cash intake (${memberNo})` },
        { accountCode: '30110', debitMinor: 0, creditMinor: p.initialPaidUpMinor, memo: `Initial paid-up share capital (${fullName})` },
        { accountCode: '40140', debitMinor: 0, creditMinor: p.membershipFeeMinor, memo: `Membership fee (${memberNo})` },
      ];
      if (p.initialSavingsMinor > 0) {
        lines.push({
          accountCode: '21110',
          debitMinor: 0,
          creditMinor: p.initialSavingsMinor,
          memo: `Initial illustrative savings deposit (${memberNo})`,
        });
      }

      const jv: JournalEntry = {
        id: journalId,
        voucherNo,
        date: today,
        description: `Member onboarding contributions — ${fullName} (${memberNo})`,
        module: 'membership',
        referenceNo: memberNo,
        status: 'posted',
        createdBy: actor.name,
        lines,
      };

      const shareTx = {
        id: `sc-${state.shareCapitalTxs.length + 10}`,
        referenceNo: voucherNo,
        date: today,
        memberId,
        type: 'initial_subscription' as const,
        amountMinor: p.initialPaidUpMinor,
        runningBalanceMinor: p.initialPaidUpMinor,
        journalId,
        note: 'Initial paid-up share capital upon registration',
      };

      const savingsTxs =
        p.initialSavingsMinor > 0
          ? [
              {
                id: `sav-${state.savingsTxs.length + 10}`,
                referenceNo: voucherNo,
                date: today,
                memberId,
                accountType: 'regular_savings' as const,
                type: 'deposit' as const,
                amountMinor: p.initialSavingsMinor,
                runningBalanceMinor: p.initialSavingsMinor,
                journalId,
                note: 'Initial illustrative savings opening deposit',
              },
              ...state.savingsTxs,
            ]
          : state.savingsTxs;

      return {
        ...state,
        members: [newMember, ...state.members],
        journals: [jv, ...state.journals],
        shareCapitalTxs: [shareTx, ...state.shareCapitalTxs],
        savingsTxs,
        processedSubmissionKeys: [...state.processedSubmissionKeys, p.submissionKey],
        auditLogs: appendAudit(state, {
          module: 'Membership',
          action: 'Member Registered',
          referenceNo: memberNo,
          summary: `Registered ${fullName} (${p.membershipType}) with ${formatPhp(p.initialPaidUpMinor)} paid-up share capital.`,
          afterSnapshot: {
            memberNo,
            status: newMember.status,
            paidUpShareCapital: formatPhp(p.initialPaidUpMinor),
            journalVoucher: voucherNo,
          },
        }),
      };
    }

    case 'ADD_SHARE_CAPITAL': {
      const { submissionKey, memberId, amountMinor, note } = action.payload;
      if (state.processedSubmissionKeys.includes(submissionKey) || amountMinor <= 0) return state;
      const member = state.members.find((m) => m.id === memberId);
      if (!member) return state;

      const actor = currentActor(state);
      const today = state.settings.reportingDate;
      const newPaidUp = member.paidUpShareCapitalMinor + amountMinor;
      const newSubscribed = Math.max(member.subscribedShareCapitalMinor, newPaidUp);
      const journalId = `jv-${state.journals.length + 10}`;
      const voucherNo = nextVoucherNo(state.journals);

      const jv: JournalEntry = {
        id: journalId,
        voucherNo,
        date: today,
        description: `Share capital contribution — ${member.fullName}`,
        module: 'share_capital',
        referenceNo: `SC-${member.memberNo}`,
        status: 'posted',
        createdBy: actor.name,
        lines: [
          { accountCode: '11110', debitMinor: amountMinor, creditMinor: 0, memo: 'Cash received for share capital' },
          { accountCode: '30110', debitMinor: 0, creditMinor: amountMinor, memo: `Paid-up share capital (${member.memberNo})` },
        ],
      };

      return {
        ...state,
        members: state.members.map((m) =>
          m.id === memberId
            ? { ...m, paidUpShareCapitalMinor: newPaidUp, subscribedShareCapitalMinor: newSubscribed }
            : m,
        ),
        shareCapitalTxs: [
          {
            id: `sc-${state.shareCapitalTxs.length + 10}`,
            referenceNo: voucherNo,
            date: today,
            memberId,
            type: 'capital_buildup',
            amountMinor,
            runningBalanceMinor: newPaidUp,
            journalId,
            note: note || 'Member capital build-up contribution',
          },
          ...state.shareCapitalTxs,
        ],
        journals: [jv, ...state.journals],
        processedSubmissionKeys: [...state.processedSubmissionKeys, submissionKey],
        auditLogs: appendAudit(state, {
          module: 'Share Capital',
          action: 'Share Capital Contribution Posted',
          referenceNo: voucherNo,
          summary: `Recorded ${formatPhp(amountMinor)} paid-up share capital for ${member.fullName}.`,
          beforeSnapshot: { paidUpShareCapital: formatPhp(member.paidUpShareCapitalMinor) },
          afterSnapshot: { paidUpShareCapital: formatPhp(newPaidUp) },
        }),
      };
    }

    case 'RECORD_SAVINGS_TX': {
      const { submissionKey, memberId, accountType, txType, amountMinor, note } = action.payload;
      if (state.processedSubmissionKeys.includes(submissionKey) || amountMinor <= 0) return state;
      const member = state.members.find((m) => m.id === memberId);
      if (!member) return state;

      const currentBal = accountType === 'regular_savings' ? member.savingsBalanceMinor : member.timeDepositBalanceMinor;
      if (txType === 'withdrawal' && amountMinor > currentBal) return state;

      const newBal = txType === 'deposit' ? currentBal + amountMinor : currentBal - amountMinor;
      const accountCode = accountType === 'regular_savings' ? '21110' : '21120';
      const actor = currentActor(state);
      const today = state.settings.reportingDate;
      const journalId = `jv-${state.journals.length + 10}`;
      const voucherNo = nextVoucherNo(state.journals);

      const jv: JournalEntry = {
        id: journalId,
        voucherNo,
        date: today,
        description: `Illustrative ${accountType === 'regular_savings' ? 'Savings' : 'Time Deposit'} ${txType} — ${member.fullName}`,
        module: 'savings',
        referenceNo: voucherNo,
        status: 'posted',
        createdBy: actor.name,
        lines:
          txType === 'deposit'
            ? [
                { accountCode: '11110', debitMinor: amountMinor, creditMinor: 0, memo: 'Cash deposit received (illustrative)' },
                { accountCode, debitMinor: 0, creditMinor: amountMinor, memo: `${member.memberNo} deposit liability` },
              ]
            : [
                { accountCode, debitMinor: amountMinor, creditMinor: 0, memo: `${member.memberNo} withdrawal` },
                { accountCode: '11110', debitMinor: 0, creditMinor: amountMinor, memo: 'Cash withdrawal released (illustrative)' },
              ],
      };

      return {
        ...state,
        members: state.members.map((m) =>
          m.id === memberId
            ? accountType === 'regular_savings'
              ? { ...m, savingsBalanceMinor: newBal }
              : { ...m, timeDepositBalanceMinor: newBal }
            : m,
        ),
        savingsTxs: [
          {
            id: `sav-${state.savingsTxs.length + 10}`,
            referenceNo: voucherNo,
            date: today,
            memberId,
            accountType,
            type: txType,
            amountMinor,
            runningBalanceMinor: newBal,
            journalId,
            note: note || `Illustrative ${txType}`,
          },
          ...state.savingsTxs,
        ],
        journals: [jv, ...state.journals],
        processedSubmissionKeys: [...state.processedSubmissionKeys, submissionKey],
        auditLogs: appendAudit(state, {
          module: 'Savings',
          action: txType === 'deposit' ? 'Illustrative Deposit Recorded' : 'Illustrative Withdrawal Recorded',
          referenceNo: voucherNo,
          summary: `${txType === 'deposit' ? 'Deposited' : 'Withdrew'} ${formatPhp(amountMinor)} for ${member.fullName}.`,
          beforeSnapshot: { balance: formatPhp(currentBal) },
          afterSnapshot: { balance: formatPhp(newBal) },
        }),
      };
    }

    case 'CREATE_LOAN': {
      const p = action.payload;
      if (state.processedSubmissionKeys.includes(p.submissionKey)) return state;
      const member = state.members.find((m) => m.id === p.memberId);
      const product = state.loanProducts.find((lp) => lp.id === p.productId);
      if (!member || !product) return state;

      const actor = currentActor(state);
      const today = state.settings.reportingDate;
      const preview = computeLoanPreview({
        principalMinor: p.principalMinor,
        product,
        termMonths: p.termMonths,
        frequency: p.frequency,
        startDateIso: today,
      });

      const seq = 187 + state.loans.length;
      const loanNo = `LN-2026-0${seq}`;
      const status: LoanStatus = p.saveAsDraft ? 'draft' : 'applied';

      const newLoan: LoanAccount = {
        id: `ln-${seq}`,
        loanNo,
        memberId: member.id,
        productId: product.id,
        purpose: p.purpose,
        principalMinor: p.principalMinor,
        annualInterestRatePct: product.annualInterestRatePct,
        termMonths: p.termMonths,
        frequency: p.frequency,
        serviceFeeMinor: preview.serviceFeeMinor,
        shareRetentionMinor: preview.shareRetentionMinor,
        insuranceFeeMinor: preview.insuranceFeeMinor,
        netProceedsMinor: preview.netProceedsMinor,
        outstandingPrincipalMinor: p.principalMinor,
        accruedInterestMinor: 0,
        accruedPenaltyMinor: 0,
        daysPastDue: 0,
        debtToIncomePct: p.debtToIncomePct,
        status,
        appliedDate: today,
        maturityDate: preview.schedule[preview.schedule.length - 1]?.dueDate,
        supportingDocs: p.supportingDocs,
        coMakerName: p.coMakerName,
        collateralNote: p.collateralNote,
        schedule: preview.schedule,
        history: [
          {
            date: today,
            status,
            actor: actor.name,
            note: p.saveAsDraft
              ? 'Saved as draft application.'
              : `Submitted for credit evaluation (${product.name}, ${p.termMonths} mos).`,
          },
        ],
        loanOfficer: actor.name,
      };

      return {
        ...state,
        loans: [newLoan, ...state.loans],
        processedSubmissionKeys: [...state.processedSubmissionKeys, p.submissionKey],
        auditLogs: appendAudit(state, {
          module: 'Lending',
          action: p.saveAsDraft ? 'Loan Draft Saved' : 'Loan Application Submitted',
          referenceNo: loanNo,
          summary: `${member.fullName} — ${product.name} for ${formatPhp(p.principalMinor)} (${p.termMonths} mos).`,
          afterSnapshot: {
            status,
            principal: formatPhp(p.principalMinor),
            netProceeds: formatPhp(preview.netProceedsMinor),
            dti: `${p.debtToIncomePct.toFixed(1)}%`,
          },
        }),
      };
    }

    case 'TRANSITION_LOAN': {
      const { loanId, targetStatus, note, extendedTermMonths } = action.payload;
      const loan = state.loans.find((l) => l.id === loanId);
      if (!loan) return state;
      const member = state.members.find((m) => m.id === loan.memberId);
      const actor = currentActor(state);
      const today = state.settings.reportingDate;

      let updatedLoan: LoanAccount = {
        ...loan,
        status: targetStatus,
        history: [...loan.history, { date: today, status: targetStatus, actor: actor.name, note }],
      };

      let journals = state.journals;
      let members = state.members;
      let shareCapitalTxs = state.shareCapitalTxs;

      if (targetStatus === 'approved') {
        updatedLoan = { ...updatedLoan, approvedDate: today };
      }

      if (targetStatus === 'active' && loan.status === 'approved') {
        // Disburse loan & post double-entry journal
        const product = state.loanProducts.find((p) => p.id === loan.productId) ?? state.loanProducts[0]!;
        const preview = computeLoanPreview({
          principalMinor: loan.principalMinor,
          product,
          termMonths: loan.termMonths,
          frequency: loan.frequency,
          startDateIso: today,
        });
        updatedLoan = {
          ...updatedLoan,
          disbursedDate: today,
          maturityDate: preview.schedule[preview.schedule.length - 1]?.dueDate,
          schedule: preview.schedule,
          outstandingPrincipalMinor: loan.principalMinor,
          accruedInterestMinor: preview.schedule[0]?.interestDueMinor ?? 0,
        };

        const journalId = `jv-${journals.length + 10}`;
        const voucherNo = nextVoucherNo(journals);
        const lines: JournalLine[] = [
          { accountCode: '11410', debitMinor: loan.principalMinor, creditMinor: 0, memo: `Loan release ${loan.loanNo}` },
          { accountCode: '11130', debitMinor: 0, creditMinor: loan.netProceedsMinor, memo: `Net loan proceeds disbursed` },
          { accountCode: '40120', debitMinor: 0, creditMinor: loan.serviceFeeMinor + loan.insuranceFeeMinor, memo: `Service & insurance fees` },
        ];
        if (loan.shareRetentionMinor > 0) {
          lines.push({
            accountCode: '30110',
            debitMinor: 0,
            creditMinor: loan.shareRetentionMinor,
            memo: `Share capital retention (${member?.memberNo ?? loan.memberId})`,
          });
        }
        journals = [
          {
            id: journalId,
            voucherNo,
            date: today,
            description: `Loan disbursement — ${loan.loanNo} (${member?.fullName ?? 'Member'})`,
            module: 'lending',
            referenceNo: loan.loanNo,
            status: 'posted',
            createdBy: actor.name,
            lines,
          },
          ...journals,
        ];

        if (member && loan.shareRetentionMinor > 0) {
          const newPaidUp = member.paidUpShareCapitalMinor + loan.shareRetentionMinor;
          members = members.map((m) =>
            m.id === member.id
              ? { ...m, paidUpShareCapitalMinor: newPaidUp, subscribedShareCapitalMinor: Math.max(m.subscribedShareCapitalMinor, newPaidUp) }
              : m,
          );
          shareCapitalTxs = [
            {
              id: `sc-${shareCapitalTxs.length + 10}`,
              referenceNo: loan.loanNo,
              date: today,
              memberId: member.id,
              type: 'loan_retention',
              amountMinor: loan.shareRetentionMinor,
              runningBalanceMinor: newPaidUp,
              journalId,
              note: `Automatic share retention on disbursement of ${loan.loanNo}`,
            },
            ...shareCapitalTxs,
          ];
        }
      }

      if (targetStatus === 'overdue' && loan.status === 'active') {
        const penalty = Math.round(loan.outstandingPrincipalMinor * 0.02);
        updatedLoan = {
          ...updatedLoan,
          daysPastDue: Math.max(35, loan.daysPastDue),
          accruedPenaltyMinor: loan.accruedPenaltyMinor + penalty,
        };
        const journalId = `jv-${journals.length + 10}`;
        const voucherNo = nextVoucherNo(journals);
        journals = [
          {
            id: journalId,
            voucherNo,
            date: today,
            description: `Reclassify ${loan.loanNo} to Past Due Loans Receivable`,
            module: 'lending',
            referenceNo: loan.loanNo,
            status: 'posted',
            createdBy: actor.name,
            lines: [
              { accountCode: '11420', debitMinor: loan.outstandingPrincipalMinor, creditMinor: 0, memo: 'Reclassify to Past Due' },
              { accountCode: '11410', debitMinor: 0, creditMinor: loan.outstandingPrincipalMinor, memo: 'Transfer from Current' },
            ],
          },
          ...journals,
        ];
      }

      if (targetStatus === 'restructured' && (loan.status === 'overdue' || loan.status === 'active')) {
        const sourceCode = loan.status === 'overdue' ? '11420' : '11410';
        const product = state.loanProducts.find((p) => p.id === loan.productId) ?? state.loanProducts[0]!;
        const newTerm = extendedTermMonths ?? Math.min(24, loan.termMonths + 6);
        const preview = computeLoanPreview({
          principalMinor: loan.outstandingPrincipalMinor,
          product,
          termMonths: newTerm,
          frequency: loan.frequency,
          startDateIso: today,
        });
        updatedLoan = {
          ...updatedLoan,
          termMonths: newTerm,
          daysPastDue: 0,
          accruedPenaltyMinor: 0,
          schedule: preview.schedule,
          maturityDate: preview.schedule[preview.schedule.length - 1]?.dueDate,
        };
        const journalId = `jv-${journals.length + 10}`;
        const voucherNo = nextVoucherNo(journals);
        journals = [
          {
            id: journalId,
            voucherNo,
            date: today,
            description: `Restructure loan ${loan.loanNo} — extended to ${newTerm} months`,
            module: 'lending',
            referenceNo: loan.loanNo,
            status: 'posted',
            createdBy: actor.name,
            lines: [
              { accountCode: '11430', debitMinor: loan.outstandingPrincipalMinor, creditMinor: 0, memo: 'Reclassify to Restructured' },
              { accountCode: sourceCode, debitMinor: 0, creditMinor: loan.outstandingPrincipalMinor, memo: 'Transfer to Restructured' },
            ],
          },
          ...journals,
        ];
      }

      if (targetStatus === 'written_off' && loan.outstandingPrincipalMinor > 0) {
        const sourceCode =
          loan.status === 'overdue' ? '11420' : loan.status === 'restructured' ? '11430' : '11410';
        const writeOffAmt = loan.outstandingPrincipalMinor;
        updatedLoan = {
          ...updatedLoan,
          outstandingPrincipalMinor: 0,
          accruedInterestMinor: 0,
          accruedPenaltyMinor: 0,
        };
        const journalId = `jv-${journals.length + 10}`;
        const voucherNo = nextVoucherNo(journals);
        journals = [
          {
            id: journalId,
            voucherNo,
            date: today,
            description: `Illustrative write-off of ${loan.loanNo} charged to APLL`,
            module: 'lending',
            referenceNo: loan.loanNo,
            status: 'posted',
            createdBy: actor.name,
            lines: [
              { accountCode: '11490', debitMinor: writeOffAmt, creditMinor: 0, memo: 'Charge-off against APLL' },
              { accountCode: sourceCode, debitMinor: 0, creditMinor: writeOffAmt, memo: `Write-off principal ${loan.loanNo}` },
            ],
          },
          ...journals,
        ];
      }

      if (targetStatus === 'cancelled' || targetStatus === 'rejected') {
        updatedLoan = { ...updatedLoan, outstandingPrincipalMinor: 0 };
      }

      if (targetStatus === 'closed') {
        updatedLoan = { ...updatedLoan, outstandingPrincipalMinor: 0, accruedInterestMinor: 0, accruedPenaltyMinor: 0 };
      }

      return {
        ...state,
        loans: state.loans.map((l) => (l.id === loanId ? updatedLoan : l)),
        members,
        shareCapitalTxs,
        journals,
        auditLogs: appendAudit(state, {
          module: 'Lending',
          action: `Loan Status → ${targetStatus.replace('_', ' ').toUpperCase()}`,
          referenceNo: loan.loanNo,
          summary: `${loan.loanNo} (${member?.fullName ?? ''}) transitioned from ${loan.status} to ${targetStatus}. ${note}`,
          beforeSnapshot: { status: loan.status, outstandingPrincipal: formatPhp(loan.outstandingPrincipalMinor) },
          afterSnapshot: { status: targetStatus, outstandingPrincipal: formatPhp(updatedLoan.outstandingPrincipalMinor) },
        }),
      };
    }

    case 'COLLECT_PAYMENT': {
      const p = action.payload;
      if (state.processedSubmissionKeys.includes(p.submissionKey)) return state;
      const loan = state.loans.find((l) => l.id === p.loanId);
      const member = state.members.find((m) => m.id === p.memberId);
      if (!loan || !member || p.paymentMinor <= 0) return state;

      const allocation = computePaymentAllocation({
        paymentMinor: p.paymentMinor,
        accruedPenaltyMinor: loan.accruedPenaltyMinor,
        accruedInterestMinor: loan.accruedInterestMinor,
        outstandingPrincipalMinor: loan.outstandingPrincipalMinor,
      });

      const appliedTotal =
        allocation.penaltyPaidMinor + allocation.interestPaidMinor + allocation.principalPaidMinor;
      if (appliedTotal <= 0) return state;

      const actor = currentActor(state);
      const today = state.settings.reportingDate;
      const receiptSeq = 860 + state.payments.length;
      const receiptNo = `OR-2026-0${receiptSeq}`;
      const journalId = `jv-${state.journals.length + 10}`;
      const voucherNo = nextVoucherNo(state.journals);

      const cashCode = p.method === 'bank_transfer' || p.method === 'payroll_deduction' ? '11130' : '11110';
      const loanAssetCode =
        loan.status === 'overdue' ? '11420' : loan.status === 'restructured' ? '11430' : '11410';

      const lines: JournalLine[] = [
        { accountCode: cashCode, debitMinor: appliedTotal, creditMinor: 0, memo: `Collection ${receiptNo} (${p.method})` },
      ];
      if (allocation.principalPaidMinor > 0) {
        lines.push({
          accountCode: loanAssetCode,
          debitMinor: 0,
          creditMinor: allocation.principalPaidMinor,
          memo: `Principal repayment ${loan.loanNo}`,
        });
      }
      if (allocation.interestPaidMinor > 0) {
        lines.push({
          accountCode: '40110',
          debitMinor: 0,
          creditMinor: allocation.interestPaidMinor,
          memo: `Interest income ${loan.loanNo}`,
        });
      }
      if (allocation.penaltyPaidMinor > 0) {
        lines.push({
          accountCode: '40130',
          debitMinor: 0,
          creditMinor: allocation.penaltyPaidMinor,
          memo: `Penalty surcharge ${loan.loanNo}`,
        });
      }

      const jv: JournalEntry = {
        id: journalId,
        voucherNo,
        date: today,
        description: `Loan repayment collection ${receiptNo} — ${member.fullName} (${loan.loanNo})`,
        module: 'collections',
        referenceNo: receiptNo,
        status: 'posted',
        createdBy: actor.name,
        lines,
      };

      const newPrincipal = Math.max(0, loan.outstandingPrincipalMinor - allocation.principalPaidMinor);
      const newInterest = Math.max(0, loan.accruedInterestMinor - allocation.interestPaidMinor);
      const newPenalty = Math.max(0, loan.accruedPenaltyMinor - allocation.penaltyPaidMinor);
      const isSettled = newPrincipal === 0 && newInterest === 0 && newPenalty === 0;

      // Mark next unpaid installment as paid/partial
      let remainingApplied = appliedTotal;
      const updatedSchedule = loan.schedule.map((inst) => {
        if (inst.status === 'paid' || remainingApplied <= 0) return inst;
        const due = inst.totalDueMinor - inst.paidMinor;
        const appliedHere = Math.min(due, remainingApplied);
        remainingApplied -= appliedHere;
        const nextPaid = inst.paidMinor + appliedHere;
        return {
          ...inst,
          paidMinor: nextPaid,
          status: nextPaid >= inst.totalDueMinor ? ('paid' as const) : ('partial' as const),
        };
      });

      const receipt: PaymentReceipt = {
        id: `pmt-${receiptSeq}`,
        receiptNo,
        date: today,
        memberId: member.id,
        loanId: loan.id,
        totalPaidMinor: appliedTotal,
        penaltyPaidMinor: allocation.penaltyPaidMinor,
        interestPaidMinor: allocation.interestPaidMinor,
        principalPaidMinor: allocation.principalPaidMinor,
        method: p.method,
        referenceNote: p.referenceNote || 'Counter collection',
        collectedBy: actor.name,
        journalId,
      };

      const nextStatus: LoanStatus = isSettled ? 'settled' : loan.status;
      const updatedLoan: LoanAccount = {
        ...loan,
        outstandingPrincipalMinor: newPrincipal,
        accruedInterestMinor: newInterest,
        accruedPenaltyMinor: newPenalty,
        daysPastDue: isSettled ? 0 : loan.daysPastDue,
        status: nextStatus,
        schedule: updatedSchedule,
        history: [
          ...loan.history,
          {
            date: today,
            status: nextStatus,
            actor: actor.name,
            note: `Posted payment ${receiptNo} (${formatPhp(appliedTotal)}).`,
          },
        ],
      };

      return {
        ...state,
        loans: state.loans.map((l) => (l.id === loan.id ? updatedLoan : l)),
        payments: [receipt, ...state.payments],
        journals: [jv, ...state.journals],
        processedSubmissionKeys: [...state.processedSubmissionKeys, p.submissionKey],
        auditLogs: appendAudit(state, {
          module: 'Collections',
          action: 'Payment Collected & Receipt Issued',
          referenceNo: receiptNo,
          summary: `Collected ${formatPhp(appliedTotal)} from ${member.fullName} for ${loan.loanNo} (JV ${voucherNo}).`,
          beforeSnapshot: { outstandingPrincipal: formatPhp(loan.outstandingPrincipalMinor) },
          afterSnapshot: {
            outstandingPrincipal: formatPhp(newPrincipal),
            receiptNo,
            voucherNo,
          },
        }),
      };
    }

    case 'POST_JOURNAL': {
      const p = action.payload;
      if (state.processedSubmissionKeys.includes(p.submissionKey)) return state;
      const totalDebit = p.lines.reduce((s, l) => s + l.debitMinor, 0);
      const totalCredit = p.lines.reduce((s, l) => s + l.creditMinor, 0);
      if (totalDebit <= 0 || totalDebit !== totalCredit) return state;

      const actor = currentActor(state);
      const journalId = `jv-${state.journals.length + 10}`;
      const voucherNo = nextVoucherNo(state.journals);

      const jv: JournalEntry = {
        id: journalId,
        voucherNo,
        date: p.date,
        description: p.description,
        module: 'accounting',
        referenceNo: p.referenceNo || voucherNo,
        status: 'posted',
        createdBy: actor.name,
        lines: p.lines,
      };

      return {
        ...state,
        journals: [jv, ...state.journals],
        processedSubmissionKeys: [...state.processedSubmissionKeys, p.submissionKey],
        auditLogs: appendAudit(state, {
          module: 'Accounting',
          action: 'Manual Journal Entry Posted',
          referenceNo: voucherNo,
          summary: `${p.description} — Balanced ${formatPhp(totalDebit)} (${p.lines.length} lines).`,
          afterSnapshot: { voucherNo, debits: formatPhp(totalDebit), credits: formatPhp(totalCredit) },
        }),
      };
    }

    case 'REVERSE_JOURNAL': {
      const { journalId, reason } = action.payload;
      const original = state.journals.find((j) => j.id === journalId);
      if (!original || original.status === 'reversed') return state;

      const actor = currentActor(state);
      const today = state.settings.reportingDate;
      const reversalId = `jv-rev-${state.journals.length + 10}`;
      const reversalVoucher = nextVoucherNo(state.journals);

      const reversal: JournalEntry = {
        id: reversalId,
        voucherNo: reversalVoucher,
        date: today,
        description: `REVERSAL of ${original.voucherNo}: ${reason || original.description}`,
        module: 'accounting',
        referenceNo: `REV-${original.voucherNo}`,
        status: 'posted',
        createdBy: actor.name,
        reversesJournalId: original.id,
        lines: original.lines.map((l) => ({
          accountCode: l.accountCode,
          debitMinor: l.creditMinor,
          creditMinor: l.debitMinor,
          memo: `Reversal of ${original.voucherNo}`,
        })),
      };

      const totalAmt = original.lines.reduce((s, l) => s + l.debitMinor, 0);

      return {
        ...state,
        journals: [
          reversal,
          ...state.journals.map((j) =>
            j.id === original.id ? { ...j, status: 'reversed' as const, reversedByJournalId: reversalId } : j,
          ),
        ],
        auditLogs: appendAudit(state, {
          module: 'Accounting',
          action: 'Journal Entry Reversed',
          referenceNo: reversalVoucher,
          summary: `Reversed ${original.voucherNo} via ${reversalVoucher} (${formatPhp(totalAmt)}). Reason: ${reason}`,
          beforeSnapshot: { originalVoucher: original.voucherNo, status: 'posted' },
          afterSnapshot: { originalStatus: 'reversed', reversalVoucher },
        }),
      };
    }

    case 'TOGGLE_BANK_RECON_ITEM': {
      const item = state.bankReconItems.find((b) => b.id === action.payload.itemId);
      if (!item) return state;
      const nextCleared = !item.cleared;
      return {
        ...state,
        bankReconItems: state.bankReconItems.map((b) =>
          b.id === item.id ? { ...b, cleared: nextCleared } : b,
        ),
        auditLogs: appendAudit(state, {
          module: 'Treasury',
          action: nextCleared ? 'Bank Recon Item Cleared' : 'Bank Recon Item Reopened',
          referenceNo: item.referenceNo,
          summary: `${item.description} (${formatPhp(item.amountMinor)}) marked ${nextCleared ? 'cleared' : 'outstanding'}.`,
        }),
      };
    }

    case 'UPDATE_LOAN_PRODUCT': {
      const updated = action.payload;
      const existing = state.loanProducts.find((p) => p.id === updated.id);
      return {
        ...state,
        loanProducts: state.loanProducts.map((p) => (p.id === updated.id ? updated : p)),
        auditLogs: appendAudit(state, {
          module: 'Administration',
          action: 'Lending Policy Updated',
          referenceNo: updated.code,
          summary: `Updated ${updated.name}: interest ${updated.annualInterestRatePct}% p.a., service fee ${updated.serviceFeePct}%, DTI cap ${updated.maxDebtToIncomePct}%.`,
          beforeSnapshot: existing
            ? {
                rate: `${existing.annualInterestRatePct}%`,
                serviceFee: `${existing.serviceFeePct}%`,
                maxDti: `${existing.maxDebtToIncomePct}%`,
              }
            : undefined,
          afterSnapshot: {
            rate: `${updated.annualInterestRatePct}%`,
            serviceFee: `${updated.serviceFeePct}%`,
            maxDti: `${updated.maxDebtToIncomePct}%`,
          },
        }),
      };
    }

    default:
      return state;
  }
}

interface CoopContextValue {
  state: CoopState;
  derived: DerivedFinancials;
  dispatch: React.Dispatch<CoopAction>;
}

const CoopContext = createContext<CoopContextValue | null>(null);

export function CoopProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(coopReducer, undefined, createInitialCoopState);
  const derived = useMemo(() => computeDerivedFinancials(state), [state]);

  const value = useMemo(() => ({ state, derived, dispatch }), [state, derived]);
  return <CoopContext.Provider value={value}>{children}</CoopContext.Provider>;
}

export function useCoop(): CoopContextValue {
  const ctx = useContext(CoopContext);
  if (!ctx) throw new Error('useCoop must be used within CoopProvider');
  return ctx;
}

import { describe, expect, it } from 'vitest';
import { computeDerivedFinancials } from '../../src/domain/ledgerEngine';
import { computePaymentAllocation } from '../../src/domain/money';
import { createInitialCoopState } from '../../src/domain/seedData';
import { coopReducer } from '../../src/state/coopStore';

describe('Cooperative Financial Ledger & Accounting Integrity', () => {
  it('reconciles initial seed data to exact zero centavo Trial Balance and Balance Sheet variance', () => {
    const state = createInitialCoopState();
    const derived = computeDerivedFinancials(state);

    expect(derived.trialBalance.isBalanced).toBe(true);
    expect(derived.trialBalance.varianceMinor).toBe(0);
    expect(derived.balanceSheetDifferenceMinor).toBe(0);
    expect(derived.totalAssetsMinor).toBe(derived.totalLiabilitiesMinor + derived.totalEquityMinor);

    // Exact subledger-to-GL parity
    const memberPaidUpSum = state.members.reduce((s, m) => s + m.paidUpShareCapitalMinor, 0);
    const memberSavingsSum = state.members.reduce((s, m) => s + m.savingsBalanceMinor, 0);
    const memberTdSum = state.members.reduce((s, m) => s + m.timeDepositBalanceMinor, 0);
    const openLoansSum = state.loans
      .filter((l) => ['active', 'overdue', 'restructured'].includes(l.status))
      .reduce((s, l) => s + l.outstandingPrincipalMinor, 0);

    expect(derived.paidUpShareCapitalMinor).toBe(memberPaidUpSum);
    expect(derived.accountMap['21110']?.netBalanceMinor).toBe(memberSavingsSum);
    expect(derived.accountMap['21120']?.netBalanceMinor).toBe(memberTdSum);
    expect(derived.grossLoansReceivableMinor).toBe(openLoansSum);
  });

  it('allocates repayments strictly in Penalty -> Interest -> Principal order', () => {
    const alloc = computePaymentAllocation({
      paymentMinor: 5_000_00,
      accruedPenaltyMinor: 1_120_00,
      accruedInterestMinor: 1_840_00,
      outstandingPrincipalMinor: 40_000_00,
    });
    expect(alloc.penaltyPaidMinor).toBe(1_120_00);
    expect(alloc.interestPaidMinor).toBe(1_840_00);
    expect(alloc.principalPaidMinor).toBe(2_040_00);
    expect(alloc.excessMinor).toBe(0);
    expect(alloc.remainingTotalMinor).toBe(37_960_00);
  });

  it('preserves accounting parity and prevents duplicate submissions across member registration, disbursement, collection, and reversal', () => {
    let state = createInitialCoopState();
    const initialMemberCount = state.members.length;

    // 1. Register member + verify duplicate submission key is ignored
    const regAction = {
      type: 'REGISTER_MEMBER' as const,
      payload: {
        submissionKey: 'unique-reg-01',
        firstName: 'Clarita',
        lastName: 'Pangilinan',
        birthDate: '1990-05-14',
        civilStatus: 'Married' as const,
        tin: '401-223-990-000',
        mobile: '+63 917 998 1122',
        email: 'clarita@example.ph',
        address: 'Brgy. Poblacion Norte, San Isidro, Cebu',
        occupation: 'Retail Merchant',
        employerOrBusiness: 'Pangilinan Mart',
        monthlyIncomeMinor: 45_000_00,
        monthlyExpensesMinor: 20_000_00,
        membershipType: 'regular' as const,
        beneficiaryName: 'Mario Pangilinan',
        beneficiaryRelation: 'Spouse',
        pmesCompleted: true,
        documentsProvided: ['PhilSys ID', 'Barangay Clearance'],
        subscribedShareCapitalMinor: 20_000_00,
        initialPaidUpMinor: 5_000_00,
        initialSavingsMinor: 1_000_00,
        membershipFeeMinor: 500_00,
      },
    };
    state = coopReducer(state, regAction);
    state = coopReducer(state, regAction); // Duplicate replay must not double-post
    expect(state.members.length).toBe(initialMemberCount + 1);

    // 2. Disburse an approved loan (ln-09)
    state = coopReducer(state, {
      type: 'TRANSITION_LOAN',
      payload: { loanId: 'ln-09', targetStatus: 'active', note: 'Test release' },
    });

    // 3. Collect payment with duplicate replay guard
    const pmtAction = {
      type: 'COLLECT_PAYMENT' as const,
      payload: {
        submissionKey: 'unique-pmt-01',
        memberId: 'mem-03',
        loanId: 'ln-03',
        paymentMinor: 12_000_00,
        method: 'cash' as const,
        referenceNote: 'Counter test',
      },
    };
    const countBeforePmt = state.payments.length;
    state = coopReducer(state, pmtAction);
    state = coopReducer(state, pmtAction);
    expect(state.payments.length).toBe(countBeforePmt + 1);

    // 4. Reject unbalanced journal entry
    const journalCountBefore = state.journals.length;
    state = coopReducer(state, {
      type: 'POST_JOURNAL',
      payload: {
        submissionKey: 'bad-jv-01',
        date: '2026-12-22',
        description: 'Unbalanced entry must not post',
        referenceNo: 'BAD-1',
        lines: [
          { accountCode: '50220', debitMinor: 1_000_00, creditMinor: 0 },
          { accountCode: '11110', debitMinor: 0, creditMinor: 500_00 },
        ],
      },
    });
    expect(state.journals.length).toBe(journalCountBefore);

    // 5. Post balanced journal entry and reverse it
    state = coopReducer(state, {
      type: 'POST_JOURNAL',
      payload: {
        submissionKey: 'good-jv-01',
        date: '2026-12-22',
        description: 'Office supplies accrual',
        referenceNo: 'SUP-01',
        lines: [
          { accountCode: '50220', debitMinor: 3_500_00, creditMinor: 0 },
          { accountCode: '21310', debitMinor: 0, creditMinor: 3_500_00 },
        ],
      },
    });
    expect(state.journals.length).toBe(journalCountBefore + 1);
    const postedId = state.journals[0]!.id;
    state = coopReducer(state, {
      type: 'REVERSE_JOURNAL',
      payload: { journalId: postedId, reason: 'Test reversal symmetry' },
    });
    expect(state.journals.length).toBe(journalCountBefore + 2);

    // Final invariant verification after all mutations
    const derived = computeDerivedFinancials(state);
    expect(derived.trialBalance.isBalanced).toBe(true);
    expect(derived.trialBalance.varianceMinor).toBe(0);
    expect(derived.balanceSheetDifferenceMinor).toBe(0);
  });
});

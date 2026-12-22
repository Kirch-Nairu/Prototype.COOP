import type { LoanInstallment, LoanProduct, RepaymentFrequency } from './types';

/**
 * Format integer minor units (centavos) into Philippine Peso currency string.
 * Example: 125050 -> "₱1,250.50"
 */
export function formatPhp(minorUnits: number, options?: { compact?: boolean; signed?: boolean }): string {
  const value = minorUnits / 100;
  const sign = options?.signed && minorUnits > 0 ? '+' : '';
  if (options?.compact && Math.abs(value) >= 1_000_000) {
    return `${sign}₱${(value / 1_000_000).toFixed(2)}M`;
  }
  const formatted = new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${minorUnits < 0 ? '-' : sign}₱${formatted}`;
}

export function parsePhpInputToMinor(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function addMonthsIso(startIso: string, monthsToAdd: number): string {
  const [y, m, d] = startIso.split('-').map(Number);
  const date = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 + monthsToAdd, d ?? 1));
  return date.toISOString().slice(0, 10);
}

export function addDaysIso(startIso: string, daysToAdd: number): string {
  const [y, m, d] = startIso.split('-').map(Number);
  const date = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + daysToAdd));
  return date.toISOString().slice(0, 10);
}

export interface LoanComputationPreview {
  serviceFeeMinor: number;
  shareRetentionMinor: number;
  insuranceFeeMinor: number;
  totalDeductionsMinor: number;
  netProceedsMinor: number;
  installmentCount: number;
  periodicInstallmentMinor: number;
  monthlyEquivalentDebtServiceMinor: number;
  totalInterestMinor: number;
  totalRepayableMinor: number;
  schedule: LoanInstallment[];
}

/**
 * Computes diminishing-balance cooperative loan deductions and amortization schedule in exact centavos.
 */
export function computeLoanPreview(params: {
  principalMinor: number;
  product: LoanProduct;
  termMonths: number;
  frequency: RepaymentFrequency;
  startDateIso: string;
}): LoanComputationPreview {
  const { principalMinor, product, termMonths, frequency, startDateIso } = params;
  const serviceFeeMinor = Math.round((principalMinor * product.serviceFeePct) / 100);
  const shareRetentionMinor = Math.round((principalMinor * product.shareRetentionPct) / 100);
  const insuranceFeeMinor = Math.round((principalMinor * product.insuranceFeePct) / 100);
  const totalDeductionsMinor = serviceFeeMinor + shareRetentionMinor + insuranceFeeMinor;
  const netProceedsMinor = Math.max(0, principalMinor - totalDeductionsMinor);

  const periodsPerYear = frequency === 'semi_monthly' ? 24 : 12;
  const installmentCount = Math.max(1, frequency === 'semi_monthly' ? termMonths * 2 : termMonths);
  const periodicRate = product.annualInterestRatePct / 100 / periodsPerYear;

  let periodicInstallmentMinor: number;
  if (periodicRate === 0) {
    periodicInstallmentMinor = Math.round(principalMinor / installmentCount);
  } else {
    const factor = Math.pow(1 + periodicRate, installmentCount);
    periodicInstallmentMinor = Math.round((principalMinor * (periodicRate * factor)) / (factor - 1));
  }

  const schedule: LoanInstallment[] = [];
  let remaining = principalMinor;
  let totalInterestMinor = 0;

  for (let i = 1; i <= installmentCount; i += 1) {
    const interestDueMinor = Math.round(remaining * periodicRate);
    let principalDueMinor =
      i === installmentCount ? remaining : Math.min(remaining, Math.max(0, periodicInstallmentMinor - interestDueMinor));
    if (principalDueMinor > remaining) principalDueMinor = remaining;
    const totalDueMinor = principalDueMinor + interestDueMinor;
    remaining -= principalDueMinor;
    totalInterestMinor += interestDueMinor;

    const dueDate =
      frequency === 'semi_monthly' ? addDaysIso(startDateIso, i * 15) : addMonthsIso(startDateIso, i);

    schedule.push({
      installmentNo: i,
      dueDate,
      principalDueMinor,
      interestDueMinor,
      totalDueMinor,
      paidMinor: 0,
      status: 'upcoming',
    });
  }

  const monthlyEquivalentDebtServiceMinor =
    frequency === 'semi_monthly' ? periodicInstallmentMinor * 2 : periodicInstallmentMinor;

  return {
    serviceFeeMinor,
    shareRetentionMinor,
    insuranceFeeMinor,
    totalDeductionsMinor,
    netProceedsMinor,
    installmentCount,
    periodicInstallmentMinor,
    monthlyEquivalentDebtServiceMinor,
    totalInterestMinor,
    totalRepayableMinor: principalMinor + totalInterestMinor,
    schedule,
  };
}

/**
 * Payment waterfall per standard Philippine cooperative credit policy:
 * 1. Penalties & Surcharges
 * 2. Accrued Interest
 * 3. Principal Balance
 */
export function computePaymentAllocation(params: {
  paymentMinor: number;
  accruedPenaltyMinor: number;
  accruedInterestMinor: number;
  outstandingPrincipalMinor: number;
}): {
  penaltyPaidMinor: number;
  interestPaidMinor: number;
  principalPaidMinor: number;
  excessMinor: number;
  remainingTotalMinor: number;
} {
  let pool = Math.max(0, Math.round(params.paymentMinor));
  const penaltyPaidMinor = Math.min(pool, Math.max(0, params.accruedPenaltyMinor));
  pool -= penaltyPaidMinor;
  const interestPaidMinor = Math.min(pool, Math.max(0, params.accruedInterestMinor));
  pool -= interestPaidMinor;
  const principalPaidMinor = Math.min(pool, Math.max(0, params.outstandingPrincipalMinor));
  pool -= principalPaidMinor;

  const remainingTotalMinor =
    Math.max(0, params.accruedPenaltyMinor - penaltyPaidMinor) +
    Math.max(0, params.accruedInterestMinor - interestPaidMinor) +
    Math.max(0, params.outstandingPrincipalMinor - principalPaidMinor);

  return {
    penaltyPaidMinor,
    interestPaidMinor,
    principalPaidMinor,
    excessMinor: pool,
    remainingTotalMinor,
  };
}

export function computeCapacityToPay(params: {
  monthlyIncomeMinor: number;
  monthlyExpensesMinor: number;
  existingMonthlyLoanServiceMinor: number;
  proposedMonthlyLoanServiceMinor: number;
}): {
  netDisposableIncomeMinor: number;
  projectedDebtToIncomePct: number;
  netSurplusAfterLoanMinor: number;
} {
  const netDisposableIncomeMinor = Math.max(0, params.monthlyIncomeMinor - params.monthlyExpensesMinor);
  const totalMonthlyDebt = params.existingMonthlyLoanServiceMinor + params.proposedMonthlyLoanServiceMinor;
  const projectedDebtToIncomePct =
    params.monthlyIncomeMinor > 0 ? (totalMonthlyDebt / params.monthlyIncomeMinor) * 100 : 100;
  const netSurplusAfterLoanMinor = netDisposableIncomeMinor - totalMonthlyDebt;
  return {
    netDisposableIncomeMinor,
    projectedDebtToIncomePct,
    netSurplusAfterLoanMinor,
  };
}

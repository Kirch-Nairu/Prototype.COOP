import type { AccountCategory, ChartAccount, CoopState, JournalEntry } from './types';

export interface AccountBalanceRow {
  account: ChartAccount;
  debitTurnoverMinor: number;
  creditTurnoverMinor: number;
  endingDebitMinor: number;
  endingCreditMinor: number;
  netBalanceMinor: number; // Positive in the account's normal direction
}

export interface TrialBalanceSummary {
  rows: AccountBalanceRow[];
  totalDebitMinor: number;
  totalCreditMinor: number;
  varianceMinor: number;
  isBalanced: boolean;
}

export interface GeneralLedgerRow {
  journalId: string;
  voucherNo: string;
  date: string;
  description: string;
  referenceNo: string;
  debitMinor: number;
  creditMinor: number;
  runningBalanceMinor: number;
  status: JournalEntry['status'];
}

export interface AgingBucket {
  key: string;
  label: string;
  apllRatePct: number;
  loanCount: number;
  principalMinor: number;
  requiredProvisionMinor: number;
  portfolioSharePct: number;
}

export interface PesosDimension {
  code: 'P' | 'E' | 'S1' | 'O' | 'S2';
  letter: string;
  title: string;
  score: number;
  maxScore: number;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  benchmark: string;
  status: 'completed' | 'pending' | 'overdue';
}

export interface DerivedFinancials {
  trialBalance: TrialBalanceSummary;
  accountMap: Record<string, AccountBalanceRow>;
  // Statement of Financial Condition
  totalCashMinor: number;
  cashOnHandMinor: number;
  pettyCashMinor: number;
  cashInBankMinor: number;
  grossLoansReceivableMinor: number;
  allowanceProbableLossesMinor: number;
  netLoansReceivableMinor: number;
  propertyEquipmentMinor: number;
  totalAssetsMinor: number;
  totalDepositsMinor: number;
  otherLiabilitiesMinor: number;
  totalLiabilitiesMinor: number;
  paidUpShareCapitalMinor: number;
  statutoryFundsMinor: number;
  priorUndividedSurplusMinor: number;
  currentNetSurplusMinor: number;
  totalEquityMinor: number;
  balanceSheetDifferenceMinor: number;
  // Statement of Operations
  totalRevenueMinor: number;
  totalExpenseMinor: number;
  statutoryAllocations: {
    reserveFundMinor: number;
    cetfMinor: number;
    cdfMinor: number;
    optionalFundMinor: number;
    interestAndPatronageMinor: number;
  };
  // Portfolio & PAR Analytics
  activeAndPastDueLoanCount: number;
  overdueLoanCount: number;
  pendingApprovalCount: number;
  approvedAwaitingReleaseCount: number;
  par1Minor: number;
  par30Minor: number;
  par90Minor: number;
  par1Pct: number;
  par30Pct: number;
  par90Pct: number;
  agingBuckets: AgingBucket[];
  totalRequiredApllMinor: number;
  apllCoverageRatioPct: number;
  // Enhanced PESOS Illustrative Scorecard
  pesosDimensions: PesosDimension[];
  pesosTotalScore: number;
  pesosRatingLabel: string;
  // Monthly trend series for chart
  monthlyCollectionsVsDisbursements: Array<{
    month: string;
    collectionsMinor: number;
    disbursementsMinor: number;
  }>;
}

export function computeTrialBalance(state: CoopState): TrialBalanceSummary {
  const debitSums: Record<string, number> = {};
  const creditSums: Record<string, number> = {};

  for (const jv of state.journals) {
    for (const line of jv.lines) {
      debitSums[line.accountCode] = (debitSums[line.accountCode] ?? 0) + line.debitMinor;
      creditSums[line.accountCode] = (creditSums[line.accountCode] ?? 0) + line.creditMinor;
    }
  }

  const rows: AccountBalanceRow[] = state.chartOfAccounts.map((account) => {
    const d = debitSums[account.code] ?? 0;
    const c = creditSums[account.code] ?? 0;
    const diff = d - c;
    const endingDebitMinor = diff > 0 ? diff : 0;
    const endingCreditMinor = diff < 0 ? Math.abs(diff) : 0;
    const netBalanceMinor = account.normalBalance === 'debit' ? d - c : c - d;
    return {
      account,
      debitTurnoverMinor: d,
      creditTurnoverMinor: c,
      endingDebitMinor,
      endingCreditMinor,
      netBalanceMinor,
    };
  });

  const totalDebitMinor = rows.reduce((sum, r) => sum + r.endingDebitMinor, 0);
  const totalCreditMinor = rows.reduce((sum, r) => sum + r.endingCreditMinor, 0);
  const varianceMinor = totalDebitMinor - totalCreditMinor;

  return {
    rows,
    totalDebitMinor,
    totalCreditMinor,
    varianceMinor,
    isBalanced: varianceMinor === 0,
  };
}

export function getAccountLedgerEntries(state: CoopState, accountCode: string): GeneralLedgerRow[] {
  const account = state.chartOfAccounts.find((a) => a.code === accountCode);
  const normal = account?.normalBalance ?? 'debit';
  const sorted = [...state.journals].sort((a, b) => a.date.localeCompare(b.date) || a.voucherNo.localeCompare(b.voucherNo));
  let running = 0;
  const result: GeneralLedgerRow[] = [];

  for (const jv of sorted) {
    for (const line of jv.lines) {
      if (line.accountCode !== accountCode) continue;
      running += normal === 'debit' ? line.debitMinor - line.creditMinor : line.creditMinor - line.debitMinor;
      result.push({
        journalId: jv.id,
        voucherNo: jv.voucherNo,
        date: jv.date,
        description: line.memo ? `${jv.description} — ${line.memo}` : jv.description,
        referenceNo: jv.referenceNo,
        debitMinor: line.debitMinor,
        creditMinor: line.creditMinor,
        runningBalanceMinor: running,
        status: jv.status,
      });
    }
  }
  return result;
}

export function sumCategory(rows: AccountBalanceRow[], category: AccountCategory): number {
  return rows
    .filter((r) => r.account.category === category)
    .reduce((sum, r) => sum + (r.account.isContra ? -r.netBalanceMinor : r.netBalanceMinor), 0);
}

export function computeDerivedFinancials(state: CoopState): DerivedFinancials {
  const trialBalance = computeTrialBalance(state);
  const accountMap: Record<string, AccountBalanceRow> = {};
  for (const row of trialBalance.rows) {
    accountMap[row.account.code] = row;
  }

  const bal = (code: string) => accountMap[code]?.netBalanceMinor ?? 0;

  const cashOnHandMinor = bal('11110');
  const pettyCashMinor = bal('11120');
  const cashInBankMinor = bal('11130');
  const totalCashMinor = cashOnHandMinor + pettyCashMinor + cashInBankMinor;

  const grossLoansReceivableMinor = bal('11410') + bal('11420') + bal('11430');
  const allowanceProbableLossesMinor = bal('11490');
  const netLoansReceivableMinor = grossLoansReceivableMinor - allowanceProbableLossesMinor;
  const propertyEquipmentMinor = bal('12110');
  const totalAssetsMinor = totalCashMinor + netLoansReceivableMinor + propertyEquipmentMinor;

  const totalDepositsMinor = bal('21110') + bal('21120');
  const otherLiabilitiesMinor = bal('21310') + bal('21410');
  const totalLiabilitiesMinor = totalDepositsMinor + otherLiabilitiesMinor;

  const totalRevenueMinor = sumCategory(trialBalance.rows, 'revenue');
  const totalExpenseMinor = sumCategory(trialBalance.rows, 'expense');
  const currentNetSurplusMinor = totalRevenueMinor - totalExpenseMinor;

  const paidUpShareCapitalMinor = bal('30110');
  const statutoryFundsMinor = bal('30210') + bal('30220') + bal('30230') + bal('30240');
  const priorUndividedSurplusMinor = bal('30310');
  const totalEquityMinor =
    paidUpShareCapitalMinor + statutoryFundsMinor + priorUndividedSurplusMinor + currentNetSurplusMinor;

  const balanceSheetDifferenceMinor = totalAssetsMinor - (totalLiabilitiesMinor + totalEquityMinor);

  // RA 9520 Statutory Funds Allocation of Current Net Surplus
  const allocatableSurplus = Math.max(0, currentNetSurplusMinor);
  const reserveFundMinor = Math.round((allocatableSurplus * state.settings.statutoryReservePct) / 100);
  const cetfMinor = Math.round((allocatableSurplus * state.settings.statutoryCetfPct) / 100);
  const cdfMinor = Math.round((allocatableSurplus * state.settings.statutoryCdfPct) / 100);
  const optionalFundMinor = Math.round((allocatableSurplus * state.settings.statutoryOptionalPct) / 100);
  const interestAndPatronageMinor = Math.max(
    0,
    allocatableSurplus - (reserveFundMinor + cetfMinor + cdfMinor + optionalFundMinor),
  );

  // Portfolio Aging & PAR
  const openLoans = state.loans.filter(
    (l) => l.status === 'active' || l.status === 'overdue' || l.status === 'restructured',
  );
  const totalOpenPrincipal = openLoans.reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);

  const bucketDefs = [
    { key: 'current', label: 'Current (0 DPD)', min: 0, max: 0, apllRatePct: 0 },
    { key: '1_30', label: '1 – 30 Days Past Due', min: 1, max: 30, apllRatePct: 5 },
    { key: '31_60', label: '31 – 60 Days Past Due', min: 31, max: 60, apllRatePct: 25 },
    { key: '61_90', label: '61 – 90 Days Past Due', min: 61, max: 90, apllRatePct: 50 },
    { key: '91_180', label: '91 – 180 Days Past Due', min: 91, max: 180, apllRatePct: 75 },
    { key: 'over_180', label: 'Over 180 Days Past Due', min: 181, max: Number.POSITIVE_INFINITY, apllRatePct: 100 },
  ];

  const agingBuckets: AgingBucket[] = bucketDefs.map((def) => {
    const matched = openLoans.filter((l) => l.daysPastDue >= def.min && l.daysPastDue <= def.max);
    const principalMinor = matched.reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);
    const requiredProvisionMinor = Math.round((principalMinor * def.apllRatePct) / 100);
    const portfolioSharePct = totalOpenPrincipal > 0 ? (principalMinor / totalOpenPrincipal) * 100 : 0;
    return {
      key: def.key,
      label: def.label,
      apllRatePct: def.apllRatePct,
      loanCount: matched.length,
      principalMinor,
      requiredProvisionMinor,
      portfolioSharePct,
    };
  });

  const par1Minor = openLoans
    .filter((l) => l.daysPastDue >= 1)
    .reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);
  const par30Minor = openLoans
    .filter((l) => l.daysPastDue > 30)
    .reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);
  const par90Minor = openLoans
    .filter((l) => l.daysPastDue > 90)
    .reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);

  const par1Pct = totalOpenPrincipal > 0 ? (par1Minor / totalOpenPrincipal) * 100 : 0;
  const par30Pct = totalOpenPrincipal > 0 ? (par30Minor / totalOpenPrincipal) * 100 : 0;
  const par90Pct = totalOpenPrincipal > 0 ? (par90Minor / totalOpenPrincipal) * 100 : 0;

  const totalRequiredApllMinor = agingBuckets.reduce((sum, b) => sum + b.requiredProvisionMinor, 0);
  const apllCoverageRatioPct =
    totalRequiredApllMinor > 0 ? (allowanceProbableLossesMinor / totalRequiredApllMinor) * 100 : 100;

  // Enhanced PESOS Illustrative Scorecard (CDA MC 2025-12)
  const opExRatioPct = totalRevenueMinor > 0 ? (totalExpenseMinor / totalRevenueMinor) * 100 : 100;
  const liquidityRatioPct = totalDepositsMinor > 0 ? (totalCashMinor / totalDepositsMinor) * 100 : 100;
  const nonEarningAssetRatioPct = totalAssetsMinor > 0 ? (propertyEquipmentMinor / totalAssetsMinor) * 100 : 0;
  const netSurplusMarginPct = totalRevenueMinor > 0 ? (currentNetSurplusMinor / totalRevenueMinor) * 100 : 0;

  const scoreP = par30Pct <= 5 ? 24 : par30Pct <= 10 ? 19 : par30Pct <= 15 ? 14 : 10;
  const scoreE = opExRatioPct <= 60 ? 18 : opExRatioPct <= 72 ? 15 : 11;
  const scoreS1 = liquidityRatioPct >= 20 && apllCoverageRatioPct >= 100 ? 22 : liquidityRatioPct >= 15 ? 18 : 13;
  const scoreO = netSurplusMarginPct >= 25 ? 17 : netSurplusMarginPct >= 15 ? 14 : 10;
  const scoreS2 = nonEarningAssetRatioPct <= 10 ? 13 : nonEarningAssetRatioPct <= 15 ? 10 : 7;

  const pesosDimensions: PesosDimension[] = [
    {
      code: 'P',
      letter: 'P',
      title: 'Portfolio Quality',
      score: scoreP,
      maxScore: 25,
      primaryMetricLabel: 'PAR > 30 Days',
      primaryMetricValue: `${par30Pct.toFixed(1)}%`,
      benchmark: 'Target ≤ 5.0%',
      status: par30Pct <= 5 ? 'completed' : par30Pct <= 12 ? 'pending' : 'overdue',
    },
    {
      code: 'E',
      letter: 'E',
      title: 'Efficiency',
      score: scoreE,
      maxScore: 20,
      primaryMetricLabel: 'Operating Expense / Revenue',
      primaryMetricValue: `${opExRatioPct.toFixed(1)}%`,
      benchmark: 'Target ≤ 65.0%',
      status: opExRatioPct <= 65 ? 'completed' : opExRatioPct <= 75 ? 'pending' : 'overdue',
    },
    {
      code: 'S1',
      letter: 'S',
      title: 'Stability',
      score: scoreS1,
      maxScore: 25,
      primaryMetricLabel: 'APLL Coverage / Liquidity',
      primaryMetricValue: `${Math.min(999, apllCoverageRatioPct).toFixed(0)}% / ${liquidityRatioPct.toFixed(0)}%`,
      benchmark: 'APLL ≥ 100%, Liq ≥ 15%',
      status: apllCoverageRatioPct >= 100 && liquidityRatioPct >= 15 ? 'completed' : 'pending',
    },
    {
      code: 'O',
      letter: 'O',
      title: 'Operations',
      score: scoreO,
      maxScore: 15,
      primaryMetricLabel: 'Net Surplus Margin',
      primaryMetricValue: `${netSurplusMarginPct.toFixed(1)}%`,
      benchmark: 'Target ≥ 20.0%',
      status: netSurplusMarginPct >= 20 ? 'completed' : 'pending',
    },
    {
      code: 'S2',
      letter: 'S',
      title: 'Structure of Assets',
      score: scoreS2,
      maxScore: 15,
      primaryMetricLabel: 'Non-Earning Assets Ratio',
      primaryMetricValue: `${nonEarningAssetRatioPct.toFixed(1)}%`,
      benchmark: 'Target ≤ 10.0%',
      status: nonEarningAssetRatioPct <= 10 ? 'completed' : 'pending',
    },
  ];

  const pesosTotalScore = pesosDimensions.reduce((sum, d) => sum + d.score, 0);
  const pesosRatingLabel =
    pesosTotalScore >= 90
      ? 'Strong (Illustrative)'
      : pesosTotalScore >= 80
        ? 'Satisfactory (Illustrative)'
        : pesosTotalScore >= 70
          ? 'Fair (Illustrative)'
          : 'Needs Improvement (Illustrative)';

  // Dynamic Dec collections figure reflects any payments posted during the demo session
  const decCollectionsMinor = state.payments.reduce((sum, p) => sum + p.totalPaidMinor, 0) + 142_000_00;
  const decDisbursementsMinor =
    state.loans
      .filter((l) => l.disbursedDate?.startsWith('2026-12'))
      .reduce((sum, l) => sum + l.principalMinor, 0) + 125_000_00;

  const monthlyCollectionsVsDisbursements = [
    { month: 'Jul', collectionsMinor: 168_400_00, disbursementsMinor: 145_000_00 },
    { month: 'Aug', collectionsMinor: 184_200_00, disbursementsMinor: 165_000_00 },
    { month: 'Sep', collectionsMinor: 179_800_00, disbursementsMinor: 250_000_00 },
    { month: 'Oct', collectionsMinor: 196_500_00, disbursementsMinor: 130_000_00 },
    { month: 'Nov', collectionsMinor: 204_100_00, disbursementsMinor: 155_000_00 },
    { month: 'Dec', collectionsMinor: decCollectionsMinor, disbursementsMinor: decDisbursementsMinor },
  ];

  return {
    trialBalance,
    accountMap,
    totalCashMinor,
    cashOnHandMinor,
    pettyCashMinor,
    cashInBankMinor,
    grossLoansReceivableMinor,
    allowanceProbableLossesMinor,
    netLoansReceivableMinor,
    propertyEquipmentMinor,
    totalAssetsMinor,
    totalDepositsMinor,
    otherLiabilitiesMinor,
    totalLiabilitiesMinor,
    paidUpShareCapitalMinor,
    statutoryFundsMinor,
    priorUndividedSurplusMinor,
    currentNetSurplusMinor,
    totalEquityMinor,
    balanceSheetDifferenceMinor,
    totalRevenueMinor,
    totalExpenseMinor,
    statutoryAllocations: {
      reserveFundMinor,
      cetfMinor,
      cdfMinor,
      optionalFundMinor,
      interestAndPatronageMinor,
    },
    activeAndPastDueLoanCount: openLoans.length,
    overdueLoanCount: state.loans.filter((l) => l.status === 'overdue').length,
    pendingApprovalCount: state.loans.filter((l) => l.status === 'applied' || l.status === 'evaluation').length,
    approvedAwaitingReleaseCount: state.loans.filter((l) => l.status === 'approved').length,
    par1Minor,
    par30Minor,
    par90Minor,
    par1Pct,
    par30Pct,
    par90Pct,
    agingBuckets,
    totalRequiredApllMinor,
    apllCoverageRatioPct,
    pesosDimensions,
    pesosTotalScore,
    pesosRatingLabel,
    monthlyCollectionsVsDisbursements,
  };
}

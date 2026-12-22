import { computeLoanPreview } from './money';
import type {
  AuditRecord,
  BankReconciliationItem,
  ChartAccount,
  CooperativeSettings,
  CoopState,
  JournalEntry,
  LoanAccount,
  LoanProduct,
  Member,
  PaymentReceipt,
  SavingsTx,
  ShareCapitalTx,
  SimulatedRole,
} from './types';

export const SIMULATED_ROLES: SimulatedRole[] = [
  {
    id: 'general_manager',
    label: 'General Manager',
    actorName: 'Elena M. Villanueva',
    department: 'Executive Management',
    description: 'Full operational oversight, loan approvals, financial reporting, and policy governance.',
    primarySurfaces: ['Overview', 'Management', 'Financial Reports', 'Portfolio Analytics', 'Administration'],
  },
  {
    id: 'loan_officer',
    label: 'Credit & Loan Officer',
    actorName: 'Ramon C. Delos Reyes',
    department: 'Credit & Lending',
    description: 'Member onboarding, loan intake, capacity-to-pay evaluation, and account restructuring.',
    primarySurfaces: ['Lending', 'Membership', 'Portfolio Analytics'],
  },
  {
    id: 'cashier_collector',
    label: 'Cashier / Collector',
    actorName: 'Marisol T. Bautista',
    department: 'Treasury & Collections',
    description: 'Daily collections, official receipt issuance, share capital deposits, and cash blotter.',
    primarySurfaces: ['Collections', 'Treasury', 'Share Capital', 'Savings'],
  },
  {
    id: 'bookkeeper',
    label: 'Bookkeeper / Accountant',
    actorName: 'Jerome P. Alcantara, CPA',
    department: 'Finance & Accounting',
    description: 'CDA standard chart of accounts, journal vouchers, general ledger, trial balance, and bank recon.',
    primarySurfaces: ['Accounting', 'Financial Reports', 'Treasury'],
  },
  {
    id: 'audit_committee',
    label: 'Audit Committee',
    actorName: 'Atty. Clarissa D. Mendoza',
    department: 'Audit & Supervisory Committee',
    description: 'Independent transaction verification, audit trail review, and Enhanced PESOS monitoring.',
    primarySurfaces: ['Audit', 'Portfolio Analytics', 'Financial Reports'],
  },
];

export const CDA_CHART_OF_ACCOUNTS: ChartAccount[] = [
  { code: '11110', name: 'Cash on Hand', category: 'asset', normalBalance: 'debit', cdaGroup: 'Cash and Cash Equivalents' },
  { code: '11120', name: 'Petty Cash Fund', category: 'asset', normalBalance: 'debit', cdaGroup: 'Cash and Cash Equivalents' },
  { code: '11130', name: 'Cash in Bank — Operating (LandBank)', category: 'asset', normalBalance: 'debit', cdaGroup: 'Cash and Cash Equivalents' },
  { code: '11410', name: 'Loans Receivable — Current', category: 'asset', normalBalance: 'debit', cdaGroup: 'Loans and Receivables' },
  { code: '11420', name: 'Loans Receivable — Past Due', category: 'asset', normalBalance: 'debit', cdaGroup: 'Loans and Receivables' },
  { code: '11430', name: 'Loans Receivable — Restructured', category: 'asset', normalBalance: 'debit', cdaGroup: 'Loans and Receivables' },
  { code: '11490', name: 'Allowance for Probable Losses on Loans', category: 'asset', normalBalance: 'credit', isContra: true, cdaGroup: 'Loans and Receivables' },
  { code: '12110', name: 'Office Furniture, Fixtures & Equipment', category: 'asset', normalBalance: 'debit', cdaGroup: 'Property and Equipment' },
  { code: '21110', name: 'Savings Deposits (Illustrative)', category: 'liability', normalBalance: 'credit', cdaGroup: 'Deposit Liabilities', illustrative: true },
  { code: '21120', name: 'Time Deposits (Illustrative)', category: 'liability', normalBalance: 'credit', cdaGroup: 'Deposit Liabilities', illustrative: true },
  { code: '21310', name: 'Accounts Payable & Accrued Expenses', category: 'liability', normalBalance: 'credit', cdaGroup: 'Other Current Liabilities' },
  { code: '21410', name: 'Due to Union / Federation (CETF)', category: 'liability', normalBalance: 'credit', cdaGroup: 'Other Current Liabilities' },
  { code: '30110', name: 'Paid-up Share Capital — Common', category: 'equity', normalBalance: 'credit', cdaGroup: 'Members’ Equity' },
  { code: '30210', name: 'Statutory Reserve Fund', category: 'equity', normalBalance: 'credit', cdaGroup: 'Statutory Funds' },
  { code: '30220', name: 'Cooperative Education & Training Fund (CETF)', category: 'equity', normalBalance: 'credit', cdaGroup: 'Statutory Funds' },
  { code: '30230', name: 'Community Development Fund (CDF)', category: 'equity', normalBalance: 'credit', cdaGroup: 'Statutory Funds' },
  { code: '30240', name: 'Optional Fund', category: 'equity', normalBalance: 'credit', cdaGroup: 'Statutory Funds' },
  { code: '30310', name: 'Undivided Net Surplus (Prior Period)', category: 'equity', normalBalance: 'credit', cdaGroup: 'Members’ Equity' },
  { code: '40110', name: 'Interest Income from Loans', category: 'revenue', normalBalance: 'credit', cdaGroup: 'Income from Credit Operations' },
  { code: '40120', name: 'Service & Filing Fees', category: 'revenue', normalBalance: 'credit', cdaGroup: 'Income from Credit Operations' },
  { code: '40130', name: 'Fines, Penalties & Surcharges', category: 'revenue', normalBalance: 'credit', cdaGroup: 'Income from Credit Operations' },
  { code: '40140', name: 'Membership Fees', category: 'revenue', normalBalance: 'credit', cdaGroup: 'Other Cooperative Income' },
  { code: '50110', name: 'Interest Expense on Deposits (Illustrative)', category: 'expense', normalBalance: 'debit', cdaGroup: 'Financing Costs', illustrative: true },
  { code: '50210', name: 'Salaries, Wages & Employee Benefits', category: 'expense', normalBalance: 'debit', cdaGroup: 'Administrative Costs' },
  { code: '50220', name: 'Office, Utilities & Governance Expenses', category: 'expense', normalBalance: 'debit', cdaGroup: 'Administrative Costs' },
  { code: '50230', name: 'Provision for Probable Losses on Loans', category: 'expense', normalBalance: 'debit', cdaGroup: 'Credit Risk Provisioning' },
];

export const DEFAULT_LOAN_PRODUCTS: LoanProduct[] = [
  {
    id: 'prod-regular',
    code: 'MPL-REG',
    name: 'Regular Multi-Purpose Loan',
    annualInterestRatePct: 14.0,
    maxTermMonths: 24,
    minAmountMinor: 10_000_00,
    maxAmountMinor: 300_000_00,
    serviceFeePct: 2.0,
    shareRetentionPct: 3.0,
    insuranceFeePct: 0.75,
    monthlyPenaltyRatePct: 2.0,
    maxDebtToIncomePct: 45,
  },
  {
    id: 'prod-livelihood',
    code: 'MEL-LIV',
    name: 'Micro-Enterprise Livelihood Loan',
    annualInterestRatePct: 16.0,
    maxTermMonths: 18,
    minAmountMinor: 15_000_00,
    maxAmountMinor: 250_000_00,
    serviceFeePct: 2.5,
    shareRetentionPct: 4.0,
    insuranceFeePct: 0.75,
    monthlyPenaltyRatePct: 2.0,
    maxDebtToIncomePct: 45,
  },
  {
    id: 'prod-salary',
    code: 'SAL-DED',
    name: 'Salary-Backed Member Loan',
    annualInterestRatePct: 12.0,
    maxTermMonths: 24,
    minAmountMinor: 10_000_00,
    maxAmountMinor: 200_000_00,
    serviceFeePct: 1.5,
    shareRetentionPct: 2.0,
    insuranceFeePct: 0.5,
    monthlyPenaltyRatePct: 1.5,
    maxDebtToIncomePct: 40,
  },
  {
    id: 'prod-emergency',
    code: 'EMR-MED',
    name: 'Emergency Medical & Calamity Loan',
    annualInterestRatePct: 10.0,
    maxTermMonths: 12,
    minAmountMinor: 5_000_00,
    maxAmountMinor: 75_000_00,
    serviceFeePct: 1.0,
    shareRetentionPct: 1.0,
    insuranceFeePct: 0.5,
    monthlyPenaltyRatePct: 1.0,
    maxDebtToIncomePct: 50,
  },
  {
    id: 'prod-agri',
    code: 'AGR-INP',
    name: 'Agricultural Production & Input Loan',
    annualInterestRatePct: 13.5,
    maxTermMonths: 12,
    minAmountMinor: 20_000_00,
    maxAmountMinor: 200_000_00,
    serviceFeePct: 2.0,
    shareRetentionPct: 3.0,
    insuranceFeePct: 0.75,
    monthlyPenaltyRatePct: 2.0,
    maxDebtToIncomePct: 45,
  },
];

export const DEFAULT_SETTINGS: CooperativeSettings = {
  cooperativeName: 'San Isidro Community Credit Cooperative',
  shortName: 'SICCC',
  cdaRegistrationNo: '9520-07001942-DEMO',
  address: 'Poblacion Norte, San Isidro, Cebu 6000, Philippines',
  fiscalYearLabel: 'FY 2026',
  reportingDate: '2026-12-22',
  membershipFeeMinor: 500_00,
  minInitialShareCapitalMinor: 2_000_00,
  minimumSubscribedSharesMinor: 10_000_00,
  bankStatementEndingMinor: 0, // Populated from reconciled bank balance + recon items
  statutoryReservePct: 10,
  statutoryCetfPct: 10,
  statutoryCdfPct: 3,
  statutoryOptionalPct: 7,
};

function createInitialMembers(): Member[] {
  return [
    {
      id: 'mem-01',
      memberNo: 'SICCC-2021-0014',
      fullName: 'Roberto S. Navarro',
      firstName: 'Roberto',
      middleName: 'Santos',
      lastName: 'Navarro',
      birthDate: '1981-04-12',
      civilStatus: 'Married',
      tin: '241-883-102-000',
      mobile: '+63 917 512 4019',
      email: 'roberto.navarro@example.ph',
      address: 'Brgy. Poblacion Norte, San Isidro, Cebu',
      occupation: 'Hardware Store Owner',
      employerOrBusiness: 'Navarro General Merchandise',
      monthlyIncomeMinor: 68_000_00,
      monthlyExpensesMinor: 31_000_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2021-03-15',
      subscribedShareCapitalMinor: 150_000_00,
      paidUpShareCapitalMinor: 125_000_00,
      savingsBalanceMinor: 84_500_00,
      timeDepositBalanceMinor: 100_000_00,
      pmesCompleted: true,
      beneficiaryName: 'Lorna P. Navarro',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-1', type: 'Philippine National ID (PhilSys)', referenceNo: 'PSN-4821-9012', status: 'verified', uploadedDate: '2021-03-15' },
        { id: 'doc-2', type: 'Barangay Clearance', referenceNo: 'BC-2026-0118', status: 'verified', uploadedDate: '2026-01-14' },
        { id: 'doc-3', type: 'PMES Certificate', referenceNo: 'PMES-2021-044', status: 'verified', uploadedDate: '2021-03-12' },
      ],
    },
    {
      id: 'mem-02',
      memberNo: 'SICCC-2021-0029',
      fullName: 'Teresita L. Magbanua',
      firstName: 'Teresita',
      middleName: 'Lopez',
      lastName: 'Magbanua',
      birthDate: '1976-09-23',
      civilStatus: 'Married',
      tin: '198-442-671-000',
      mobile: '+63 918 304 8821',
      email: 't.magbanua@example.ph',
      address: 'Brgy. Santa Cruz, San Isidro, Cebu',
      occupation: 'Public School Master Teacher',
      employerOrBusiness: 'DepEd Cebu Division',
      monthlyIncomeMinor: 52_000_00,
      monthlyExpensesMinor: 24_000_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2021-07-08',
      subscribedShareCapitalMinor: 120_000_00,
      paidUpShareCapitalMinor: 110_000_00,
      savingsBalanceMinor: 62_000_00,
      timeDepositBalanceMinor: 50_000_00,
      pmesCompleted: true,
      beneficiaryName: 'Danilo R. Magbanua',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-4', type: 'UMID Card', referenceNo: 'CRN-0033-8912441-2', status: 'verified', uploadedDate: '2021-07-08' },
        { id: 'doc-5', type: 'Latest Payslip (Nov 2026)', referenceNo: 'PAY-2026-11', status: 'verified', uploadedDate: '2026-12-02' },
      ],
    },
    {
      id: 'mem-03',
      memberNo: 'SICCC-2022-0061',
      fullName: 'Arnel V. Caballes',
      firstName: 'Arnel',
      middleName: 'Villamor',
      lastName: 'Caballes',
      birthDate: '1985-11-05',
      civilStatus: 'Married',
      tin: '310-771-409-000',
      mobile: '+63 927 661 2390',
      email: 'arnel.caballes@example.ph',
      address: 'Brgy. Mabini, San Isidro, Cebu',
      occupation: 'Tricycle Fleet & Repair Operator',
      employerOrBusiness: 'Caballes Motor Shop',
      monthlyIncomeMinor: 44_000_00,
      monthlyExpensesMinor: 25_000_00,
      membershipType: 'regular',
      status: 'delinquent',
      joinedDate: '2022-02-19',
      subscribedShareCapitalMinor: 80_000_00,
      paidUpShareCapitalMinor: 65_000_00,
      savingsBalanceMinor: 14_200_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Grace M. Caballes',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-6', type: 'Driver’s License', referenceNo: 'G01-14-028891', status: 'verified', uploadedDate: '2022-02-19' },
        { id: 'doc-7', type: 'Mayor’s Business Permit', referenceNo: 'BP-2025-882', status: 'expired', uploadedDate: '2025-01-20' },
      ],
    },
    {
      id: 'mem-04',
      memberNo: 'SICCC-2022-0084',
      fullName: 'Ma. Cristina D. Soriano',
      firstName: 'Ma. Cristina',
      middleName: 'Dizon',
      lastName: 'Soriano',
      birthDate: '1989-06-17',
      civilStatus: 'Single',
      tin: '412-901-334-000',
      mobile: '+63 917 884 1902',
      email: 'cristina.soriano@example.ph',
      address: 'Brgy. San Roque, San Isidro, Cebu',
      occupation: 'Bakeshop Proprietor',
      employerOrBusiness: 'Criselda Bread House',
      monthlyIncomeMinor: 58_000_00,
      monthlyExpensesMinor: 27_000_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2022-06-04',
      subscribedShareCapitalMinor: 100_000_00,
      paidUpShareCapitalMinor: 92_000_00,
      savingsBalanceMinor: 51_800_00,
      timeDepositBalanceMinor: 50_000_00,
      pmesCompleted: true,
      beneficiaryName: 'Fe D. Soriano',
      beneficiaryRelation: 'Mother',
      documents: [
        { id: 'doc-8', type: 'Philippine Passport', referenceNo: 'P8492011B', status: 'verified', uploadedDate: '2022-06-04' },
        { id: 'doc-9', type: 'DTI Business Registration', referenceNo: 'DTI-07-2024-5521', status: 'verified', uploadedDate: '2024-05-10' },
      ],
    },
    {
      id: 'mem-05',
      memberNo: 'SICCC-2022-0102',
      fullName: 'Edgardo R. Panganiban',
      firstName: 'Edgardo',
      middleName: 'Reyes',
      lastName: 'Panganiban',
      birthDate: '1973-01-30',
      civilStatus: 'Married',
      tin: '185-221-890-000',
      mobile: '+63 920 441 7762',
      email: 'ed.panganiban@example.ph',
      address: 'Brgy. Calamba, San Isidro, Cebu',
      occupation: 'Rice & Corn Farmer',
      employerOrBusiness: 'Panganiban Farmstead',
      monthlyIncomeMinor: 39_000_00,
      monthlyExpensesMinor: 21_500_00,
      membershipType: 'regular',
      status: 'delinquent',
      joinedDate: '2022-10-11',
      subscribedShareCapitalMinor: 75_000_00,
      paidUpShareCapitalMinor: 58_000_00,
      savingsBalanceMinor: 9_600_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Nelia C. Panganiban',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-10', type: 'PhilSys ID', referenceNo: 'PSN-7712-3041', status: 'verified', uploadedDate: '2022-10-11' },
        { id: 'doc-11', type: 'RSBSA Farmer Registry Slip', referenceNo: 'RSBSA-0722-0912', status: 'verified', uploadedDate: '2024-03-08' },
      ],
    },
    {
      id: 'mem-06',
      memberNo: 'SICCC-2023-0118',
      fullName: 'Jocelyn F. Almeda',
      firstName: 'Jocelyn',
      middleName: 'Flores',
      lastName: 'Almeda',
      birthDate: '1991-08-29',
      civilStatus: 'Married',
      tin: '466-119-082-000',
      mobile: '+63 917 209 5514',
      email: 'jocelyn.almeda@example.ph',
      address: 'Brgy. Poblacion Sur, San Isidro, Cebu',
      occupation: 'Municipal Health Nurse',
      employerOrBusiness: 'LGU San Isidro RHU',
      monthlyIncomeMinor: 46_000_00,
      monthlyExpensesMinor: 20_500_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2023-01-22',
      subscribedShareCapitalMinor: 90_000_00,
      paidUpShareCapitalMinor: 78_000_00,
      savingsBalanceMinor: 43_400_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Mark Anthony Almeda',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-12', type: 'PRC Professional ID', referenceNo: 'PRC-RN-0718842', status: 'verified', uploadedDate: '2023-01-22' },
        { id: 'doc-13', type: 'Certificate of Employment', referenceNo: 'COE-2026-081', status: 'verified', uploadedDate: '2026-08-19' },
      ],
    },
    {
      id: 'mem-07',
      memberNo: 'SICCC-2023-0135',
      fullName: 'Ferdinand B. Ocampo',
      firstName: 'Ferdinand',
      middleName: 'Bautista',
      lastName: 'Ocampo',
      birthDate: '1979-12-14',
      civilStatus: 'Married',
      tin: '229-650-441-000',
      mobile: '+63 919 882 3411',
      email: 'ferdie.ocampo@example.ph',
      address: 'Brgy. Banilad, San Isidro, Cebu',
      occupation: 'Wholesale Produce Trader',
      employerOrBusiness: 'Ocampo Agri-Trading',
      monthlyIncomeMinor: 74_000_00,
      monthlyExpensesMinor: 34_000_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2023-05-16',
      subscribedShareCapitalMinor: 160_000_00,
      paidUpShareCapitalMinor: 145_000_00,
      savingsBalanceMinor: 91_200_00,
      timeDepositBalanceMinor: 100_000_00,
      pmesCompleted: true,
      beneficiaryName: 'Mylene G. Ocampo',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-14', type: 'UMID Card', referenceNo: 'CRN-0041-7718290-5', status: 'verified', uploadedDate: '2023-05-16' },
        { id: 'doc-15', type: 'ITR Summary 2025', referenceNo: 'BIR-1701-2025', status: 'verified', uploadedDate: '2026-04-12' },
      ],
    },
    {
      id: 'mem-08',
      memberNo: 'SICCC-2024-0151',
      fullName: 'Maribel C. Estacio',
      firstName: 'Maribel',
      middleName: 'Cruz',
      lastName: 'Estacio',
      birthDate: '1994-03-08',
      civilStatus: 'Single',
      tin: '511-304-778-000',
      mobile: '+63 917 440 9981',
      email: 'maribel.estacio@example.ph',
      address: 'Brgy. Poblacion Norte, San Isidro, Cebu',
      occupation: 'Pharmacy Assistant & Sari-Sari Owner',
      employerOrBusiness: 'San Isidro Botika / Estacio Store',
      monthlyIncomeMinor: 36_000_00,
      monthlyExpensesMinor: 17_000_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2024-02-09',
      subscribedShareCapitalMinor: 60_000_00,
      paidUpShareCapitalMinor: 48_000_00,
      savingsBalanceMinor: 28_500_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Rolando Estacio',
      beneficiaryRelation: 'Father',
      documents: [
        { id: 'doc-16', type: 'PhilSys ID', referenceNo: 'PSN-9921-4402', status: 'verified', uploadedDate: '2024-02-09' },
      ],
    },
    {
      id: 'mem-09',
      memberNo: 'SICCC-2024-0169',
      fullName: 'Nestor G. Tolentino',
      firstName: 'Nestor',
      middleName: 'Gomez',
      lastName: 'Tolentino',
      birthDate: '1983-07-19',
      civilStatus: 'Married',
      tin: '287-118-552-000',
      mobile: '+63 928 773 1140',
      email: 'nestor.tolentino@example.ph',
      address: 'Brgy. San Vicente, San Isidro, Cebu',
      occupation: 'Welding & Fabrication Contractor',
      employerOrBusiness: 'Tolentino Metalworks',
      monthlyIncomeMinor: 49_000_00,
      monthlyExpensesMinor: 27_000_00,
      membershipType: 'regular',
      status: 'delinquent',
      joinedDate: '2024-08-14',
      subscribedShareCapitalMinor: 70_000_00,
      paidUpShareCapitalMinor: 52_000_00,
      savingsBalanceMinor: 11_300_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Alma R. Tolentino',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-17', type: 'Driver’s License', referenceNo: 'G01-12-099123', status: 'verified', uploadedDate: '2024-08-14' },
        { id: 'doc-18', type: 'Barangay Clearance', referenceNo: 'BC-2026-0491', status: 'pending', uploadedDate: '2026-11-30' },
      ],
    },
    {
      id: 'mem-10',
      memberNo: 'SICCC-2025-0188',
      fullName: 'Liza Mae A. Quintero',
      firstName: 'Liza Mae',
      middleName: 'Aquino',
      lastName: 'Quintero',
      birthDate: '1996-10-02',
      civilStatus: 'Single',
      tin: '549-882-120-000',
      mobile: '+63 917 654 2219',
      email: 'lizamae.quintero@example.ph',
      address: 'Brgy. Santa Cruz, San Isidro, Cebu',
      occupation: 'Dental Clinic Receptionist',
      employerOrBusiness: 'Cebu North Dental Care',
      monthlyIncomeMinor: 31_000_00,
      monthlyExpensesMinor: 15_500_00,
      membershipType: 'associate',
      status: 'probationary',
      joinedDate: '2025-11-18',
      subscribedShareCapitalMinor: 30_000_00,
      paidUpShareCapitalMinor: 15_000_00,
      savingsBalanceMinor: 18_000_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Susan A. Quintero',
      beneficiaryRelation: 'Mother',
      documents: [
        { id: 'doc-19', type: 'PhilSys ID', referenceNo: 'PSN-5520-1198', status: 'verified', uploadedDate: '2025-11-18' },
        { id: 'doc-20', type: 'Proof of Billing', referenceNo: 'CEBECO-2026-11', status: 'pending', uploadedDate: '2026-12-01' },
      ],
    },
    {
      id: 'mem-11',
      memberNo: 'SICCC-2025-0194',
      fullName: 'Vicente H. Macaraeg',
      firstName: 'Vicente',
      middleName: 'Hernandez',
      lastName: 'Macaraeg',
      birthDate: '1969-05-26',
      civilStatus: 'Widowed',
      tin: '164-902-318-000',
      mobile: '+63 918 902 6611',
      email: 'v.macaraeg@example.ph',
      address: 'Brgy. Mabini, San Isidro, Cebu',
      occupation: 'Retired Postal Clerk / Poultry Grower',
      employerOrBusiness: 'Macaraeg Backyard Poultry',
      monthlyIncomeMinor: 42_000_00,
      monthlyExpensesMinor: 19_000_00,
      membershipType: 'regular',
      status: 'active',
      joinedDate: '2025-04-07',
      subscribedShareCapitalMinor: 90_000_00,
      paidUpShareCapitalMinor: 82_000_00,
      savingsBalanceMinor: 47_500_00,
      timeDepositBalanceMinor: 50_000_00,
      pmesCompleted: true,
      beneficiaryName: 'Paulo Macaraeg',
      beneficiaryRelation: 'Son',
      documents: [
        { id: 'doc-21', type: 'Senior Citizen / PhilSys ID', referenceNo: 'SC-2026-00412', status: 'verified', uploadedDate: '2025-04-07' },
      ],
    },
    {
      id: 'mem-12',
      memberNo: 'SICCC-2023-0124',
      fullName: 'Dante M. Salcedo',
      firstName: 'Dante',
      middleName: 'Morales',
      lastName: 'Salcedo',
      birthDate: '1987-02-11',
      civilStatus: 'Married',
      tin: '334-550-219-000',
      mobile: '+63 927 119 4500',
      email: 'dante.salcedo@example.ph',
      address: 'Brgy. San Roque, San Isidro, Cebu',
      occupation: 'Delivery Van Driver',
      employerOrBusiness: 'Visayas Logistics Corp.',
      monthlyIncomeMinor: 33_000_00,
      monthlyExpensesMinor: 21_000_00,
      membershipType: 'regular',
      status: 'inactive',
      joinedDate: '2023-03-01',
      subscribedShareCapitalMinor: 40_000_00,
      paidUpShareCapitalMinor: 30_000_00,
      savingsBalanceMinor: 4_200_00,
      timeDepositBalanceMinor: 0,
      pmesCompleted: true,
      beneficiaryName: 'Mirasol Salcedo',
      beneficiaryRelation: 'Spouse',
      documents: [
        { id: 'doc-22', type: 'Driver’s License', referenceNo: 'G01-16-051290', status: 'verified', uploadedDate: '2023-03-01' },
      ],
    },
  ];
}

function buildLoan(params: {
  id: string;
  loanNo: string;
  memberId: string;
  product: LoanProduct;
  purpose: string;
  principalMinor: number;
  termMonths: number;
  frequency: 'monthly' | 'semi_monthly';
  status: LoanAccount['status'];
  appliedDate: string;
  approvedDate?: string;
  disbursedDate?: string;
  paidInstallments: number;
  overdueInstallments?: number;
  daysPastDue?: number;
  accruedInterestMinor?: number;
  accruedPenaltyMinor?: number;
  debtToIncomePct: number;
  coMakerName: string;
  collateralNote: string;
  loanOfficer: string;
}): LoanAccount {
  const startDate = params.disbursedDate ?? params.appliedDate;
  const preview = computeLoanPreview({
    principalMinor: params.principalMinor,
    product: params.product,
    termMonths: params.termMonths,
    frequency: params.frequency,
    startDateIso: startDate,
  });

  let remainingPrincipal = params.principalMinor;
  const overdueCount = params.overdueInstallments ?? 0;

  const schedule = preview.schedule.map((inst, idx) => {
    if (idx < params.paidInstallments) {
      remainingPrincipal = Math.max(0, remainingPrincipal - inst.principalDueMinor);
      return { ...inst, paidMinor: inst.totalDueMinor, status: 'paid' as const };
    }
    if (idx < params.paidInstallments + overdueCount) {
      return { ...inst, status: 'overdue' as const };
    }
    return inst;
  });

  if (params.status === 'settled' || params.status === 'closed' || params.status === 'written_off' || params.status === 'rejected' || params.status === 'cancelled' || params.status === 'draft' || params.status === 'applied' || params.status === 'evaluation' || params.status === 'approved') {
    remainingPrincipal =
      params.status === 'settled' || params.status === 'closed' || params.status === 'written_off' || params.status === 'rejected' || params.status === 'cancelled'
        ? 0
        : params.principalMinor;
  }

  const history: LoanAccount['history'] = [
    { date: params.appliedDate, status: 'applied', actor: params.loanOfficer, note: 'Loan application lodged with supporting documents.' },
  ];
  if (params.status !== 'draft' && params.status !== 'applied') {
    history.push({ date: params.appliedDate, status: 'evaluation', actor: params.loanOfficer, note: 'Credit evaluation & capacity-to-pay ratio reviewed.' });
  }
  if (params.approvedDate) {
    history.push({ date: params.approvedDate, status: 'approved', actor: 'Elena M. Villanueva', note: 'Approved by Credit Committee per CDA MC 2024-07 policy.' });
  }
  if (params.disbursedDate) {
    history.push({ date: params.disbursedDate, status: 'active', actor: 'Marisol T. Bautista', note: 'Net proceeds released after standard deductions.' });
  }
  if (params.status === 'overdue') {
    history.push({ date: '2026-12-15', status: 'overdue', actor: 'Collections Monitoring', note: `Account flagged ${params.daysPastDue ?? 0} days past due.` });
  }
  if (params.status === 'restructured') {
    history.push({ date: '2026-10-05', status: 'restructured', actor: 'Elena M. Villanueva', note: 'Term extended under Board-approved restructuring agreement.' });
  }
  if (params.status === 'settled' || params.status === 'closed') {
    history.push({ date: '2026-11-28', status: params.status, actor: 'Marisol T. Bautista', note: 'Full principal and interest obligations settled.' });
  }
  if (params.status === 'written_off') {
    history.push({ date: '2026-11-15', status: 'written_off', actor: 'Board of Directors', note: 'Charged against Allowance for Probable Losses (>180 DPD).' });
  }

  return {
    id: params.id,
    loanNo: params.loanNo,
    memberId: params.memberId,
    productId: params.product.id,
    purpose: params.purpose,
    principalMinor: params.principalMinor,
    annualInterestRatePct: params.product.annualInterestRatePct,
    termMonths: params.termMonths,
    frequency: params.frequency,
    serviceFeeMinor: preview.serviceFeeMinor,
    shareRetentionMinor: preview.shareRetentionMinor,
    insuranceFeeMinor: preview.insuranceFeeMinor,
    netProceedsMinor: preview.netProceedsMinor,
    outstandingPrincipalMinor: remainingPrincipal,
    accruedInterestMinor: params.accruedInterestMinor ?? 0,
    accruedPenaltyMinor: params.accruedPenaltyMinor ?? 0,
    daysPastDue: params.daysPastDue ?? 0,
    debtToIncomePct: params.debtToIncomePct,
    status: params.status,
    appliedDate: params.appliedDate,
    approvedDate: params.approvedDate,
    disbursedDate: params.disbursedDate,
    maturityDate: schedule[schedule.length - 1]?.dueDate,
    supportingDocs: ['Valid Government ID', 'Proof of Income / Business Permit', 'Co-Maker Undertaking', 'Loan Disclosure Statement (RA 11765)'],
    coMakerName: params.coMakerName,
    collateralNote: params.collateralNote,
    schedule,
    history,
    loanOfficer: params.loanOfficer,
  };
}

function createInitialLoans(products: LoanProduct[]): LoanAccount[] {
  const reg = products[0]!;
  const liv = products[1]!;
  const sal = products[2]!;
  const emr = products[3]!;
  const agr = products[4]!;

  return [
    buildLoan({
      id: 'ln-01',
      loanNo: 'LN-2026-0101',
      memberId: 'mem-01',
      product: reg,
      purpose: 'Hardware store inventory expansion for holiday construction demand',
      principalMinor: 220_000_00,
      termMonths: 24,
      frequency: 'monthly',
      status: 'active',
      appliedDate: '2026-04-02',
      approvedDate: '2026-04-06',
      disbursedDate: '2026-04-10',
      paidInstallments: 8,
      accruedInterestMinor: 1_785_00,
      debtToIncomePct: 16.5,
      coMakerName: 'Ferdinand B. Ocampo',
      collateralNote: 'Share capital pledge + chattel inventory undertaking',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-02',
      loanNo: 'LN-2026-0108',
      memberId: 'mem-02',
      product: sal,
      purpose: 'College tuition and home roofing renovation',
      principalMinor: 150_000_00,
      termMonths: 18,
      frequency: 'monthly',
      status: 'active',
      appliedDate: '2026-05-12',
      approvedDate: '2026-05-15',
      disbursedDate: '2026-05-18',
      paidInstallments: 7,
      accruedInterestMinor: 960_00,
      debtToIncomePct: 18.2,
      coMakerName: 'Jocelyn F. Almeda',
      collateralNote: 'Payroll deduction authority + share capital pledge',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-03',
      loanNo: 'LN-2026-0089',
      memberId: 'mem-03',
      product: liv,
      purpose: 'Spare parts procurement and tricycle unit overhaul',
      principalMinor: 120_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'overdue',
      appliedDate: '2026-02-05',
      approvedDate: '2026-02-09',
      disbursedDate: '2026-02-12',
      paidInstallments: 7,
      overdueInstallments: 2,
      daysPastDue: 48,
      accruedInterestMinor: 1_840_00,
      accruedPenaltyMinor: 1_120_00,
      debtToIncomePct: 24.8,
      coMakerName: 'Nestor G. Tolentino',
      collateralNote: 'OR/CR motorcycle units (2) + share capital holdout',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-04',
      loanNo: 'LN-2026-0119',
      memberId: 'mem-04',
      product: liv,
      purpose: 'Commercial deck oven upgrade for bakeshop production',
      principalMinor: 180_000_00,
      termMonths: 18,
      frequency: 'monthly',
      status: 'active',
      appliedDate: '2026-06-08',
      approvedDate: '2026-06-11',
      disbursedDate: '2026-06-15',
      paidInstallments: 6,
      accruedInterestMinor: 1_690_00,
      debtToIncomePct: 19.6,
      coMakerName: 'Roberto S. Navarro',
      collateralNote: 'Equipment invoice assignment + share capital holdout',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-05',
      loanNo: 'LN-2025-0244',
      memberId: 'mem-05',
      product: agr,
      purpose: 'Fertilizer, certified seeds, and irrigation pump repairs',
      principalMinor: 95_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'overdue',
      appliedDate: '2025-11-10',
      approvedDate: '2025-11-14',
      disbursedDate: '2025-11-18',
      paidInstallments: 8,
      overdueInstallments: 3,
      daysPastDue: 94,
      accruedInterestMinor: 1_450_00,
      accruedPenaltyMinor: 1_680_00,
      debtToIncomePct: 21.8,
      coMakerName: 'Vicente H. Macaraeg',
      collateralNote: 'Crop harvest assignment + share capital holdout',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-06',
      loanNo: 'LN-2026-0142',
      memberId: 'mem-06',
      product: sal,
      purpose: 'Family medical checkup and motorcycle commuting unit',
      principalMinor: 85_000_00,
      termMonths: 12,
      frequency: 'semi_monthly',
      status: 'active',
      appliedDate: '2026-08-03',
      approvedDate: '2026-08-06',
      disbursedDate: '2026-08-10',
      paidInstallments: 8,
      accruedInterestMinor: 580_00,
      debtToIncomePct: 16.4,
      coMakerName: 'Teresita L. Magbanua',
      collateralNote: 'Payroll allotment undertaking',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-07',
      loanNo: 'LN-2026-0155',
      memberId: 'mem-07',
      product: reg,
      purpose: 'Cold storage working capital for highland produce trading',
      principalMinor: 250_000_00,
      termMonths: 18,
      frequency: 'monthly',
      status: 'active',
      appliedDate: '2026-09-01',
      approvedDate: '2026-09-04',
      disbursedDate: '2026-09-08',
      paidInstallments: 3,
      accruedInterestMinor: 2_460_00,
      debtToIncomePct: 20.9,
      coMakerName: 'Roberto S. Navarro',
      collateralNote: 'Time deposit holdout (₱100k) + share capital pledge',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-08',
      loanNo: 'LN-2026-0162',
      memberId: 'mem-09',
      product: liv,
      purpose: 'Restructured metalworks working capital loan (extended 12 mos)',
      principalMinor: 90_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'restructured',
      appliedDate: '2026-03-14',
      approvedDate: '2026-03-18',
      disbursedDate: '2026-03-20',
      paidInstallments: 4,
      overdueInstallments: 1,
      daysPastDue: 22,
      accruedInterestMinor: 1_120_00,
      accruedPenaltyMinor: 490_00,
      debtToIncomePct: 21.0,
      coMakerName: 'Arnel V. Caballes',
      collateralNote: 'Welding equipment chattel + restructuring deed',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-09',
      loanNo: 'LN-2026-0181',
      memberId: 'mem-08',
      product: emr,
      purpose: 'Store shelving replenishment and pharmacy licensing',
      principalMinor: 45_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'approved',
      appliedDate: '2026-12-12',
      approvedDate: '2026-12-18',
      paidInstallments: 0,
      debtToIncomePct: 11.2,
      coMakerName: 'Ma. Cristina D. Soriano',
      collateralNote: 'Share capital pledge',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-10',
      loanNo: 'LN-2026-0186',
      memberId: 'mem-11',
      product: agr,
      purpose: 'Layer chicken feeds and solar coop lighting',
      principalMinor: 70_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'evaluation',
      appliedDate: '2026-12-19',
      paidInstallments: 0,
      debtToIncomePct: 14.9,
      coMakerName: 'Ferdinand B. Ocampo',
      collateralNote: 'Share capital pledge + time deposit holdout',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-11',
      loanNo: 'LN-2025-0190',
      memberId: 'mem-01',
      product: emr,
      purpose: 'Short-term typhoon roof repair emergency credit',
      principalMinor: 50_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'closed',
      appliedDate: '2025-09-04',
      approvedDate: '2025-09-05',
      disbursedDate: '2025-09-06',
      paidInstallments: 12,
      debtToIncomePct: 6.4,
      coMakerName: 'Teresita L. Magbanua',
      collateralNote: 'Released upon closure',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
    buildLoan({
      id: 'ln-12',
      loanNo: 'LN-2024-0077',
      memberId: 'mem-12',
      product: liv,
      purpose: 'Van repair advance (written off after 210 DPD)',
      principalMinor: 35_000_00,
      termMonths: 12,
      frequency: 'monthly',
      status: 'written_off',
      appliedDate: '2024-06-10',
      approvedDate: '2024-06-12',
      disbursedDate: '2024-06-15',
      paidInstallments: 5,
      daysPastDue: 210,
      debtToIncomePct: 19.5,
      coMakerName: 'Arnel V. Caballes',
      collateralNote: 'Charged against APLL per Board Resolution 2026-11-04',
      loanOfficer: 'Ramon C. Delos Reyes',
    }),
  ];
}

export function createInitialCoopState(): CoopState {
  const members = createInitialMembers();
  const loanProducts = DEFAULT_LOAN_PRODUCTS.map((p) => ({ ...p }));
  const loans = createInitialLoans(loanProducts);

  // Derive exact subledger totals so GL, Trial Balance, and Statements reconcile to 0 centavos
  const loansCurrentMinor = loans
    .filter((l) => l.status === 'active')
    .reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);
  const loansPastDueMinor = loans
    .filter((l) => l.status === 'overdue')
    .reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);
  const loansRestructuredMinor = loans
    .filter((l) => l.status === 'restructured')
    .reduce((sum, l) => sum + l.outstandingPrincipalMinor, 0);

  const totalPaidUpShareCapitalMinor = members.reduce((sum, m) => sum + m.paidUpShareCapitalMinor, 0);
  const totalSavingsMinor = members.reduce((sum, m) => sum + m.savingsBalanceMinor, 0);
  const totalTimeDepositsMinor = members.reduce((sum, m) => sum + m.timeDepositBalanceMinor, 0);

  // Statutory & operational balances (centavos)
  const allowanceProbableLossesMinor = 42_500_00;
  const officeEquipmentMinor = 185_000_00;
  const cashOnHandMinor = 148_250_00;
  const pettyCashMinor = 15_000_00;

  const accountsPayableMinor = 38_400_00;
  const dueToCetfMinor = 22_000_00;
  const reserveFundMinor = 196_000_00;
  const cetfMinor = 74_000_00;
  const cdfMinor = 41_500_00;
  const optionalFundMinor = 58_000_00;
  const priorUndividedSurplusMinor = 64_000_00;

  // YTD Income Statement accounts
  const interestIncomeMinor = 268_400_00;
  const serviceFeeIncomeMinor = 44_600_00;
  const penaltyIncomeMinor = 14_250_00;
  const membershipFeeIncomeMinor = 9_500_00;

  const interestExpenseMinor = 28_600_00;
  const salariesExpenseMinor = 124_000_00;
  const officeExpenseMinor = 49_200_00;
  const provisionExpenseMinor = 26_500_00;

  const totalYtdNetSurplus =
    interestIncomeMinor +
    serviceFeeIncomeMinor +
    penaltyIncomeMinor +
    membershipFeeIncomeMinor -
    (interestExpenseMinor + salariesExpenseMinor + officeExpenseMinor + provisionExpenseMinor);

  const totalLiabilitiesAndEquity =
    totalSavingsMinor +
    totalTimeDepositsMinor +
    accountsPayableMinor +
    dueToCetfMinor +
    totalPaidUpShareCapitalMinor +
    reserveFundMinor +
    cetfMinor +
    cdfMinor +
    optionalFundMinor +
    priorUndividedSurplusMinor +
    totalYtdNetSurplus;

  const nonBankNetAssets =
    cashOnHandMinor +
    pettyCashMinor +
    loansCurrentMinor +
    loansPastDueMinor +
    loansRestructuredMinor -
    allowanceProbableLossesMinor +
    officeEquipmentMinor;

  const cashInBankMinor = totalLiabilitiesAndEquity - nonBankNetAssets;
  const ytdBankNetMinor =
    74_300_00 + 279_000_00 - (interestExpenseMinor + salariesExpenseMinor + officeExpenseMinor);

  // Construct balanced journals whose cumulative ledger equals every subledger balance exactly
  const journals: JournalEntry[] = [
    {
      id: 'jv-001',
      voucherNo: 'JV-2026-0001',
      date: '2026-01-02',
      description: 'Opening FY 2026 General Ledger Balances carried forward from audited FY 2025 close',
      module: 'opening',
      referenceNo: 'OPEN-FY2026',
      status: 'posted',
      createdBy: 'Jerome P. Alcantara, CPA',
      lines: [
        { accountCode: '11110', debitMinor: cashOnHandMinor - 48_250_00, creditMinor: 0, memo: 'Opening vault cash' },
        { accountCode: '11120', debitMinor: pettyCashMinor, creditMinor: 0, memo: 'Imprest petty cash fund' },
        { accountCode: '11130', debitMinor: cashInBankMinor - ytdBankNetMinor, creditMinor: 0, memo: 'LandBank operating balance' },
        { accountCode: '11410', debitMinor: loansCurrentMinor, creditMinor: 0, memo: 'Current loans portfolio' },
        { accountCode: '11420', debitMinor: loansPastDueMinor, creditMinor: 0, memo: 'Past due loans portfolio' },
        { accountCode: '11430', debitMinor: loansRestructuredMinor, creditMinor: 0, memo: 'Restructured loans portfolio' },
        { accountCode: '12110', debitMinor: officeEquipmentMinor, creditMinor: 0, memo: 'Office & IT equipment' },
        { accountCode: '11490', debitMinor: 0, creditMinor: allowanceProbableLossesMinor - provisionExpenseMinor, memo: 'Opening APLL reserve' },
        { accountCode: '21110', debitMinor: 0, creditMinor: totalSavingsMinor, memo: 'Member savings deposits' },
        { accountCode: '21120', debitMinor: 0, creditMinor: totalTimeDepositsMinor, memo: 'Member time deposits' },
        { accountCode: '21310', debitMinor: 0, creditMinor: accountsPayableMinor, memo: 'Accrued payables' },
        { accountCode: '21410', debitMinor: 0, creditMinor: dueToCetfMinor, memo: 'Due to federation CETF' },
        { accountCode: '30110', debitMinor: 0, creditMinor: totalPaidUpShareCapitalMinor - 64_800_00, memo: 'Opening paid-up share capital' },
        { accountCode: '30210', debitMinor: 0, creditMinor: reserveFundMinor, memo: 'Statutory reserve fund' },
        { accountCode: '30220', debitMinor: 0, creditMinor: cetfMinor, memo: 'Local CETF balance' },
        { accountCode: '30230', debitMinor: 0, creditMinor: cdfMinor, memo: 'Community development fund' },
        { accountCode: '30240', debitMinor: 0, creditMinor: optionalFundMinor, memo: 'Optional fund' },
        { accountCode: '30310', debitMinor: 0, creditMinor: priorUndividedSurplusMinor, memo: 'Prior period undivided surplus' },
      ],
    },
    {
      id: 'jv-002',
      voucherNo: 'JV-2026-0148',
      date: '2026-11-30',
      description: 'YTD Share Capital build-up and membership intake summary (Jan–Nov 2026)',
      module: 'share_capital',
      referenceNo: 'SC-YTD-2026',
      status: 'posted',
      createdBy: 'Marisol T. Bautista',
      lines: [
        { accountCode: '11130', debitMinor: 74_300_00, creditMinor: 0, memo: 'Deposited member capital build-up & fees' },
        { accountCode: '30110', debitMinor: 0, creditMinor: 64_800_00, memo: 'Member paid-up share capital contributions' },
        { accountCode: '40140', debitMinor: 0, creditMinor: membershipFeeIncomeMinor, memo: 'Membership fees collected' },
      ],
    },
    {
      id: 'jv-003',
      voucherNo: 'JV-2026-0174',
      date: '2026-12-15',
      description: 'YTD Credit operations revenue — loan interest, service fees, and overdue surcharges',
      module: 'collections',
      referenceNo: 'REV-YTD-2026',
      status: 'posted',
      createdBy: 'Jerome P. Alcantara, CPA',
      lines: [
        { accountCode: '11110', debitMinor: 48_250_00, creditMinor: 0, memo: 'December cash collections on hand' },
        { accountCode: '11130', debitMinor: 279_000_00, creditMinor: 0, memo: 'Deposited loan interest & fees YTD' },
        { accountCode: '40110', debitMinor: 0, creditMinor: interestIncomeMinor, memo: 'Interest income from loans' },
        { accountCode: '40120', debitMinor: 0, creditMinor: serviceFeeIncomeMinor, memo: 'Loan service & filing fees' },
        { accountCode: '40130', debitMinor: 0, creditMinor: penaltyIncomeMinor, memo: 'Overdue penalties collected' },
      ],
    },
    {
      id: 'jv-004',
      voucherNo: 'JV-2026-0182',
      date: '2026-12-18',
      description: 'YTD Operating expenses, deposit interest accrual, and CDA APLL credit provisioning',
      module: 'accounting',
      referenceNo: 'EXP-YTD-2026',
      status: 'posted',
      createdBy: 'Jerome P. Alcantara, CPA',
      lines: [
        { accountCode: '50110', debitMinor: interestExpenseMinor, creditMinor: 0, memo: 'Illustrative deposit interest expense' },
        { accountCode: '50210', debitMinor: salariesExpenseMinor, creditMinor: 0, memo: 'Staff payroll & mandatory benefits' },
        { accountCode: '50220', debitMinor: officeExpenseMinor, creditMinor: 0, memo: 'Utilities, supplies & committee meetings' },
        { accountCode: '50230', debitMinor: provisionExpenseMinor, creditMinor: 0, memo: 'APLL provisioning per aging schedule' },
        { accountCode: '11130', debitMinor: 0, creditMinor: interestExpenseMinor + salariesExpenseMinor + officeExpenseMinor, memo: 'Disbursements from LandBank operating account' },
        { accountCode: '11490', debitMinor: 0, creditMinor: provisionExpenseMinor, memo: 'Addition to Allowance for Probable Losses' },
      ],
    },
  ];

  // Historical payment receipts aligned to existing loans
  const payments: PaymentReceipt[] = [
    {
      id: 'pmt-01',
      receiptNo: 'OR-2026-0841',
      date: '2026-12-10',
      memberId: 'mem-01',
      loanId: 'ln-01',
      totalPaidMinor: 10_563_00,
      penaltyPaidMinor: 0,
      interestPaidMinor: 1_902_00,
      principalPaidMinor: 8_661_00,
      method: 'bank_transfer',
      referenceNote: 'LandBank Ref #LB-882410',
      collectedBy: 'Marisol T. Bautista',
      journalId: 'jv-003',
    },
    {
      id: 'pmt-02',
      receiptNo: 'OR-2026-0844',
      date: '2026-12-14',
      memberId: 'mem-02',
      loanId: 'ln-02',
      totalPaidMinor: 9_147_00,
      penaltyPaidMinor: 0,
      interestPaidMinor: 1_045_00,
      principalPaidMinor: 8_102_00,
      method: 'payroll_deduction',
      referenceNote: 'DepEd Batch #2026-12A',
      collectedBy: 'Marisol T. Bautista',
      journalId: 'jv-003',
    },
    {
      id: 'pmt-03',
      receiptNo: 'OR-2026-0849',
      date: '2026-12-15',
      memberId: 'mem-04',
      loanId: 'ln-04',
      totalPaidMinor: 11_315_00,
      penaltyPaidMinor: 0,
      interestPaidMinor: 1_795_00,
      principalPaidMinor: 9_520_00,
      method: 'cash',
      referenceNote: 'Counter Collection Window 1',
      collectedBy: 'Marisol T. Bautista',
      journalId: 'jv-003',
    },
    {
      id: 'pmt-04',
      receiptNo: 'OR-2026-0852',
      date: '2026-12-16',
      memberId: 'mem-07',
      loanId: 'ln-07',
      totalPaidMinor: 15_477_00,
      penaltyPaidMinor: 0,
      interestPaidMinor: 2_610_00,
      principalPaidMinor: 12_867_00,
      method: 'bank_transfer',
      referenceNote: 'BPI InstaPay Ref #IP-449012',
      collectedBy: 'Marisol T. Bautista',
      journalId: 'jv-003',
    },
    {
      id: 'pmt-05',
      receiptNo: 'OR-2026-0856',
      date: '2026-12-18',
      memberId: 'mem-06',
      loanId: 'ln-06',
      totalPaidMinor: 3_778_00,
      penaltyPaidMinor: 0,
      interestPaidMinor: 315_00,
      principalPaidMinor: 3_463_00,
      method: 'payroll_deduction',
      referenceNote: 'LGU San Isidro Payroll Batch 24',
      collectedBy: 'Marisol T. Bautista',
      journalId: 'jv-003',
    },
  ];

  const shareCapitalTxs: ShareCapitalTx[] = [
    { id: 'sc-01', referenceNo: 'OR-2026-0710', date: '2026-10-12', memberId: 'mem-01', type: 'capital_buildup', amountMinor: 15_000_00, runningBalanceMinor: 125_000_00, journalId: 'jv-002', note: 'Voluntary quarterly capital build-up' },
    { id: 'sc-02', referenceNo: 'LN-2026-0155', date: '2026-09-08', memberId: 'mem-07', type: 'loan_retention', amountMinor: 7_500_00, runningBalanceMinor: 145_000_00, journalId: 'jv-002', note: '3% share capital retention from LN-2026-0155' },
    { id: 'sc-03', referenceNo: 'OR-2026-0788', date: '2026-11-14', memberId: 'mem-04', type: 'capital_buildup', amountMinor: 12_000_00, runningBalanceMinor: 92_000_00, journalId: 'jv-002', note: 'Additional paid-up common shares' },
    { id: 'sc-04', referenceNo: 'OR-2026-0802', date: '2026-11-18', memberId: 'mem-10', type: 'initial_subscription', amountMinor: 15_000_00, runningBalanceMinor: 15_000_00, journalId: 'jv-002', note: 'Initial share capital subscription payment' },
    { id: 'sc-05', referenceNo: 'OR-2026-0831', date: '2026-12-05', memberId: 'mem-02', type: 'capital_buildup', amountMinor: 10_000_00, runningBalanceMinor: 110_000_00, journalId: 'jv-002', note: 'Year-end share capital contribution' },
  ];

  const savingsTxs: SavingsTx[] = [
    { id: 'sav-01', referenceNo: 'SD-2026-0412', date: '2026-12-04', memberId: 'mem-01', accountType: 'regular_savings', type: 'deposit', amountMinor: 12_500_00, runningBalanceMinor: 84_500_00, journalId: 'jv-001', note: 'Counter cash deposit (illustrative)' },
    { id: 'sav-02', referenceNo: 'SD-2026-0419', date: '2026-12-08', memberId: 'mem-04', accountType: 'regular_savings', type: 'deposit', amountMinor: 8_000_00, runningBalanceMinor: 51_800_00, journalId: 'jv-001', note: 'Weekly store proceeds savings' },
    { id: 'sav-03', referenceNo: 'SW-2026-0192', date: '2026-12-11', memberId: 'mem-06', accountType: 'regular_savings', type: 'withdrawal', amountMinor: 5_000_00, runningBalanceMinor: 43_400_00, journalId: 'jv-001', note: 'Member withdrawal slip #192' },
    { id: 'sav-04', referenceNo: 'TD-2026-0088', date: '2026-11-20', memberId: 'mem-07', accountType: 'time_deposit', type: 'deposit', amountMinor: 100_000_00, runningBalanceMinor: 100_000_00, journalId: 'jv-001', note: '12-month time deposit placement (3.5% p.a. illustrative)' },
  ];

  // Bank reconciliation: Bank statement balance = Book balance + Outstanding Checks - Deposits in Transit
  const bankReconItems: BankReconciliationItem[] = [
    { id: 'br-01', date: '2026-12-19', referenceNo: 'DEP-1219', description: 'Late afternoon collection deposit in transit', type: 'deposit_in_transit', amountMinor: 32_500_00, cleared: false },
    { id: 'br-02', date: '2026-12-20', referenceNo: 'CHK-004819', description: 'Check #004819 — Office rent & utility settlement', type: 'outstanding_check', amountMinor: 18_500_00, cleared: false },
    { id: 'br-03', date: '2026-12-21', referenceNo: 'CHK-004822', description: 'Check #004822 — External audit retainer advance', type: 'outstanding_check', amountMinor: 24_000_00, cleared: false },
  ];

  // Bank statement shows book balance + uncleared checks - uncleared deposits in transit
  const bankStatementEndingMinor = cashInBankMinor + 18_500_00 + 24_000_00 - 32_500_00;

  const auditLogs: AuditRecord[] = [
    {
      id: 'aud-01',
      timestamp: '2026-12-18 16:42',
      module: 'Lending',
      action: 'Loan Application Approved',
      actor: 'Elena M. Villanueva',
      simulatedRole: 'general_manager',
      referenceNo: 'LN-2026-0181',
      summary: 'Approved Emergency Medical & Calamity Loan for Maribel C. Estacio (₱45,000.00).',
      beforeSnapshot: { status: 'evaluation', approvedDate: '—' },
      afterSnapshot: { status: 'approved', approvedDate: '2026-12-18' },
    },
    {
      id: 'aud-02',
      timestamp: '2026-12-18 14:15',
      module: 'Accounting',
      action: 'Journal Entry Posted',
      actor: 'Jerome P. Alcantara, CPA',
      simulatedRole: 'bookkeeper',
      referenceNo: 'JV-2026-0182',
      summary: 'Posted YTD operating expenses and APLL provision (₱228,300.00 balanced).',
      afterSnapshot: { totalDebits: '₱228,300.00', totalCredits: '₱228,300.00', status: 'posted' },
    },
    {
      id: 'aud-03',
      timestamp: '2026-12-18 10:28',
      module: 'Collections',
      action: 'Loan Repayment Posted',
      actor: 'Marisol T. Bautista',
      simulatedRole: 'cashier_collector',
      referenceNo: 'OR-2026-0856',
      summary: 'Posted payroll deduction repayment for Jocelyn F. Almeda on LN-2026-0142 (₱3,778.00).',
      afterSnapshot: { principal: '₱3,463.00', interest: '₱315.00', penalty: '₱0.00' },
    },
    {
      id: 'aud-04',
      timestamp: '2026-12-15 09:05',
      module: 'Portfolio Analytics',
      action: 'Overdue Escalation Flagged',
      actor: 'Ramon C. Delos Reyes',
      simulatedRole: 'loan_officer',
      referenceNo: 'LN-2026-0089',
      summary: 'Loan LN-2026-0089 (Arnel V. Caballes) entered 31–60 DPD bucket (48 days past due).',
      beforeSnapshot: { daysPastDue: '18', apllRate: '5%' },
      afterSnapshot: { daysPastDue: '48', apllRate: '25%' },
    },
    {
      id: 'aud-05',
      timestamp: '2026-11-15 15:30',
      module: 'Management',
      action: 'Board Write-Off Recorded',
      actor: 'Elena M. Villanueva',
      simulatedRole: 'general_manager',
      referenceNo: 'LN-2024-0077',
      summary: 'Recorded illustrative write-off for LN-2024-0077 (>180 DPD) per Board Resolution 2026-11-04.',
      beforeSnapshot: { status: 'overdue', daysPastDue: '210' },
      afterSnapshot: { status: 'written_off', outstandingPrincipal: '₱0.00' },
    },
  ];

  return {
    settings: {
      ...DEFAULT_SETTINGS,
      bankStatementEndingMinor,
    },
    activeRole: 'general_manager',
    members,
    loanProducts,
    loans,
    payments,
    shareCapitalTxs,
    savingsTxs,
    chartOfAccounts: CDA_CHART_OF_ACCOUNTS,
    journals,
    bankReconItems,
    auditLogs,
    processedSubmissionKeys: [],
  };
}

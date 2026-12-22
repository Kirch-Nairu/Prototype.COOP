# Cooperative Financial Management System — Concept Showcase

Interactive, fully responsive frontend prototype for a prospective Philippine cooperative engaged in credit and lending services (**San Isidro Community Credit Cooperative — fictional demonstration dataset**).

> **Demonstration Boundary:** All member records, balances, receipts (`SAMPLE — NOT VALID`), and financial statements are fictional showcase fixtures. No real backend, live database, payment gateway, or production authentication is active in this prototype.

## Local Launch Instructions

```bash
npm install
npm run dev        # Development server (http://localhost:5173)
```

### Production Build & Preview Verification

```bash
npm run typecheck  # TypeScript strict type-checking
npm run lint       # ESLint check
npm test           # Unit tests (double-entry ledger & allocation reconciliation)
npm run build      # Compiled production bundle in dist/
npm run preview    # Serves compiled dist/ at http://127.0.0.1:4188
npm run test:e2e   # Multi-browser Playwright responsive, wizard, WCAG & lab CWV suite
```

## Implemented Operational Surfaces (13 Modules)

1. **Overview (`/`)** — Consolidated financial KPIs, accessible Collections vs. Disbursements chart/table, operational alerts, delinquency watchlist, and wizard quick-launchers.
2. **Membership (`/membership`)** — Searchable member directory, KYC/document dossier drawer, and 6-step **Member Registration Wizard**.
3. **Share Capital (`/share-capital`)** — Subscribed vs. paid-up share capital balances, completion indicators, transaction history, and live contribution posting.
4. **Savings (`/savings`)** — Illustrative Regular Savings and Time Deposit accounts *(marked pending authority confirmation)*.
5. **Lending (`/lending`)** — Full loan lifecycle pipeline (`Draft → Applied → Evaluation → Approved → Active → Settled → Closed`) plus exception workflows (`Overdue`, `Restructured`, `Cancelled`, `Rejected`, `Written-Off`), amortization schedule drawer, and 6-step **Loan Application Wizard**.
6. **Collections (`/collections`)** — Overdue priority collection queue, 6-step **Payment Collection Wizard** with Penalty → Interest → Principal waterfall, and printable `SAMPLE — NOT VALID` Official Receipts.
7. **Accounting (`/accounting`)** — CDA MC 2022-24 Standard Chart of Accounts, Journal Register, General Ledger, live balanced Trial Balance, 4-step **Accounting Journal Entry Wizard**, and audited **Reversal Scenario**.
8. **Treasury (`/treasury`)** — Live cash positions, approved loan disbursement release queue, and interactive bank-to-book reconciliation worksheet.
9. **Financial Reports (`/reports`)** — CDA MC 2022-25 Statements of Financial Condition, Operations & RA 9520 Statutory Funds Allocation, Cash Flows, Changes in Equity, and Enhanced PESOS Notes (`SAMPLE — NOT VALID`).
10. **Portfolio Analytics (`/analytics`)** — Aging buckets with CDA APLL provisioning rates, PAR 1+/30+/90+, loan product concentration, and Enhanced PESOS scorecard.
11. **Management (`/management`)** — Actionable Credit Committee approval queue, financial digest, and regulatory readiness tracker.
12. **Audit (`/audit`)** — Live chronological activity log with reference tracking and before/after field diff inspection.
13. **Administration (`/administration`)** — Configurable lending product policies, simulated role perspectives, and documented Philippine CDA research assumptions for client validation.

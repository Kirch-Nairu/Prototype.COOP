import { useState } from 'react';
import { Printer } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { SampleDocumentBanner } from '../components/ui/SampleDocumentBanner';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPhp } from '../domain/money';
import { useCoop } from '../state/coopStore';

type ReportTab = 'condition' | 'operations' | 'cashflow' | 'equity' | 'notes';

export function FinancialReportsPage() {
  const { state, derived } = useCoop();
  const [tab, setTab] = useState<ReportTab>('condition');

  const bal = (code: string) => derived.accountMap[code]?.netBalanceMinor ?? 0;

  // Derived Cash Flow reconciliation to live Ending Cash
  const openingCashMinor =
    state.journals
      .find((j) => j.module === 'opening')
      ?.lines.filter((l) => ['11110', '11120', '11130'].includes(l.accountCode))
      .reduce((s, l) => s + l.debitMinor - l.creditMinor, 0) ?? 0;

  const netChangeInCashMinor = derived.totalCashMinor - openingCashMinor;
  const cashFromFinancingMinor =
    derived.paidUpShareCapitalMinor -
    (state.journals
      .find((j) => j.module === 'opening')
      ?.lines.find((l) => l.accountCode === '30110')?.creditMinor ?? 0);
  const cashFromInvestingMinor = 0; // No new equipment purchase in current period
  const cashFromOperatingMinor = netChangeInCashMinor - cashFromFinancingMinor - cashFromInvestingMinor;

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="CDA MC 2022-25 Philippine Financial Reporting Framework"
        title="Financial Statements &amp; Statutory Disclosures"
        description="Illustrative financial statements dynamically reconciled to the simulated General Ledger and RA 9520 Statutory Funds allocation rules."
        actions={
          <button type="button" className="btn no-print" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            <span>Print Sample Statement</span>
          </button>
        }
      />

      <section className="panel">
        <div className="panel-body" style={{ paddingBottom: 0 }}>
          <div className="tabs-bar" role="tablist" aria-label="Financial statements">
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'condition'} onClick={() => setTab('condition')}>
              Financial Position
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'operations'} onClick={() => setTab('operations')}>
              Operations &amp; Allocation
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'cashflow'} onClick={() => setTab('cashflow')}>
              Cash Flows
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'equity'} onClick={() => setTab('equity')}>
              Changes in Equity
            </button>
            <button type="button" role="tab" className="tab-btn" aria-selected={tab === 'notes'} onClick={() => setTab('notes')}>
              Notes &amp; PESOS Disclosure
            </button>
          </div>
        </div>

        <div className="panel-body">
          <div className="sample-document">
            <SampleDocumentBanner
              documentTitle={`${state.settings.cooperativeName} — ${
                tab === 'condition'
                  ? 'Statement of Financial Condition'
                  : tab === 'operations'
                    ? 'Statement of Operations & Net Surplus Allocation'
                    : tab === 'cashflow'
                      ? 'Statement of Cash Flows'
                      : tab === 'equity'
                        ? 'Statement of Changes in Equity & Statutory Funds'
                        : 'Notes to Financial Statements & Enhanced PESOS Rating'
              }`}
              referenceNo={`${state.settings.fiscalYearLabel} · As of ${state.settings.reportingDate}`}
            />

            {tab === 'condition' ? (
              <div className="stack-md">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Accounting Equation Check: Total Assets ({formatPhp(derived.totalAssetsMinor)}) = Liabilities + Equity ({formatPhp(derived.totalLiabilitiesMinor + derived.totalEquityMinor)})
                  </span>
                  <StatusBadge label={derived.balanceSheetDifferenceMinor === 0 ? 'Balanced' : 'Unbalanced'} />
                </div>

                <div className="table-region" tabIndex={0} role="region" aria-label="Statement of Financial Condition">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>CDA Line Item</th>
                        <th>Acct Code</th>
                        <th className="num">Amount (PHP)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th colSpan={3} style={{ background: 'var(--color-surface-subtle)' }}>ASSETS</th>
                      </tr>
                      <tr>
                        <td>Cash on Hand &amp; Petty Cash Fund</td>
                        <td className="mono">11110–11120</td>
                        <td className="num">{formatPhp(derived.cashOnHandMinor + derived.pettyCashMinor)}</td>
                      </tr>
                      <tr>
                        <td>Cash in Bank — LandBank Operating</td>
                        <td className="mono">11130</td>
                        <td className="num">{formatPhp(derived.cashInBankMinor)}</td>
                      </tr>
                      <tr>
                        <td>Loans Receivable — Current</td>
                        <td className="mono">11410</td>
                        <td className="num">{formatPhp(bal('11410'))}</td>
                      </tr>
                      <tr>
                        <td>Loans Receivable — Past Due</td>
                        <td className="mono">11420</td>
                        <td className="num">{formatPhp(bal('11420'))}</td>
                      </tr>
                      <tr>
                        <td>Loans Receivable — Restructured</td>
                        <td className="mono">11430</td>
                        <td className="num">{formatPhp(bal('11430'))}</td>
                      </tr>
                      <tr>
                        <td>Less: Allowance for Probable Losses on Loans (APLL)</td>
                        <td className="mono">11490</td>
                        <td className="num">({formatPhp(derived.allowanceProbableLossesMinor)})</td>
                      </tr>
                      <tr>
                        <td>Property, Furniture &amp; Equipment (Net)</td>
                        <td className="mono">12110</td>
                        <td className="num">{formatPhp(derived.propertyEquipmentMinor)}</td>
                      </tr>
                      <tr style={{ fontWeight: 700, background: 'var(--color-primary-subtle)' }}>
                        <th colSpan={2}>TOTAL ASSETS</th>
                        <td className="num">{formatPhp(derived.totalAssetsMinor)}</td>
                      </tr>

                      <tr>
                        <th colSpan={3} style={{ background: 'var(--color-surface-subtle)' }}>LIABILITIES</th>
                      </tr>
                      <tr>
                        <td>Savings Deposits (Illustrative)</td>
                        <td className="mono">21110</td>
                        <td className="num">{formatPhp(bal('21110'))}</td>
                      </tr>
                      <tr>
                        <td>Time Deposits (Illustrative)</td>
                        <td className="mono">21120</td>
                        <td className="num">{formatPhp(bal('21120'))}</td>
                      </tr>
                      <tr>
                        <td>Accounts Payable &amp; Accrued Expenses</td>
                        <td className="mono">21310</td>
                        <td className="num">{formatPhp(bal('21310'))}</td>
                      </tr>
                      <tr>
                        <td>Due to Union / Federation (CETF)</td>
                        <td className="mono">21410</td>
                        <td className="num">{formatPhp(bal('21410'))}</td>
                      </tr>
                      <tr style={{ fontWeight: 600 }}>
                        <th colSpan={2}>Total Liabilities</th>
                        <td className="num">{formatPhp(derived.totalLiabilitiesMinor)}</td>
                      </tr>

                      <tr>
                        <th colSpan={3} style={{ background: 'var(--color-surface-subtle)' }}>MEMBERS’ EQUITY &amp; STATUTORY FUNDS</th>
                      </tr>
                      <tr>
                        <td>Paid-Up Share Capital — Common</td>
                        <td className="mono">30110</td>
                        <td className="num">{formatPhp(derived.paidUpShareCapitalMinor)}</td>
                      </tr>
                      <tr>
                        <td>Statutory Funds (Reserve, CETF, CDF, Optional)</td>
                        <td className="mono">30210–30240</td>
                        <td className="num">{formatPhp(derived.statutoryFundsMinor)}</td>
                      </tr>
                      <tr>
                        <td>Prior Period Undivided Net Surplus</td>
                        <td className="mono">30310</td>
                        <td className="num">{formatPhp(derived.priorUndividedSurplusMinor)}</td>
                      </tr>
                      <tr>
                        <td>Current Period Net Surplus (Unallocated YTD)</td>
                        <td className="mono">Net Ops</td>
                        <td className="num">{formatPhp(derived.currentNetSurplusMinor)}</td>
                      </tr>
                      <tr style={{ fontWeight: 600 }}>
                        <th colSpan={2}>Total Equity &amp; Statutory Funds</th>
                        <td className="num">{formatPhp(derived.totalEquityMinor)}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr>
                        <th colSpan={2}>TOTAL LIABILITIES AND EQUITY</th>
                        <td className="num">{formatPhp(derived.totalLiabilitiesMinor + derived.totalEquityMinor)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ) : null}

            {tab === 'operations' ? (
              <div className="table-region" tabIndex={0} role="region" aria-label="Statement of Operations">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Revenue / Expense / Allocation Item</th>
                      <th>Basis</th>
                      <th className="num">Amount (PHP)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th colSpan={3} style={{ background: 'var(--color-surface-subtle)' }}>REVENUES FROM CREDIT OPERATIONS</th>
                    </tr>
                    <tr>
                      <td>Interest Income from Loans (40110)</td>
                      <td>Accrued &amp; Collected</td>
                      <td className="num">{formatPhp(bal('40110'))}</td>
                    </tr>
                    <tr>
                      <td>Service &amp; Filing Fees (40120)</td>
                      <td>Loan Origination</td>
                      <td className="num">{formatPhp(bal('40120'))}</td>
                    </tr>
                    <tr>
                      <td>Fines, Penalties &amp; Surcharges (40130)</td>
                      <td>Delinquency Charges</td>
                      <td className="num">{formatPhp(bal('40130'))}</td>
                    </tr>
                    <tr>
                      <td>Membership Fees (40140)</td>
                      <td>Onboarding</td>
                      <td className="num">{formatPhp(bal('40140'))}</td>
                    </tr>
                    <tr style={{ fontWeight: 600 }}>
                      <th colSpan={2}>Gross Operating Revenues</th>
                      <td className="num">{formatPhp(derived.totalRevenueMinor)}</td>
                    </tr>

                    <tr>
                      <th colSpan={3} style={{ background: 'var(--color-surface-subtle)' }}>OPERATING &amp; FINANCING EXPENSES</th>
                    </tr>
                    <tr>
                      <td>Interest Expense on Deposits — Illustrative (50110)</td>
                      <td>Financing Cost</td>
                      <td className="num">{formatPhp(bal('50110'))}</td>
                    </tr>
                    <tr>
                      <td>Salaries, Wages &amp; Benefits (50210)</td>
                      <td>Administrative</td>
                      <td className="num">{formatPhp(bal('50210'))}</td>
                    </tr>
                    <tr>
                      <td>Office, Utilities &amp; Governance Expenses (50220)</td>
                      <td>Administrative</td>
                      <td className="num">{formatPhp(bal('50220'))}</td>
                    </tr>
                    <tr>
                      <td>Provision for Probable Losses on Loans (50230)</td>
                      <td>CDA APLL Schedule</td>
                      <td className="num">{formatPhp(bal('50230'))}</td>
                    </tr>
                    <tr style={{ fontWeight: 600 }}>
                      <th colSpan={2}>Total Expenses</th>
                      <td className="num">{formatPhp(derived.totalExpenseMinor)}</td>
                    </tr>

                    <tr style={{ fontWeight: 700, background: 'var(--color-primary-subtle)' }}>
                      <th colSpan={2}>NET SURPLUS FOR ALLOCATION (YTD)</th>
                      <td className="num">{formatPhp(derived.currentNetSurplusMinor)}</td>
                    </tr>

                    <tr>
                      <th colSpan={3} style={{ background: 'var(--color-surface-subtle)' }}>ILLUSTRATIVE ALLOCATION OF NET SURPLUS (RA 9520 ART. 86)</th>
                    </tr>
                    <tr>
                      <td>Reserve Fund (Stability &amp; Loss Absorption)</td>
                      <td>{state.settings.statutoryReservePct}% Statutory Min.</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.reserveFundMinor)}</td>
                    </tr>
                    <tr>
                      <td>Cooperative Education &amp; Training Fund (CETF)</td>
                      <td>{state.settings.statutoryCetfPct}% Allocation</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.cetfMinor)}</td>
                    </tr>
                    <tr>
                      <td>Community Development Fund (CDF)</td>
                      <td>{state.settings.statutoryCdfPct}% Statutory Min.</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.cdfMinor)}</td>
                    </tr>
                    <tr>
                      <td>Optional Fund (Land, Building &amp; Contingency)</td>
                      <td>{state.settings.statutoryOptionalPct}% Cap</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.optionalFundMinor)}</td>
                    </tr>
                    <tr>
                      <td>Interest on Share Capital &amp; Patronage Refund</td>
                      <td>Remaining 70%</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.interestAndPatronageMinor)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : null}

            {tab === 'cashflow' ? (
              <div className="table-region" tabIndex={0} role="region" aria-label="Statement of Cash Flows">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Cash Flow Activity</th>
                      <th className="num">Amount (PHP)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Net Cash Provided by / (Used in) Operating &amp; Credit Activities</td>
                      <td className="num">{formatPhp(cashFromOperatingMinor, { signed: true })}</td>
                    </tr>
                    <tr>
                      <td>Net Cash from Investing Activities (Equipment Additions)</td>
                      <td className="num">{formatPhp(cashFromInvestingMinor)}</td>
                    </tr>
                    <tr>
                      <td>Net Cash Provided by Financing Activities (Paid-Up Share Capital Inflows)</td>
                      <td className="num">{formatPhp(cashFromFinancingMinor, { signed: true })}</td>
                    </tr>
                    <tr style={{ fontWeight: 600 }}>
                      <th>Net Increase / (Decrease) in Cash &amp; Cash Equivalents</th>
                      <td className="num">{formatPhp(netChangeInCashMinor, { signed: true })}</td>
                    </tr>
                    <tr>
                      <td>Cash &amp; Cash Equivalents, Beginning of Period (Jan 2, 2026)</td>
                      <td className="num">{formatPhp(openingCashMinor)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>Cash &amp; Cash Equivalents, End of Period ({state.settings.reportingDate})</th>
                      <td className="num">{formatPhp(derived.totalCashMinor)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : null}

            {tab === 'equity' ? (
              <div className="table-region" tabIndex={0} role="region" aria-label="Statement of Changes in Equity">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Equity / Statutory Fund Component</th>
                      <th className="num">Opening Balance</th>
                      <th className="num">YTD Movement / Proposed Alloc.</th>
                      <th className="num">Ending Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Paid-Up Share Capital — Common (30110)</th>
                      <td className="num">{formatPhp(derived.paidUpShareCapitalMinor - cashFromFinancingMinor)}</td>
                      <td className="num">{formatPhp(cashFromFinancingMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(derived.paidUpShareCapitalMinor)}</td>
                    </tr>
                    <tr>
                      <th>Statutory Reserve Fund (30210)</th>
                      <td className="num">{formatPhp(bal('30210'))}</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.reserveFundMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(bal('30210') + derived.statutoryAllocations.reserveFundMinor)}</td>
                    </tr>
                    <tr>
                      <th>Cooperative Education &amp; Training Fund (30220)</th>
                      <td className="num">{formatPhp(bal('30220'))}</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.cetfMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(bal('30220') + derived.statutoryAllocations.cetfMinor)}</td>
                    </tr>
                    <tr>
                      <th>Community Development Fund (30230)</th>
                      <td className="num">{formatPhp(bal('30230'))}</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.cdfMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(bal('30230') + derived.statutoryAllocations.cdfMinor)}</td>
                    </tr>
                    <tr>
                      <th>Optional Fund (30240)</th>
                      <td className="num">{formatPhp(bal('30240'))}</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.optionalFundMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(bal('30240') + derived.statutoryAllocations.optionalFundMinor)}</td>
                    </tr>
                    <tr>
                      <th>Undivided Net Surplus &amp; Member Dividends Pool</th>
                      <td className="num">{formatPhp(derived.priorUndividedSurplusMinor)}</td>
                      <td className="num">{formatPhp(derived.statutoryAllocations.interestAndPatronageMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(derived.priorUndividedSurplusMinor + derived.statutoryAllocations.interestAndPatronageMinor)}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>Total Members’ Equity &amp; Statutory Funds</th>
                      <td className="num">{formatPhp(derived.totalEquityMinor - derived.currentNetSurplusMinor - cashFromFinancingMinor)}</td>
                      <td className="num">{formatPhp(derived.currentNetSurplusMinor + cashFromFinancingMinor, { signed: true })}</td>
                      <td className="num">{formatPhp(derived.totalEquityMinor)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : null}

            {tab === 'notes' ? (
              <div className="stack-md">
                <div className="notice notice--info">
                  <div>
                    <strong>Note 14 — Enhanced PESOS Rating Disclosure (CDA MC 2025-12 &amp; Feb 2026 Advisory):</strong>{' '}
                    Per Section 7 of CDA MC 2025-12, cooperatives engaged in lending must disclose their computed Enhanced PESOS rating in the Notes to Audited Financial Statements, even during the phased transition to the CDA E-CoopHub portal.
                  </div>
                </div>
                <div className="kv-grid kv-grid--2">
                  <div className="kv-item">
                    <span className="kv-label">Illustrative Composite Enhanced PESOS Score</span>
                    <span className="kv-value num">{derived.pesosTotalScore} / 100</span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">Illustrative Adjectival Rating</span>
                    <span className="kv-value">{derived.pesosRatingLabel}</span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">Basis of Presentation</span>
                    <span className="kv-value">Amended PFRF for Cooperatives (CDA MC 2022-25) &amp; Standard COA (CDA MC 2022-24)</span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">Commercial Showcase Caveat</span>
                    <span className="kv-value">SAMPLE — NOT VALID for CDA submission, tax filing, or external audit sign-off.</span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

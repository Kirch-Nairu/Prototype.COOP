import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPercent, formatPhp } from '../domain/money';
import { useCoop } from '../state/coopStore';

export function PortfolioAnalyticsPage() {
  const { state, derived } = useCoop();

  // Group open loans by product
  const openLoans = state.loans.filter((l) => ['active', 'overdue', 'restructured'].includes(l.status));
  const totalOpen = openLoans.reduce((s, l) => s + l.outstandingPrincipalMinor, 0);

  const productMix = state.loanProducts.map((prod) => {
    const matched = openLoans.filter((l) => l.productId === prod.id);
    const principalMinor = matched.reduce((s, l) => s + l.outstandingPrincipalMinor, 0);
    return {
      product: prod,
      count: matched.length,
      principalMinor,
      sharePct: totalOpen > 0 ? (principalMinor / totalOpen) * 100 : 0,
    };
  });

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Credit Risk & CDA Enhanced PESOS"
        title="Portfolio Analytics &amp; Delinquency"
        description="Real-time Portfolio-at-Risk (PAR) indicators, aging buckets with CDA APLL provisioning benchmarks, and illustrative Enhanced PESOS scoring."
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Portfolio risk indicators">
        <div className={`kpi-card ${derived.par1Pct > 10 ? 'kpi-card--overdue' : 'kpi-card--pending'}`}>
          <span className="kpi-label">PAR ≥ 1 Day</span>
          <span className="kpi-value">{formatPercent(derived.par1Pct)}</span>
          <span className="kpi-meta num">{formatPhp(derived.par1Minor)} exposed</span>
        </div>
        <div className={`kpi-card ${derived.par30Pct > 5 ? 'kpi-card--overdue' : 'kpi-card--completed'}`}>
          <span className="kpi-label">PAR &gt; 30 Days</span>
          <span className="kpi-value">{formatPercent(derived.par30Pct)}</span>
          <span className="kpi-meta num">{formatPhp(derived.par30Minor)} exposed (Benchmark ≤ 5%)</span>
        </div>
        <div className={`kpi-card ${derived.par90Pct > 2 ? 'kpi-card--overdue' : 'kpi-card--pending'}`}>
          <span className="kpi-label">PAR &gt; 90 Days</span>
          <span className="kpi-value">{formatPercent(derived.par90Pct)}</span>
          <span className="kpi-meta num">{formatPhp(derived.par90Minor)} severe delinquency</span>
        </div>
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">APLL Provision Coverage</span>
          <span className="kpi-value">{Math.min(999, derived.apllCoverageRatioPct).toFixed(0)}%</span>
          <span className="kpi-meta num">
            Booked {formatPhp(derived.allowanceProbableLossesMinor)} vs. Req {formatPhp(derived.totalRequiredApllMinor)}
          </span>
        </div>
      </section>

      {/* Portfolio Aging & Provisioning Table */}
      <section className="panel" aria-labelledby="aging-table-heading">
        <div className="panel-header">
          <div>
            <h2 id="aging-table-heading" className="panel-title">
              Loan Portfolio Aging &amp; Required APLL Schedule
            </h2>
            <p className="panel-subtitle">
              Provision rates reflect standard Philippine cooperative risk buckets for illustrative management oversight.
            </p>
          </div>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="aging-table-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Aging Bucket</th>
                <th className="num">Loans</th>
                <th className="num">Principal Exposure</th>
                <th className="num">Portfolio Share</th>
                <th className="num">APLL Rate</th>
                <th className="num">Required Allowance</th>
              </tr>
            </thead>
            <tbody>
              {derived.agingBuckets.map((bucket) => (
                <tr key={bucket.key}>
                  <th>{bucket.label}</th>
                  <td data-label="Loans" className="num">{bucket.loanCount}</td>
                  <td data-label="Principal Exposure" className="num">{formatPhp(bucket.principalMinor)}</td>
                  <td data-label="Portfolio Share" className="num">{formatPercent(bucket.portfolioSharePct)}</td>
                  <td data-label="APLL Rate" className="num">{bucket.apllRatePct}%</td>
                  <td data-label="Required Allowance" className="num" style={{ fontWeight: 600 }}>
                    {formatPhp(bucket.requiredProvisionMinor)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th>Total Open Portfolio</th>
                <td className="num">{derived.activeAndPastDueLoanCount}</td>
                <td className="num">{formatPhp(derived.grossLoansReceivableMinor)}</td>
                <td className="num">100.0%</td>
                <td className="num">—</td>
                <td className="num">{formatPhp(derived.totalRequiredApllMinor)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <div className="grid-2">
        {/* Enhanced PESOS Illustrative Scorecard */}
        <section className="panel" aria-labelledby="pesos-heading">
          <div className="panel-header">
            <div>
              <h2 id="pesos-heading" className="panel-title">
                Enhanced PESOS Illustrative Scorecard (CDA MC 2025-12)
              </h2>
              <p className="panel-subtitle">
                Phased implementation per Feb 2026 CDA Advisory; AFS Notes disclosure remains required.
              </p>
            </div>
            <StatusBadge label={`${derived.pesosTotalScore}/100 · ${derived.pesosRatingLabel.split(' ')[0]}`} tone="primary" />
          </div>
          <div className="panel-body stack-sm">
            {derived.pesosDimensions.map((dim) => {
              const pct = Math.round((dim.score / dim.maxScore) * 100);
              return (
                <div
                  key={dim.code}
                  style={{
                    padding: 'var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong>
                      {dim.letter} — {dim.title}
                    </strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <span className="num" style={{ fontWeight: 700 }}>
                        {dim.score} / {dim.maxScore}
                      </span>
                      <StatusBadge
                        label={dim.status === 'completed' ? 'On Target' : dim.status === 'pending' ? 'Monitor' : 'Action Needed'}
                        tone={dim.status}
                      />
                    </span>
                  </div>
                  <div className="bar-track" aria-hidden="true">
                    <div className={`bar-fill bar-fill--${dim.status}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', flexWrap: 'wrap', gap: '4px' }}>
                    <span>
                      {dim.primaryMetricLabel}: <strong className="num">{dim.primaryMetricValue}</strong>
                    </span>
                    <span>{dim.benchmark}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Product Concentration Mix */}
        <section className="panel" aria-labelledby="product-mix-heading">
          <div className="panel-header">
            <h2 id="product-mix-heading" className="panel-title">
              Loan Product Concentration
            </h2>
          </div>
          <div className="panel-body stack-sm">
            {productMix.map((row) => (
              <div
                key={row.product.id}
                style={{
                  padding: 'var(--space-3)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span>
                    <strong className="mono">{row.product.code}</strong> · {row.product.name}
                  </span>
                  <span className="num" style={{ fontWeight: 700 }}>
                    {formatPhp(row.principalMinor)}
                  </span>
                </div>
                <div className="bar-track" aria-hidden="true">
                  <div className="bar-fill" style={{ width: `${Math.min(100, row.sharePct)}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                  <span>{row.count} active/open accounts · {row.product.annualInterestRatePct}% p.a.</span>
                  <span className="num">{formatPercent(row.sharePct)} of gross portfolio</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

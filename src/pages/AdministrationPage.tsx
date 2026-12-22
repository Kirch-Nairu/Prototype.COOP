import { useState } from 'react';
import { Save, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatPhp } from '../domain/money';
import { SIMULATED_ROLES } from '../domain/seedData';
import type { LoanProduct } from '../domain/types';
import { useCoop } from '../state/coopStore';

const RESEARCH_ASSUMPTIONS = [
  {
    ref: 'CDA MC 2024-07',
    title: 'Guidelines Governing Operations of Cooperatives Engaged in Credit Services',
    application:
      'Informs loan evaluation DTI checks, co-maker/collateral documentation, RA 11765 Loan Disclosure Statement summary, and Board-approved credit policy tables.',
    validationNeeded: 'Confirm client cooperative credit manual ceilings, penalty rates, and loan product eligibility rules.',
  },
  {
    ref: 'CDA MC 2022-24',
    title: 'Revised Standard Chart of Accounts for Cooperatives',
    application:
      'Drives 5-digit account numbering (11110 Cash, 11410–11430 Loans Receivable buckets, 11490 APLL, 21110 Savings, 30110 Paid-up Share Capital, 30210–30240 Statutory Funds).',
    validationNeeded: 'Confirm cooperative-specific sub-accounts and external auditor trial balance mapping.',
  },
  {
    ref: 'CDA MC 2022-25',
    title: 'Amended Philippine Financial Reporting Framework for Cooperatives',
    application:
      'Structures Statement of Financial Condition, Statement of Operations with RA 9520 Statutory Funds allocation (10% Reserve, 10% CETF, 3% CDF, 7% Optional), Cash Flows, and Equity.',
    validationNeeded: 'Confirm Cooperative By-Laws statutory fund percentages and fiscal year-end reporting cutoff.',
  },
  {
    ref: 'CDA MC 2025-12 & Feb 2026 Advisory',
    title: 'Enhanced PESOS Financial Performance Standards & Phased Implementation',
    application:
      'Informs the Portfolio Analytics P-E-S-O-S scorecard and Note 14 AFS rating disclosure requirement while noting phased E-CoopHub reporting rollout.',
    validationNeeded: 'Confirm exact Excel Enhanced PESOS Tool scoring weights adopted by client auditor.',
  },
  {
    ref: 'Savings Scope Assumption',
    title: 'Illustrative Deposit-Taking Activities',
    application:
      'Savings and Time Deposit modules are populated for demonstration clarity and clearly marked illustrative.',
    validationNeeded: 'Verify whether client Articles of Cooperation explicitly authorize savings and time deposit mobilization.',
  },
];

export function AdministrationPage() {
  const { state, dispatch } = useCoop();
  const [editingProduct, setEditingProduct] = useState<LoanProduct | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSaveProduct = () => {
    if (!editingProduct) return;
    dispatch({ type: 'UPDATE_LOAN_PRODUCT', payload: editingProduct });
    setSavedNotice(`Updated lending policy for ${editingProduct.name}. New loan applications will apply these rates immediately.`);
    setEditingProduct(null);
  };

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="System Configuration & Governance"
        title="Administration, Lending Policies &amp; Assumptions"
        description="Configure cooperative lending parameters, review simulated role views, and inspect documented regulatory assumptions for client validation."
      />

      <div className="notice notice--pending" role="note">
        <ShieldAlert size={16} aria-hidden="true" />
        <div>
          <strong>Simulated Demonstration Controls:</strong> Role switching adjusts UI perspective for walkthroughs only. It does <strong>not</strong> constitute live authentication, backend RBAC enforcement, or production security controls.
        </div>
      </div>

      {savedNotice ? (
        <div className="notice notice--info" role="status">
          <span>{savedNotice}</span>
        </div>
      ) : null}

      {/* Configurable Lending Policies */}
      <section className="panel" aria-labelledby="lending-policies-heading">
        <div className="panel-header">
          <div>
            <h2 id="lending-policies-heading" className="panel-title">
              Configurable Cooperative Lending Policies
            </h2>
            <p className="panel-subtitle">
              Edits take effect live in the Loan Application Wizard and are recorded in the Audit Trail.
            </p>
          </div>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="lending-policies-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="num">Interest (p.a.)</th>
                <th className="num">Max Term</th>
                <th className="num">Service Fee</th>
                <th className="num">Share Retention</th>
                <th className="num">DTI Cap</th>
                <th className="num">Loan Ceiling</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.loanProducts.map((prod) => (
                <tr key={prod.id}>
                  <th>
                    <div className="mono">{prod.code}</div>
                    <div style={{ fontWeight: 400, fontSize: 'var(--text-xs)' }}>{prod.name}</div>
                  </th>
                  <td data-label="Interest (p.a.)" className="num">{prod.annualInterestRatePct}%</td>
                  <td data-label="Max Term" className="num">{prod.maxTermMonths} mos</td>
                  <td data-label="Service Fee" className="num">{prod.serviceFeePct}%</td>
                  <td data-label="Share Retention" className="num">{prod.shareRetentionPct}%</td>
                  <td data-label="DTI Cap" className="num">{prod.maxDebtToIncomePct}%</td>
                  <td data-label="Loan Ceiling" className="num">{formatPhp(prod.maxAmountMinor)}</td>
                  <td data-label="Actions" className="text-right">
                    <button type="button" className="btn btn-sm" onClick={() => setEditingProduct({ ...prod })}>
                      Edit Policy
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {editingProduct ? (
          <div className="panel-footer" style={{ display: 'block' }}>
            <div className="stack-md">
              <h3 className="panel-title">Editing Policy: {editingProduct.name} ({editingProduct.code})</h3>
              <div className="form-grid form-grid--3">
                <div className="field">
                  <label className="field-label" htmlFor="pol-rate">Annual Interest Rate (%)</label>
                  <input
                    id="pol-rate"
                    type="number"
                    step="0.5"
                    min="1"
                    max="36"
                    className="input num"
                    value={editingProduct.annualInterestRatePct}
                    onChange={(e) => setEditingProduct({ ...editingProduct, annualInterestRatePct: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pol-service">Service Fee (%)</label>
                  <input
                    id="pol-service"
                    type="number"
                    step="0.25"
                    min="0"
                    max="10"
                    className="input num"
                    value={editingProduct.serviceFeePct}
                    onChange={(e) => setEditingProduct({ ...editingProduct, serviceFeePct: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pol-dti">Max Debt-to-Income Cap (%)</label>
                  <input
                    id="pol-dti"
                    type="number"
                    step="1"
                    min="20"
                    max="70"
                    className="input num"
                    value={editingProduct.maxDebtToIncomePct}
                    onChange={(e) => setEditingProduct({ ...editingProduct, maxDebtToIncomePct: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveProduct}>
                  <Save size={14} aria-hidden="true" />
                  <span>Save Policy Changes</span>
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setEditingProduct(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Simulated Role Directory */}
      <section className="panel" aria-labelledby="simulated-roles-heading">
        <div className="panel-header">
          <h2 id="simulated-roles-heading" className="panel-title">
            Simulated Cooperative Role Perspectives
          </h2>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="simulated-roles-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Demo Persona</th>
                <th>Department</th>
                <th>Primary Operational Focus</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {SIMULATED_ROLES.map((role) => (
                <tr key={role.id}>
                  <th>{role.label}</th>
                  <td data-label="Demo Persona">{role.actorName}</td>
                  <td data-label="Department">{role.department}</td>
                  <td data-label="Primary Focus">{role.description}</td>
                  <td data-label="Active">
                    {state.activeRole === role.id ? (
                      <StatusBadge label="Active View" tone="completed" />
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => dispatch({ type: 'SET_ROLE', role: role.id })}
                      >
                        Switch View
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Documented Research Assumptions Register */}
      <section className="panel" aria-labelledby="assumptions-heading">
        <div className="panel-header">
          <div>
            <h2 id="assumptions-heading" className="panel-title">
              Research-Informed Regulatory &amp; Domain Assumptions (For Client Validation)
            </h2>
            <p className="panel-subtitle">
              These references inform the showcase architecture and do not assert formal regulatory compliance.
            </p>
          </div>
        </div>
        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="assumptions-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Scope &amp; Application in Prototype</th>
                <th>Client Discovery Item to Confirm</th>
              </tr>
            </thead>
            <tbody>
              {RESEARCH_ASSUMPTIONS.map((item) => (
                <tr key={item.ref}>
                  <th>
                    <div>{item.ref}</div>
                    <div className="text-secondary" style={{ fontWeight: 400, fontSize: 'var(--text-xs)' }}>
                      {item.title}
                    </div>
                  </th>
                  <td data-label="Application">{item.application}</td>
                  <td data-label="Validation Needed">{item.validationNeeded}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

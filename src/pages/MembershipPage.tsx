import { useMemo, useState } from 'react';
import { Eye, Search, UserPlus } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { MemberRegistrationWizard } from '../components/wizards/MemberRegistrationWizard';
import { formatPhp } from '../domain/money';
import type { Member, MemberStatus, MembershipType } from '../domain/types';
import { useCoop } from '../state/coopStore';

export function MembershipPage() {
  const { state } = useCoop();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | MembershipType>('all');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (typeFilter !== 'all' && m.membershipType !== typeFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberNo.toLowerCase().includes(q) ||
        m.occupation.toLowerCase().includes(q) ||
        m.address.toLowerCase().includes(q)
      );
    });
  }, [state.members, search, statusFilter, typeFilter]);

  const activeCount = state.members.filter((m) => m.status === 'active').length;
  const delinquentCount = state.members.filter((m) => m.status === 'delinquent').length;
  const probationaryCount = state.members.filter((m) => m.status === 'probationary').length;

  const memberLoans = selectedMember
    ? state.loans.filter((l) => l.memberId === selectedMember.id)
    : [];

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Member Registry & KYC"
        title="Membership Management"
        description="Manage member onboarding, KYC supporting documents, PMES compliance, and live equity/credit standing."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setWizardOpen(true)}>
            <UserPlus size={15} aria-hidden="true" />
            <span>Register New Member</span>
          </button>
        }
      />

      <section className="kpi-grid kpi-grid--four" aria-label="Membership summary metrics">
        <div className="kpi-card">
          <span className="kpi-label">Total Members</span>
          <span className="kpi-value">{state.members.length}</span>
          <span className="kpi-meta">Regular &amp; Associate roster</span>
        </div>
        <div className="kpi-card kpi-card--completed">
          <span className="kpi-label">Active in Good Standing</span>
          <span className="kpi-value">{activeCount}</span>
          <span className="kpi-meta">Eligible for full credit products</span>
        </div>
        <div className="kpi-card kpi-card--pending">
          <span className="kpi-label">Probationary / Pending</span>
          <span className="kpi-value">{probationaryCount}</span>
          <span className="kpi-meta">Under review or associate tier</span>
        </div>
        <div className="kpi-card kpi-card--overdue">
          <span className="kpi-label">Delinquent Watch</span>
          <span className="kpi-value">{delinquentCount}</span>
          <span className="kpi-meta">Members with past-due exposure</span>
        </div>
      </section>

      <section className="panel" aria-labelledby="member-directory-heading">
        <div className="panel-header">
          <h2 id="member-directory-heading" className="panel-title">
            Cooperative Member Directory ({filtered.length})
          </h2>
        </div>

        <div className="panel-body" style={{ paddingBottom: 0 }}>
          <div className="toolbar">
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  className="input"
                  aria-label="Search members by name, ID, occupation, or barangay"
                  placeholder="Search member name, ID, or barangay..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter by membership status"
                className="select"
                style={{ width: 'auto', minWidth: '150px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | MemberStatus)}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="probationary">Probationary</option>
                <option value="delinquent">Delinquent</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                aria-label="Filter by membership classification"
                className="select"
                style={{ width: 'auto', minWidth: '150px' }}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | MembershipType)}
              >
                <option value="all">All Types</option>
                <option value="regular">Regular</option>
                <option value="associate">Associate</option>
              </select>
            </div>
          </div>
        </div>

        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="member-directory-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Type</th>
                <th>Occupation</th>
                <th className="num">Paid-Up Shares</th>
                <th className="num">Savings (Illus.)</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <strong>No matching members found.</strong>
                      <span>Adjust search criteria or clear active filters.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id}>
                    <th>
                      <div>{m.fullName}</div>
                      <div className="mono text-secondary" style={{ fontWeight: 400 }}>
                        {m.memberNo} · Joined {m.joinedDate}
                      </div>
                    </th>
                    <td data-label="Type" style={{ textTransform: 'capitalize' }}>
                      {m.membershipType}
                    </td>
                    <td data-label="Occupation">
                      <div>{m.occupation}</div>
                      <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                        {m.employerOrBusiness}
                      </div>
                    </td>
                    <td data-label="Paid-Up Shares" className="num">
                      {formatPhp(m.paidUpShareCapitalMinor)}
                    </td>
                    <td data-label="Savings (Illus.)" className="num">
                      {formatPhp(m.savingsBalanceMinor + m.timeDepositBalanceMinor)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge label={m.status} />
                    </td>
                    <td data-label="Actions" className="text-right">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setSelectedMember(m)}
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>Inspect Profile</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Member Dossier Slide-Over Drawer */}
      <AppDialog
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.fullName ?? 'Member Dossier'}
        subtitle={selectedMember ? `${selectedMember.memberNo} · ${selectedMember.membershipType.toUpperCase()} MEMBER` : undefined}
        variant="drawer-right"
      >
        {selectedMember ? (
          <div className="stack-md">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <StatusBadge label={selectedMember.status} />
              <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                PMES: {selectedMember.pmesCompleted ? 'Completed' : 'Pending'} · Joined {selectedMember.joinedDate}
              </span>
            </div>

            <div className="kv-grid kv-grid--2">
              <div className="kv-item">
                <span className="kv-label">Paid-Up / Subscribed Shares</span>
                <span className="kv-value num">
                  {formatPhp(selectedMember.paidUpShareCapitalMinor)} / {formatPhp(selectedMember.subscribedShareCapitalMinor)}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Illustrative Deposits</span>
                <span className="kv-value num">
                  {formatPhp(selectedMember.savingsBalanceMinor + selectedMember.timeDepositBalanceMinor)}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Monthly Gross Income</span>
                <span className="kv-value num">{formatPhp(selectedMember.monthlyIncomeMinor)}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">TIN &amp; Civil Status</span>
                <span className="kv-value">
                  {selectedMember.tin} · {selectedMember.civilStatus}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Mobile &amp; Email</span>
                <span className="kv-value">
                  {selectedMember.mobile} · {selectedMember.email}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Designated Beneficiary</span>
                <span className="kv-value">
                  {selectedMember.beneficiaryName} ({selectedMember.beneficiaryRelation})
                </span>
              </div>
              <div className="kv-item" style={{ gridColumn: '1 / -1' }}>
                <span className="kv-label">Address</span>
                <span className="kv-value">{selectedMember.address}</span>
              </div>
            </div>

            <div>
              <h2 className="panel-title" style={{ marginBottom: 'var(--space-2)' }}>
                KYC &amp; Supporting Documents ({selectedMember.documents.length})
              </h2>
              <div className="stack-sm">
                {selectedMember.documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{doc.type}</div>
                      <div className="mono text-secondary">
                        {doc.referenceNo} · {doc.uploadedDate}
                      </div>
                    </div>
                    <StatusBadge label={doc.status} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="panel-title" style={{ marginBottom: 'var(--space-2)' }}>
                Member Loan History ({memberLoans.length})
              </h2>
              {memberLoans.length === 0 ? (
                <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                  No loan accounts on record for this member.
                </p>
              ) : (
                <div className="stack-sm">
                  {memberLoans.map((ln) => (
                    <div
                      key={ln.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        padding: 'var(--space-2) var(--space-3)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div>
                        <div className="mono" style={{ fontWeight: 600 }}>{ln.loanNo}</div>
                        <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
                          Principal: {formatPhp(ln.principalMinor)} · Balance: {formatPhp(ln.outstandingPrincipalMinor)}
                        </div>
                      </div>
                      <StatusBadge label={ln.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </AppDialog>

      <MemberRegistrationWizard open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
}

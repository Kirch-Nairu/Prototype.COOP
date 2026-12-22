import { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { AppDialog } from '../components/ui/Dialog';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import type { AuditRecord } from '../domain/types';
import { useCoop } from '../state/coopStore';

export function AuditPage() {
  const { state } = useCoop();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [selectedRecord, setSelectedRecord] = useState<AuditRecord | null>(null);

  const modules = useMemo(
    () => Array.from(new Set(state.auditLogs.map((a) => a.module))).sort(),
    [state.auditLogs],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.auditLogs.filter((rec) => {
      if (moduleFilter !== 'all' && rec.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        rec.action.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.referenceNo.toLowerCase().includes(q) ||
        rec.actor.toLowerCase().includes(q)
      );
    });
  }, [state.auditLogs, search, moduleFilter]);

  return (
    <div className="stack-md">
      <PageHeader
        eyebrow="Audit & Supervisory Committee"
        title="Audit Trail &amp; Change Records"
        description="Chronological operational log capturing every simulated transaction, approval, journal posting, reversal, and policy change performed in this session."
      />

      <section className="panel" aria-labelledby="audit-log-heading">
        <div className="panel-header">
          <h2 id="audit-log-heading" className="panel-title">
            Activity &amp; Transaction Reference Log ({filtered.length})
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
                  aria-label="Search audit events by reference, actor, or summary"
                  placeholder="Search reference no., action, or actor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter audit logs by module"
                className="select"
                style={{ width: 'auto', minWidth: '160px' }}
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
              >
                <option value="all">All Modules</option>
                {modules.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="table-region table-region--adaptive" tabIndex={0} role="region" aria-labelledby="audit-log-heading">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Module</th>
                <th>Action &amp; Summary</th>
                <th>Reference</th>
                <th>Actor (Simulated)</th>
                <th className="text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rec) => (
                <tr key={rec.id}>
                  <th className="mono">{rec.timestamp}</th>
                  <td data-label="Module">
                    <StatusBadge label={rec.module} tone="primary" />
                  </td>
                  <td data-label="Action & Summary">
                    <div style={{ fontWeight: 600 }}>{rec.action}</div>
                    <div className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>{rec.summary}</div>
                  </td>
                  <td data-label="Reference" className="mono">{rec.referenceNo}</td>
                  <td data-label="Actor">{rec.actor}</td>
                  <td data-label="Actions" className="text-right">
                    <button type="button" className="btn btn-sm" onClick={() => setSelectedRecord(rec)}>
                      <Eye size={14} aria-hidden="true" />
                      <span>Diff</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AppDialog
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={selectedRecord ? `Audit Record — ${selectedRecord.referenceNo}` : 'Audit Record'}
        subtitle={selectedRecord ? `${selectedRecord.timestamp} · ${selectedRecord.module}` : undefined}
        variant="drawer-right"
      >
        {selectedRecord ? (
          <div className="stack-md">
            <div className="kv-grid kv-grid--2">
              <div className="kv-item">
                <span className="kv-label">Event Action</span>
                <span className="kv-value">{selectedRecord.action}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Simulated Actor &amp; Role</span>
                <span className="kv-value">
                  {selectedRecord.actor} ({selectedRecord.simulatedRole})
                </span>
              </div>
              <div className="kv-item" style={{ gridColumn: '1 / -1' }}>
                <span className="kv-label">Summary</span>
                <span className="kv-value">{selectedRecord.summary}</span>
              </div>
            </div>

            {selectedRecord.beforeSnapshot ? (
              <div className="panel">
                <div className="panel-header">
                  <span className="panel-title">Before State (Illustrative)</span>
                </div>
                <div className="panel-body">
                  <div className="kv-grid kv-grid--2">
                    {Object.entries(selectedRecord.beforeSnapshot).map(([k, v]) => (
                      <div key={k} className="kv-item">
                        <span className="kv-label">{k}</span>
                        <span className="kv-value mono">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {selectedRecord.afterSnapshot ? (
              <div className="panel">
                <div className="panel-header">
                  <span className="panel-title">After State (Illustrative)</span>
                </div>
                <div className="panel-body">
                  <div className="kv-grid kv-grid--2">
                    {Object.entries(selectedRecord.afterSnapshot).map(([k, v]) => (
                      <div key={k} className="kv-item">
                        <span className="kv-label">{k}</span>
                        <span className="kv-value mono">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </AppDialog>
    </div>
  );
}

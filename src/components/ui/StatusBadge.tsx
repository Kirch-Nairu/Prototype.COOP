import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  MinusCircle,
  RefreshCw,
} from 'lucide-react';

export type BadgeTone = 'completed' | 'pending' | 'overdue' | 'neutral' | 'primary';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'completed' },
  approved: { label: 'Approved', tone: 'completed' },
  completed: { label: 'Completed', tone: 'completed' },
  posted: { label: 'Posted', tone: 'completed' },
  settled: { label: 'Settled', tone: 'completed' },
  verified: { label: 'Verified', tone: 'completed' },
  paid: { label: 'Paid', tone: 'completed' },
  balanced: { label: 'Balanced', tone: 'completed' },
  cleared: { label: 'Cleared', tone: 'completed' },

  pending: { label: 'Pending', tone: 'pending' },
  applied: { label: 'Applied', tone: 'pending' },
  evaluation: { label: 'Credit Evaluation', tone: 'pending' },
  probationary: { label: 'Probationary', tone: 'pending' },
  restructured: { label: 'Restructured', tone: 'pending' },
  partial: { label: 'Partial', tone: 'pending' },
  outstanding: { label: 'Outstanding', tone: 'pending' },

  overdue: { label: 'Overdue', tone: 'overdue' },
  delinquent: { label: 'Delinquent', tone: 'overdue' },
  rejected: { label: 'Rejected', tone: 'overdue' },
  written_off: { label: 'Written Off', tone: 'overdue' },
  expired: { label: 'Expired', tone: 'overdue' },
  unbalanced: { label: 'Unbalanced', tone: 'overdue' },

  draft: { label: 'Draft', tone: 'neutral' },
  closed: { label: 'Closed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  reversed: { label: 'Reversed', tone: 'neutral' },
  upcoming: { label: 'Upcoming', tone: 'neutral' },
};

function resolveStatusMeta(status: string): { label: string; tone: BadgeTone } {
  const key = status.toLowerCase().trim();
  return STATUS_MAP[key] ?? { label: status, tone: 'neutral' };
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const resolved = tone ? { label, tone } : resolveStatusMeta(label);
  const Icon =
    resolved.tone === 'completed'
      ? CheckCircle2
      : resolved.tone === 'pending'
        ? Clock
        : resolved.tone === 'overdue'
          ? AlertCircle
          : resolved.tone === 'primary'
            ? RefreshCw
            : resolved.label === 'Draft'
              ? FileText
              : MinusCircle;

  return (
    <span className={`badge badge--${resolved.tone}`}>
      <Icon size={12} aria-hidden="true" />
      <span>{resolved.label}</span>
    </span>
  );
}

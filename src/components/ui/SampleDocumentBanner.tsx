import { FileWarning } from 'lucide-react';

interface SampleDocumentBannerProps {
  documentTitle: string;
  referenceNo?: string;
}

export function SampleDocumentBanner({ documentTitle, referenceNo }: SampleDocumentBannerProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-2)',
        paddingBottom: 'var(--space-3)',
        marginBottom: 'var(--space-3)',
        borderBottom: '1px solid var(--color-border)',
      }}
    >
      <div>
        <div style={{ fontSize: 'var(--text-md)', fontWeight: 700, color: 'var(--color-primary)' }}>
          {documentTitle}
        </div>
        {referenceNo ? (
          <div className="mono text-secondary">Ref: {referenceNo}</div>
        ) : null}
      </div>
      <span className="sample-stamp" aria-label="Sample document — not valid for official use">
        <FileWarning size={14} aria-hidden="true" />
        <span>SAMPLE — NOT VALID</span>
      </span>
    </div>
  );
}

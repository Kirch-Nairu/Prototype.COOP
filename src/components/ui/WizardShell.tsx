import React, { useState } from 'react';
import { AlertCircle, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppDialog } from './Dialog';

export interface WizardStepDef {
  id: string;
  label: string;
  shortLabel?: string;
}

interface WizardShellProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  steps: WizardStepDef[];
  currentStep: number;
  onStepChange: (nextStep: number) => void;
  canProceed?: boolean;
  validationError?: string | null;
  isDirty?: boolean;
  isComplete?: boolean;
  isSubmitting?: boolean;
  submitLabel?: string;
  onValidateAndNext: () => void;
  onSubmit: () => void;
  extraFooterLeft?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Progressive multi-step operational wizard container.
 * Features desktop horizontal steps, compact mobile progress header,
 * unsaved-progress cancel guard, and duplicate-submit protection.
 */
export function WizardShell({
  open,
  onClose,
  title,
  subtitle,
  steps,
  currentStep,
  onStepChange,
  validationError,
  isDirty = false,
  isComplete = false,
  isSubmitting = false,
  submitLabel = 'Confirm & Post',
  onValidateAndNext,
  onSubmit,
  extraFooterLeft,
  children,
}: WizardShellProps) {
  const [confirmCancel, setConfirmCancel] = useState(false);

  const isLastInteractiveStep = currentStep === steps.length - 2;
  const isConfirmationStep = currentStep === steps.length - 1 || isComplete;
  const activeStepDef = steps[currentStep] ?? steps[0]!;
  const progressPct = Math.round(((currentStep + 1) / steps.length) * 100);

  const handleAttemptClose = () => {
    if (isDirty && !isConfirmationStep) {
      setConfirmCancel(true);
    } else {
      setConfirmCancel(false);
      onClose();
    }
  };

  const handleConfirmDiscard = () => {
    setConfirmCancel(false);
    onClose();
  };

  const footer = isConfirmationStep ? (
    <>
      <span className="text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
        Simulated operational posting complete — reconciled to demo ledger.
      </span>
      <button type="button" className="btn btn-primary" onClick={onClose}>
        Done &amp; Return
      </button>
    </>
  ) : confirmCancel ? (
    <>
      <div className="field-error" role="alert" id="wizard-cancel-prompt">
        <AlertCircle size={14} aria-hidden="true" />
        <span>Discard entered wizard data?</span>
      </div>
      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-danger btn-sm" onClick={handleConfirmDiscard}>
          Discard Progress
        </button>
        <button
          type="button"
          className="btn btn-sm"
          aria-describedby="wizard-cancel-prompt"
          onClick={() => setConfirmCancel(false)}
          autoFocus
        >
          Keep Editing
        </button>
      </div>
    </>
  ) : (
    <>
      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-ghost" onClick={handleAttemptClose}>
          Cancel
        </button>
        {extraFooterLeft}
      </div>
      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
        {currentStep > 0 ? (
          <button
            type="button"
            className="btn"
            onClick={() => onStepChange(currentStep - 1)}
            disabled={isSubmitting}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span>Previous</span>
          </button>
        ) : null}
        {isLastInteractiveStep ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSubmit}
            disabled={isSubmitting}
          >
            <span>{isSubmitting ? 'Posting…' : submitLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onValidateAndNext}
            disabled={isSubmitting}
          >
            <span>Continue</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  );

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      variant="wide"
      dismissOnBackdrop={!isDirty || isConfirmationStep}
      guardClose={isDirty && !isConfirmationStep}
      onAttemptClose={handleAttemptClose}
      footer={footer}
    >
      <div style={{ margin: 'calc(var(--space-4) * -1) calc(var(--space-4) * -1) var(--space-4)' }}>
        <nav aria-label={`${title} steps`} className="wizard-stepper-desktop">
          {steps.map((step, idx) => {
            const isCurrent = idx === currentStep;
            const isDone = idx < currentStep || isConfirmationStep;
            const clickable = !isConfirmationStep && idx < currentStep;
            return (
              <button
                key={step.id}
                type="button"
                className={`wizard-step-item ${isDone && !isCurrent ? 'wizard-step-item--done' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                disabled={!clickable}
                onClick={() => clickable && onStepChange(idx)}
              >
                <span className="wizard-step-index">
                  {isDone && !isCurrent ? <Check size={12} aria-hidden="true" /> : idx + 1}
                </span>
                <span>{step.shortLabel ?? step.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="wizard-stepper-mobile" aria-live="polite">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-primary)' }}>
              Step {currentStep + 1} of {steps.length} — {activeStepDef.label}
            </span>
            <span className="num text-secondary" style={{ fontSize: 'var(--text-xs)' }}>
              {progressPct}%
            </span>
          </div>
          <div className="wizard-progress-track" aria-hidden="true">
            <div className="wizard-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      {validationError ? (
        <div className="notice notice--overdue" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
          <AlertCircle size={16} aria-hidden="true" />
          <div>{validationError}</div>
        </div>
      ) : null}

      <div className="stack-md">{children}</div>
    </AppDialog>
  );
}

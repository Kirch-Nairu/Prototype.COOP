import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: 'modal' | 'wide' | 'drawer-right' | 'drawer-left';
  dismissOnBackdrop?: boolean;
  guardClose?: boolean;
  onAttemptClose?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Accessible top-layer overlay built on native HTML <dialog> + showModal().
 * Omits redundant role="dialog"/aria-modal and uses pointer-bounds fallback when closedBy is unavailable.
 */
export function AppDialog({
  open,
  onClose,
  title,
  subtitle,
  variant = 'modal',
  dismissOnBackdrop = true,
  guardClose = false,
  onAttemptClose,
  footer,
  children,
}: AppDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const handleRequestClose = () => {
    if (guardClose && onAttemptClose) {
      onAttemptClose();
    } else {
      onClose();
    }
  };

  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    handleRequestClose();
  };

  const isPointerOutside = (event: React.PointerEvent<HTMLDialogElement>) => {
    const el = dialogRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    pressedOutsideRef.current = dismissOnBackdrop && isPointerOutside(event);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDialogElement>) => {
    if (pressedOutsideRef.current && dismissOnBackdrop && isPointerOutside(event)) {
      handleRequestClose();
    }
    pressedOutsideRef.current = false;
  };

  const variantClass =
    variant === 'wide'
      ? 'app-dialog app-dialog--wide'
      : variant === 'drawer-right'
        ? 'app-dialog app-drawer'
        : variant === 'drawer-left'
          ? 'app-dialog app-drawer app-drawer--left'
          : 'app-dialog';

  return (
    <dialog
      ref={dialogRef}
      className={variantClass}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: guardClose ? 'none' : dismissOnBackdrop ? 'any' : 'closerequest' } as Record<string, string>)}
    >
      {open ? (
        <>
          <div className="dialog-header">
            <div>
              <h1 id={titleId} className="dialog-title">
                {title}
              </h1>
              {subtitle ? <p className="dialog-subtitle">{subtitle}</p> : null}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={`Close ${title}`}
              onClick={handleRequestClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="dialog-body">{children}</div>
          {footer ? <div className="dialog-footer">{footer}</div> : null}
        </>
      ) : null}
    </dialog>
  );
}

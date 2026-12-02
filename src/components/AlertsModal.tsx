import { type MouseEvent, useEffect, useRef } from 'react';
import { css } from 'styled-system/css';
import { Stack } from 'styled-system/jsx';

import { copy } from '../data/fixtures';

export interface AlertsModalProps {
  onClose: () => void;
}

const closeButtonClass = css({
  alignSelf: 'flex-start',
  bg: 'surface.base',
  borderColor: 'border.primary',
  borderRadius: 'md',
  borderStyle: 'solid',
  borderWidth: 'xs',
  color: 'text.primary',
  cursor: 'pointer',
  minH: '10',
  px: '4',
  py: '2',
  textStyle: 't_small_b',
  _hover: { bg: 'surface.subtle' },
  _focusVisible: {
    outlineColor: 'focus.default',
    outlineOffset: '0.125rem',
    outlineStyle: 'solid',
    outlineWidth: '0.125rem',
  },
});

const checkboxClass = css({
  accentColor: 'graphics.brand',
  h: '5',
  w: '5',
  _focusVisible: {
    outlineColor: 'focus.default',
    outlineOffset: '0.125rem',
    outlineStyle: 'solid',
    outlineWidth: '0.125rem',
  },
});

const labelClass = css({
  alignItems: 'center',
  color: 'text.primary',
  cursor: 'pointer',
  display: 'flex',
  gap: '3',
  textStyle: 't_medium',
});

export function AlertsModal({ onClose }: AlertsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const heatChangesRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    heatChangesRef.current?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="alerts-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        } else if (event.key === 'Tab') {
          const first = heatChangesRef.current;
          const last = closeButtonRef.current;
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }
      }}
      className={css({
        bg: 'surface.elevated',
        borderColor: 'border.secondary',
        borderRadius: 'lg',
        borderStyle: 'solid',
        borderWidth: 'xs',
        color: 'text.primary',
        m: 'auto',
        maxH: 'calc(100dvh - 2rem)',
        maxW: '24rem',
        overflowY: 'auto',
        p: '6',
        w: 'calc(100% - 2rem)',
        _backdrop: { bg: 'surface.scrim' },
      })}
    >
      <Stack gap="4">
        <h2 id="alerts-title" className={css({ color: 'text.primary', textStyle: 'h_small' })}>
          {copy.alertTitle}
        </h2>
        <Stack gap="3">
          <label className={labelClass}>
            <input ref={heatChangesRef} type="checkbox" className={checkboxClass} />
            {copy.heatChanges}
          </label>
          <label className={labelClass}>
            <input type="checkbox" className={checkboxClass} />
            {copy.medalCeremonies}
          </label>
        </Stack>
        <button ref={closeButtonRef} type="button" className={closeButtonClass} onClick={onClose}>
          {copy.close}
        </button>
      </Stack>
    </dialog>
  );
}

AlertsModal.displayName = 'AlertsModal';

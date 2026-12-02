import { useEffect, useRef, useState } from 'react';
import { css } from 'styled-system/css';
import { Flex, Stack } from 'styled-system/jsx';

import { copy } from '../data/fixtures';

const focusRing = {
  _focusVisible: {
    outlineColor: 'focus.default',
    outlineOffset: '0.125rem',
    outlineStyle: 'solid',
    outlineWidth: '0.125rem',
  },
} as const;

const iconButtonClass = css({
  alignItems: 'center',
  bg: 'surface.base',
  borderColor: 'border.primary',
  borderRadius: 'full',
  borderStyle: 'solid',
  borderWidth: 'xs',
  color: 'graphics.primary_text',
  cursor: 'pointer',
  display: 'inline-flex',
  h: '10',
  justifyContent: 'center',
  w: '10',
  _hover: { bg: 'surface.subtle' },
  ...focusRing,
});

const manageAlertsClass = css({
  bg: 'surface.brand',
  borderColor: 'border.brand',
  borderRadius: 'md',
  borderStyle: 'solid',
  borderWidth: 'xs',
  color: 'text.on_brand',
  cursor: 'pointer',
  minH: '10',
  px: '4',
  py: '2',
  textStyle: 't_small_b',
  _hover: { bg: 'action.brand_hover' },
  ...focusRing,
});

export interface SiteHeaderProps {
  onManageAlerts: () => void;
}

export function SiteHeader({ onManageAlerts }: SiteHeaderProps) {
  const [isStarFilled, setIsStarFilled] = useState(false);
  const [hasCopiedLink, setHasCopiedLink] = useState(false);
  const [toastVersion, setToastVersion] = useState(0);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const handleShare = () => {
    if (toastTimeoutRef.current !== null) clearTimeout(toastTimeoutRef.current);
    setToastVersion((current) => current + 1);
    setHasCopiedLink(true);
    toastTimeoutRef.current = setTimeout(() => {
      setHasCopiedLink(false);
      toastTimeoutRef.current = null;
    }, 3000);
  };

  return (
    <header>
      <Flex
        direction={{ base: 'column', md: 'row' }}
        align={{ base: 'stretch', md: 'center' }}
        justify="space-between"
        gap="4"
      >
        <Stack gap="3">
          <div
            className={css({
              bg: '#063a5a',
              color: '#ffffff',
              borderRadius: 'lg',
              maxW: '20rem',
              p: '3',
              w: 'full',
            })}
          >
            <p className={css({ textStyle: 'h_large' })}>{copy.sport}</p>
            <p className={css({ textStyle: 't_small' })}>{copy.course}</p>
          </div>
          <h1 className={css({ color: 'text.primary', textStyle: 'h_large' })}>{copy.heading}</h1>
          <p className={css({ color: 'text.primary', textStyle: 't_medium' })}>{copy.event}</p>
          <p className={css({ color: 'text.secondary', textStyle: 't_small' })}>{copy.date}</p>
        </Stack>
        <Flex gap="2" wrap="wrap">
          <button
            type="button"
            aria-label="Follow event"
            aria-pressed={isStarFilled}
            className={iconButtonClass}
            onClick={() => setIsStarFilled((current) => !current)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className={css({ h: '5', w: '5' })}>
              <path
                d="M12 2.6l2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 16.8 6.5 19.6l1.2-6.2L3.1 9.1l6.2-.8L12 2.6z"
                fill={isStarFilled ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Share event"
            className={iconButtonClass}
            onClick={handleShare}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className={css({ h: '5', w: '5' })}>
              <circle cx="6" cy="12" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="17" cy="6" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="17" cy="18" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M8 11.1l7-3.6M8 12.9l7 3.6" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            className={manageAlertsClass}
            onClick={onManageAlerts}
          >
            {copy.manageAlerts}
          </button>
        </Flex>
      </Flex>
      <div
        role="status"
        aria-atomic="true"
        className={css({
          bottom: '4',
          maxW: 'calc(100vw - 2rem)',
          pointerEvents: 'none',
          position: 'fixed',
          right: '4',
          zIndex: '20',
        })}
      >
        {hasCopiedLink && (
          <p
            key={toastVersion}
            className={css({
              alignItems: 'center',
              animation: 'toast-enter 320ms cubic-bezier(0.16, 1, 0.3, 1) both',
              bg: 'surface.base',
              borderColor: 'border.selected',
              borderRadius: 'lg',
              borderStyle: 'solid',
              borderWidth: 'sm',
              boxShadow: '0 0.75rem 2rem rgba(22, 25, 35, 0.24)',
              color: 'text.primary',
              display: 'flex',
              fontWeight: '700',
              gap: '3',
              p: '4',
              textStyle: 't_medium',
              _motionReduce: { animation: 'none' },
            })}
          >
            <span
              aria-hidden="true"
              className={css({
                alignItems: 'center',
                bg: 'surface.brand',
                borderRadius: 'full',
                color: 'text.on_brand',
                display: 'inline-flex',
                flexShrink: '0',
                h: '8',
                justifyContent: 'center',
                w: '8',
              })}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className={css({ h: '5', w: '5' })}>
                <path
                  d="m6 12 4 4 8-8"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
              </svg>
            </span>
            <span className={css({ minW: '0', overflowWrap: 'anywhere' })}>{copy.linkCopied}</span>
          </p>
        )}
      </div>
    </header>
  );
}

SiteHeader.displayName = 'SiteHeader';

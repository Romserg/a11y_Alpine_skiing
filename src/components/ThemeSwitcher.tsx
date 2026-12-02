import { useLayoutEffect, useState } from 'react';
import { css } from 'styled-system/css';

import { copy } from '../data/fixtures';

type Theme = 'light' | 'dark';

const storageKey = 'championship-day-theme';

const iconClass = css({
  alignItems: 'center',
  color: 'text.secondary',
  display: 'inline-flex',
  h: '8',
  justifyContent: 'center',
  position: 'relative',
  w: '8',
  '&[data-active=true]': { color: 'text.selected' },
});

function readTheme(): Theme {
  try {
    const savedTheme = localStorage.getItem(storageKey);
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    if (savedTheme !== null)
      console.warn('Ignoring unsupported saved theme preference.', savedTheme);
    return 'light';
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== 'SecurityError') throw error;
    console.warn('Cannot read the saved theme preference. Using light theme.', error);
    return 'light';
  }
}

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [storageError, setStorageError] = useState(false);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const handleToggle = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    try {
      localStorage.setItem(storageKey, nextTheme);
      setStorageError(false);
    } catch (error) {
      if (
        !(error instanceof DOMException) ||
        (error.name !== 'SecurityError' && error.name !== 'QuotaExceededError')
      ) {
        throw error;
      }
      console.warn('Cannot save the theme preference.', error);
      setStorageError(true);
    }
  };

  return (
    <div className={css({ maxW: 'full' })}>
      <button
        type="button"
        role="switch"
        aria-label={copy.themeToggle}
        aria-checked={theme === 'dark'}
        title={`${copy.theme}: ${theme === 'dark' ? copy.darkTheme : copy.lightTheme}`}
        onClick={handleToggle}
        className={css({
          alignItems: 'center',
          bg: 'surface.base_alt',
          borderColor: 'border.primary',
          borderRadius: 'full',
          borderStyle: 'solid',
          borderWidth: 'xs',
          cursor: 'pointer',
          display: 'inline-flex',
          gap: '1',
          p: '1',
          position: 'relative',
          _before: {
            bg: 'surface.base',
            borderColor: 'border.selected',
            borderRadius: 'full',
            borderStyle: 'solid',
            borderWidth: 'xs',
            boxShadow: '0 0.125rem 0.375rem rgba(22, 25, 35, 0.12)',
            content: '""',
            h: '8',
            left: '1',
            position: 'absolute',
            top: '1',
            transition: 'transform 180ms ease',
            w: '8',
            _motionReduce: { transition: 'none' },
          },
          '&[aria-checked=true]::before': {
            transform: 'translateX(calc(100% + 0.25rem))',
          },
          _hover: { bg: 'surface.subtle' },
          _focusVisible: {
            outlineColor: 'focus.default',
            outlineOffset: '0.125rem',
            outlineStyle: 'solid',
            outlineWidth: '0.125rem',
          },
          '@media (forced-colors: active)': {
            _before: {
              bg: 'Highlight',
              borderColor: 'Highlight',
              forcedColorAdjust: 'none',
              transition: 'none',
            },
            '& [data-active=true]': {
              color: 'HighlightText',
              forcedColorAdjust: 'none',
            },
          },
        })}
      >
        <span aria-hidden="true" data-active={theme === 'light'} className={iconClass}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.8"
            className={css({ h: '5', w: '5' })}
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
          </svg>
        </span>
        <span aria-hidden="true" data-active={theme === 'dark'} className={iconClass}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            className={css({ h: '5', w: '5' })}
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
          </svg>
        </span>
      </button>
      <div role="status" aria-atomic="true">
        {storageError && (
          <p
            className={css({
              color: 'text.secondary',
              maxW: '20rem',
              mt: '2',
              textStyle: 't_small',
            })}
          >
            {copy.themeStorageError}
          </p>
        )}
      </div>
    </div>
  );
}

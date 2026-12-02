import { type KeyboardEvent, useId } from 'react';
import { css } from 'styled-system/css';

import { type SessionFilterId, sessionFilters } from '../data/fixtures';

export interface SessionFiltersProps {
  activeFilter: SessionFilterId;
  onFilterChange: (filter: SessionFilterId) => void;
}

const chipClass = css({
  alignItems: 'center',
  bg: 'surface.base',
  borderColor: 'border.primary',
  borderRadius: 'full',
  borderStyle: 'solid',
  borderWidth: 'xs',
  color: 'text.primary',
  cursor: 'pointer',
  display: 'inline-flex',
  gap: '2',
  minH: '10',
  px: '4',
  py: '2',
  textStyle: 't_small',
  userSelect: 'none',
  _hover: { bg: 'surface.subtle' },
  _focusVisible: {
    outlineColor: 'focus.default',
    outlineOffset: '0.125rem',
    outlineStyle: 'solid',
    outlineWidth: '0.125rem',
  },
  '&[aria-checked=true]': {
    bg: 'surface.brand',
    borderColor: 'border.brand',
    color: 'text.on_brand',
    _hover: { bg: 'action.brand_hover' },
  },
});

export function SessionFilters({ activeFilter, onFilterChange }: SessionFiltersProps) {
  const groupId = useId();

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (index + sessionFilters.length - 1) % sessionFilters.length;
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (index + 1) % sessionFilters.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = sessionFilters.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const filter = sessionFilters[nextIndex];
    if (filter) {
      onFilterChange(filter.id);
      document.getElementById(`${groupId}-${filter.id}`)?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={groupId}
      className={css({ border: '0', minW: '0', m: '0', p: '0' })}
    >
      <span id={groupId} className={css({ srOnly: true })}>
        Session filter
      </span>
      <div
        className={css({
          display: 'flex',
          flexDirection: { base: 'column', md: 'row' },
          flexWrap: 'wrap',
          gap: '2',
        })}
      >
        {sessionFilters.map((filter, index) => (
          // biome-ignore lint/a11y/useSemanticElements: Native radio groups skip unselected options on Tab; every choice must be a Tab stop.
          <button
            key={filter.id}
            id={`${groupId}-${filter.id}`}
            type="button"
            role="radio"
            aria-checked={filter.id === activeFilter}
            onClick={() => onFilterChange(filter.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={chipClass}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className={css({ flexShrink: '0', h: '4', w: '4' })}
            >
              <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" />
              {filter.id === activeFilter && <circle cx="8" cy="8" r="3.5" fill="currentColor" />}
            </svg>
            {filter.label}
          </button>
        ))}
      </div>
    </div>
  );
}

SessionFilters.displayName = 'SessionFilters';

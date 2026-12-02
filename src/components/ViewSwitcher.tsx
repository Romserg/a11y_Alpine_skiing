import { type KeyboardEvent, useEffect, useState } from 'react';
import { css } from 'styled-system/css';

import { type ViewId, type ViewOption, views } from '../data/fixtures';

export interface ViewSwitcherProps {
  activeView: ViewId;
  onViewChange: (view: ViewId) => void;
}

const tabClass = css({
  alignItems: 'center',
  bg: 'transparent',
  borderBottomColor: 'transparent',
  borderBottomStyle: 'solid',
  borderBottomWidth: 'sm',
  color: 'text.primary',
  cursor: 'pointer',
  display: 'inline-flex',
  px: '4',
  py: '2',
  textDecoration: 'none',
  textStyle: 't_small_b',
  _hover: { color: 'text.link_hover' },
  '&[aria-selected=true]': {
    borderBottomColor: 'border.selected',
    color: 'text.selected',
  },
  _focusVisible: {
    outlineColor: 'focus.default',
    outlineOffset: '0.125rem',
    outlineStyle: 'solid',
    outlineWidth: '0.125rem',
  },
});

export function ViewSwitcher({ activeView, onViewChange }: ViewSwitcherProps) {
  const [isHorizontal, setIsHorizontal] = useState(
    () => window.matchMedia('(min-width: 64rem)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(min-width: 64rem)');
    const handleChange = () => setIsHorizontal(media.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const previousKey = isHorizontal ? 'ArrowLeft' : 'ArrowUp';
    const nextKey = isHorizontal ? 'ArrowRight' : 'ArrowDown';
    let nextIndex: number;
    switch (event.key) {
      case previousKey:
        nextIndex = (index + views.length - 1) % views.length;
        break;
      case nextKey:
        nextIndex = (index + 1) % views.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = views.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextView = views[nextIndex];
    if (nextView) {
      onViewChange(nextView.id);
      document.getElementById(`${nextView.id}-tab`)?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Views"
      aria-orientation={isHorizontal ? 'horizontal' : 'vertical'}
      className={css({
        borderBottomColor: 'border.secondary',
        borderBottomStyle: 'solid',
        borderBottomWidth: 'xs',
        display: 'flex',
        flexDirection: { base: 'column', md: 'row' },
        gap: '2',
      })}
    >
      {views.map((view: ViewOption, index) => (
        <button
          key={view.id}
          type="button"
          id={`${view.id}-tab`}
          role="tab"
          aria-selected={view.id === activeView}
          aria-controls={`${view.id}-panel`}
          tabIndex={0}
          className={tabClass}
          onClick={() => onViewChange(view.id)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          {view.label}
        </button>
      ))}
    </div>
  );
}

ViewSwitcher.displayName = 'ViewSwitcher';

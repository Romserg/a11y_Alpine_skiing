import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { copy } from '../data/fixtures';
import { ThemeSwitcher } from './ThemeSwitcher';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove('light', 'dark');
});

describe('ThemeSwitcher', () => {
  it('offers light and dark themes, applies the choice and saves it without moving focus', async () => {
    const user = userEvent.setup();
    render(<ThemeSwitcher />);
    const toggle = screen.getByRole('switch', { name: 'Dark theme' });
    expect(toggle).not.toBeChecked();
    expect(toggle.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
    expect(toggle).toHaveAttribute('title', 'Theme: Light');
    expect(document.documentElement).toHaveClass('light');

    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute('title', 'Theme: Dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement).not.toHaveClass('light');
    expect(localStorage.getItem('championship-day-theme')).toBe('dark');

    await user.keyboard(' ');
    expect(toggle).not.toBeChecked();
    expect(document.documentElement).toHaveClass('light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('championship-day-theme')).toBe('light');
    await user.keyboard('{Enter}');
    expect(toggle).toBeChecked();
    expect(toggle).toHaveAccessibleName('Dark theme');
    expect(toggle).toHaveFocus();
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('championship-day-theme')).toBe('dark');
  });

  it('restores a previously saved dark theme when mounted', () => {
    localStorage.setItem('championship-day-theme', 'dark');
    render(<ThemeSwitcher />);
    expect(screen.getByRole('switch', { name: 'Dark theme' })).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
  });

  it('reports an invalid stored preference and starts with the light theme', () => {
    localStorage.setItem('championship-day-theme', 'sepia');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ThemeSwitcher />);
    expect(warning).toHaveBeenCalledWith('Ignoring unsupported saved theme preference.', 'sepia');
    expect(screen.getByRole('switch', { name: 'Dark theme' })).not.toBeChecked();
    expect(document.documentElement).toHaveClass('light');
  });

  it.each(['SecurityError', 'QuotaExceededError'])(
    'keeps switching themes and reports a %s when saving fails',
    async (name) => {
      const user = userEvent.setup();
      const error = new DOMException('Storage unavailable', name);
      const save = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
        throw error;
      });
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(<ThemeSwitcher />);
      const toggle = screen.getByRole('switch', { name: 'Dark theme' });
      await user.click(toggle);
      expect(toggle).toBeChecked();
      expect(document.documentElement).toHaveClass('dark');
      expect(screen.getByRole('status')).toHaveTextContent(copy.themeStorageError);
      expect(warning).toHaveBeenCalledWith('Cannot save the theme preference.', error);

      save.mockRestore();
      await user.click(toggle);
      expect(toggle).not.toBeChecked();
      expect(document.documentElement).toHaveClass('light');
      expect(localStorage.getItem('championship-day-theme')).toBe('light');
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    },
  );

  it('reports blocked storage reads without preventing the page from rendering', () => {
    const error = new DOMException('Storage blocked', 'SecurityError');
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw error;
    });
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ThemeSwitcher />);
    expect(screen.getByRole('switch', { name: 'Dark theme' })).not.toBeChecked();
    expect(document.documentElement).toHaveClass('light');
    expect(warning).toHaveBeenCalledWith(
      'Cannot read the saved theme preference. Using light theme.',
      error,
    );
  });
});

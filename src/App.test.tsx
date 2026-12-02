import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from './App';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
  document.documentElement.classList.remove('light', 'dark');
});

describe('Championship Day', () => {
  it('keeps the event and course information available as text', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Championship Day' })).toBeVisible();
    expect(screen.getByText("Alpine skiing — women's slalom")).toBeVisible();
    expect(screen.getByText('Course: 58 gates, 180 m vertical drop')).toBeVisible();
    expect(screen.getAllByRole('button')).toEqual(
      expect.arrayContaining([screen.getByRole('button', { name: 'Follow event' })]),
    );
  });

  it('shows every heat and exactly one selected session filter', () => {
    render(<App />);

    expect(screen.getByText('Heat 1')).toBeVisible();
    expect(screen.getByText('Heat 2')).toBeVisible();
    expect(screen.getByText('Heat 3')).toBeVisible();
    expect(screen.getByRole('radiogroup', { name: 'Session filter' })).toBeVisible();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
    expect(screen.getByRole('radio', { name: 'All sessions' })).toBeChecked();
  });

  it('supports every filter with arrow keys and a result announcement', async () => {
    const user = userEvent.setup();
    render(<App />);
    const all = screen.getByRole('radio', { name: 'All sessions' });
    all.focus();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Live only' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Live only' })).toHaveFocus();
    expect(screen.getByText('Heat 1')).toBeVisible();
    expect(screen.queryByText('Heat 2')).not.toBeInTheDocument();
    expect(screen.getByText('1 session shown')).toHaveAttribute('role', 'status');

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Finished' })).toBeChecked();
    expect(screen.getByText('Heat 2')).toBeVisible();
    expect(screen.queryByText('Heat 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Heat 3')).not.toBeInTheDocument();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);

    await user.click(all);
    expect(screen.getByText('3 sessions shown')).toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Finished' })).toHaveFocus();
    expect(all).toBeChecked();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Details for Heat 1' })).toHaveFocus();
  });

  it('tabs through every visible control forwards and backwards without changing selections', async () => {
    const user = userEvent.setup();
    render(<App />);
    const controls = [
      screen.getByRole('switch', { name: 'Dark theme' }),
      screen.getByRole('button', { name: 'Follow event' }),
      screen.getByRole('button', { name: 'Share event' }),
      screen.getByRole('button', { name: 'Manage alerts' }),
      ...screen.getAllByRole('tab'),
      screen.getByRole('tabpanel', { name: 'Schedule' }),
      ...screen.getAllByRole('radio'),
      ...screen.getAllByRole('button', { name: /Details for Heat/ }),
    ];

    for (const control of controls) {
      await user.tab();
      expect(control).toHaveFocus();
    }
    for (const control of controls.slice(0, -1).reverse()) {
      await user.tab({ shift: true });
      expect(control).toHaveFocus();
    }
    expect(screen.getByRole('tab', { name: 'Schedule' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('radio', { name: 'All sessions' })).toBeChecked();

    screen.getByRole('radio', { name: 'Live only' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('radio', { name: 'Live only' })).toBeChecked();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
    await user.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'Finished' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Finished' })).toBeChecked();
    await user.keyboard('{Home}');
    expect(screen.getByRole('radio', { name: 'Live only' })).toBeChecked();
  });

  it('supports mouse selection for all three filters', async () => {
    const user = userEvent.setup();
    render(<App />);
    for (const [label, heat] of [
      ['Live only', 'Heat 1'],
      ['Finished', 'Heat 2'],
    ] as const) {
      await user.click(screen.getByRole('radio', { name: label }));
      expect(screen.getByText(heat)).toBeVisible();
      expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
    }
    await user.click(screen.getByRole('radio', { name: 'All sessions' }));
    expect(screen.getAllByRole('button', { name: /Details for Heat/ })).toHaveLength(3);
  });

  it('connects each tab to a labelled panel and keeps every tab in the focus order', async () => {
    const user = userEvent.setup();
    render(<App />);
    for (const label of ['Schedule', 'Results', 'Medals']) {
      const tab = screen.getByRole('tab', { name: label });
      await user.click(tab);
      expect(tab).toHaveAttribute('aria-selected', 'true');
      expect(tab).toHaveAttribute('tabindex', '0');
      const panel = screen.getByRole('tabpanel', { name: label });
      expect(panel).toHaveAttribute('id', tab.getAttribute('aria-controls'));
      expect(screen.getAllByRole('tab', { selected: true })).toHaveLength(1);
      expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
      for (const viewTab of screen.getAllByRole('tab')) {
        expect(viewTab).toHaveAttribute('tabindex', '0');
      }
      screen.getByRole('tab', { name: 'Medals' }).focus();
      await user.tab();
      expect(panel).toHaveFocus();
    }
    expect(screen.getByText('Medal ceremonies are published after the final heat.')).toBeVisible();
  });

  it('supports horizontal tab arrows, wrapping, Home, End and Space', async () => {
    const user = userEvent.setup();
    render(<App />);
    screen.getByRole('tab', { name: 'Schedule' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Results', selected: true })).toHaveFocus();
    expect(screen.getByText('Lena Berg')).toBeVisible();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Medals', selected: true })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Schedule', selected: true })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Medals', selected: true })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Schedule', selected: true })).toHaveFocus();
    screen.getByRole('tab', { name: 'Results' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('tab', { name: 'Results' })).toHaveAttribute('aria-selected', 'true');
  });

  it('exposes independent named disclosures and their expanded content', async () => {
    const user = userEvent.setup();
    render(<App />);
    const first = screen.getByRole('button', { name: 'Details for Heat 1' });
    const second = screen.getByRole('button', { name: 'Details for Heat 2' });
    const detail = screen.getByText('First run starts at 10:15.');
    expect(first).toHaveAttribute('aria-controls', detail.id);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(detail).not.toBeVisible();
    first.focus();
    await user.keyboard('{Enter}');
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(detail).toBeVisible();
    await user.click(second);
    expect(screen.getByText('Both runs are complete.')).toBeVisible();
    await user.keyboard(' ');
    expect(second).toHaveAttribute('aria-expanded', 'false');
    expect(detail).toBeVisible();
  });

  it('names the modal, focuses preferences, supports toggling and restores the opener', async () => {
    const user = userEvent.setup();
    render(<App />);
    const opener = screen.getByRole('button', { name: 'Manage alerts' });
    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Alert preferences' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const heatChanges = within(dialog).getByRole('checkbox', { name: 'Heat changes' });
    expect(heatChanges).toHaveFocus();
    await user.keyboard(' ');
    expect(heatChanges).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('closes the dialog with Escape and retains background overflow settings', async () => {
    const user = userEvent.setup();
    document.body.style.overflow = 'auto';
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Manage alerts' }));
    expect(document.body.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.overflow = '';
  });

  it('does not close when interacting with modal content', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Manage alerts' }));
    await user.click(screen.getByRole('heading', { name: 'Alert preferences' }));
    await user.click(screen.getByRole('checkbox', { name: 'Medal ceremonies' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Medal ceremonies' })).toBeChecked();
  });

  it('provides one table with headers and status words for each athlete', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Results' }));
    expect(screen.getAllByRole('table')).toHaveLength(1);
    const table = screen.getByRole('table', { name: 'Heat results' });
    expect(within(table).getByRole('columnheader', { name: 'Athlete' })).toBeVisible();
    for (const [athlete, standing] of [
      ['Lena Berg', 'Qualified'],
      ['Maya Chen', 'Qualified'],
      ['Sofia Rossi', 'Eliminated'],
      ['Hana Novak', 'Eliminated'],
    ] as const) {
      const header = within(table).getByRole('rowheader', { name: athlete });
      expect(header).toHaveAttribute('scope', 'row');
      expect(header.closest('tr')).toHaveTextContent(standing);
    }
  });

  it('preserves rank and bib sorting and exposes the current direction', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Results' }));
    const rank = screen.getByRole('button', { name: 'Sort by rank' });
    const bib = screen.getByRole('button', { name: 'Sort by bib' });
    const rows = () => screen.getAllByRole('rowheader').map((cell) => cell.textContent);
    expect(rank.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    rank.focus();
    await user.keyboard('{Enter}');
    expect(rank.closest('th')).toHaveAttribute('aria-sort', 'descending');
    expect(rows()).toEqual(['Hana Novak', 'Sofia Rossi', 'Maya Chen', 'Lena Berg']);
    await user.click(bib);
    expect(rank.closest('th')).not.toHaveAttribute('aria-sort');
    expect(bib.closest('th')).toHaveAttribute('aria-sort', 'descending');
    expect(rows()).toEqual(['Hana Novak', 'Maya Chen', 'Lena Berg', 'Sofia Rossi']);
    await user.keyboard(' ');
    expect(bib.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    expect(rows()).toEqual(['Sofia Rossi', 'Lena Berg', 'Maya Chen', 'Hana Novak']);
    await user.click(rank);
    expect(rank.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    expect(rows()).toEqual(['Lena Berg', 'Maya Chen', 'Sofia Rossi', 'Hana Novak']);
  });

  it.each([
    {
      label: 'athlete',
      descending: ['Sofia Rossi', 'Maya Chen', 'Lena Berg', 'Hana Novak'],
      ascending: ['Hana Novak', 'Lena Berg', 'Maya Chen', 'Sofia Rossi'],
    },
    {
      label: 'noc',
      descending: ['Lena Berg', 'Sofia Rossi', 'Hana Novak', 'Maya Chen'],
      ascending: ['Maya Chen', 'Hana Novak', 'Sofia Rossi', 'Lena Berg'],
    },
    {
      label: 'status',
      descending: ['Lena Berg', 'Maya Chen', 'Sofia Rossi', 'Hana Novak'],
      ascending: ['Sofia Rossi', 'Hana Novak', 'Lena Berg', 'Maya Chen'],
    },
  ])(
    'sorts $label in both directions and remembers its direction',
    async ({ label, descending, ascending }) => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('tab', { name: 'Results' }));
      const control = screen.getByRole('button', { name: `Sort by ${label}` });
      const rank = screen.getByRole('button', { name: 'Sort by rank' });
      const rows = () => screen.getAllByRole('rowheader').map((cell) => cell.textContent);
      const sortedHeaders = () =>
        screen.getAllByRole('columnheader').filter((header) => header.hasAttribute('aria-sort'));

      await user.click(control);
      expect(rows()).toEqual(descending);
      expect(control.closest('th')).toHaveAttribute('aria-sort', 'descending');
      expect(sortedHeaders()).toEqual([control.closest('th')]);

      await user.keyboard('{Enter}');
      expect(rows()).toEqual(ascending);
      expect(control.closest('th')).toHaveAttribute('aria-sort', 'ascending');
      expect(control).toHaveFocus();

      await user.click(rank);
      expect(control.closest('th')).not.toHaveAttribute('aria-sort');
      expect(sortedHeaders()).toEqual([rank.closest('th')]);
      await user.click(control);
      expect(rows()).toEqual(descending);
      expect(control.closest('th')).toHaveAttribute('aria-sort', 'descending');
      expect(sortedHeaders()).toEqual([control.closest('th')]);
      await user.keyboard(' ');
      expect(rows()).toEqual(ascending);
      expect(control.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    },
  );

  it('names the follow toggle and exposes both states', async () => {
    const user = userEvent.setup();
    render(<App />);
    const follow = screen.getByRole('button', { name: 'Follow event' });
    expect(follow).toHaveAttribute('aria-pressed', 'false');
    follow.focus();
    await user.keyboard(' ');
    expect(follow).toHaveAttribute('aria-pressed', 'true');
    await user.click(follow);
    expect(follow).toHaveAttribute('aria-pressed', 'false');
  });

  it('names the share action accurately and updates an existing live region', async () => {
    const user = userEvent.setup();
    render(<App />);
    const statuses = screen.getAllByRole('status');
    expect(screen.queryByText('Link copied')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Share event' }));
    const confirmation = screen.getByText('Link copied');
    expect(statuses).toContain(confirmation.closest('[role="status"]'));
    expect(screen.getByRole('button', { name: 'Share event' })).toHaveFocus();
  });

  it('hides the toast after exactly three seconds without removing its live region', () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Share event' }));
    const liveRegion = screen.getByText('Link copied').closest('[role="status"]');

    act(() => vi.advanceTimersByTime(2999));
    expect(screen.getByText('Link copied')).toBeVisible();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Link copied')).not.toBeInTheDocument();
    expect(liveRegion).toBeInTheDocument();
    expect(liveRegion).toBeEmptyDOMElement();
  });

  it('restarts the toast timeout on repeated sharing and can show it again after dismissal', () => {
    vi.useFakeTimers();
    render(<App />);
    const share = screen.getByRole('button', { name: 'Share event' });
    fireEvent.click(share);
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(share);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('Link copied')).toBeVisible();
    act(() => vi.advanceTimersByTime(1999));
    expect(screen.getAllByText('Link copied')).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Link copied')).not.toBeInTheDocument();
    fireEvent.click(share);
    expect(screen.getByText('Link copied')).toBeVisible();
  });

  it('clears the toast timeout when the page unmounts', () => {
    vi.useFakeTimers();
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Share event' }));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

import { expect, type Page, test } from '@playwright/test';
import axe from 'axe-core';

declare global {
  interface Window {
    axe: typeof axe;
  }
}

async function expectNoViolations(page: Page) {
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return result.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    }));
  });
  expect(violations).toEqual([]);
}

async function expectNoPageOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  const toggle = page.getByRole('switch', { name: 'Dark theme' });
  const checked = String(theme === 'dark');
  if ((await toggle.getAttribute('aria-checked')) !== checked) await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', checked);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

for (const theme of ['light', 'dark'] as const) {
  test(`all views, toast and modal pass axe WCAG 2.1 AA checks in ${theme} mode`, async ({
    page,
  }) => {
    await setTheme(page, theme);
    for (const name of ['Schedule', 'Results', 'Medals']) {
      await page.getByRole('tab', { name }).click();
      await expectNoViolations(page);
    }
    await page.getByRole('button', { name: 'Share event' }).click();
    await expectNoViolations(page);
    await page.getByRole('button', { name: 'Manage alerts' }).click();
    await expectNoViolations(page);
  });
}

test('theme choice works with the keyboard and persists across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  const toggle = page.getByRole('switch', { name: 'Dark theme' });
  await expect(toggle).not.toBeChecked();
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeFocused();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(40, 45, 58)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await page.reload();
  await expect(toggle).toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(40, 45, 58)');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 246, 249)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
});

test('theme selection still works when browser storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    for (const method of ['getItem', 'setItem']) {
      Object.defineProperty(Storage.prototype, method, {
        configurable: true,
        value: () => {
          throw new DOMException('Storage blocked', 'SecurityError');
        },
      });
    }
  });
  await page.reload();
  const toggle = page.getByRole('switch', { name: 'Dark theme' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(40, 45, 58)');
  await expect(page.getByRole('status').filter({ hasText: 'could not be saved' })).toBeVisible();
});

test('theme thumb slides between icons and respects reduced-motion preferences', async ({
  page,
}) => {
  const toggle = page.getByRole('switch', { name: 'Dark theme' });
  await expect(toggle).toHaveAttribute('title', 'Theme: Light');
  expect(
    await toggle.evaluate((element) => getComputedStyle(element, '::before').transitionDuration),
  ).toBe('0.18s');
  await toggle.click();
  await expect(toggle).toHaveAttribute('title', 'Theme: Dark');
  await expect
    .poll(() => toggle.evaluate((element) => getComputedStyle(element, '::before').transform))
    .toBe('matrix(1, 0, 0, 1, 36, 0)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    await toggle.evaluate((element) => getComputedStyle(element, '::before').transitionDuration),
  ).toBe('0s');
  await toggle.click();
  expect(await toggle.evaluate((element) => getComputedStyle(element, '::before').transform)).toBe(
    'none',
  );
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeFocused();
});

test('theme toggle keeps its active indicator visible in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const toggle = page.getByRole('switch', { name: 'Dark theme' });
  await toggle.click();
  await expect(toggle).toBeChecked();
  const colors = await toggle.evaluate((element) => ({
    track: getComputedStyle(element).backgroundColor,
    thumb: getComputedStyle(element, '::before').backgroundColor,
    adjustment: getComputedStyle(element, '::before').forcedColorAdjust,
  }));
  expect(colors.thumb).not.toBe(colors.track);
  expect(colors.adjustment).toBe('none');
  await page.keyboard.press('Space');
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeFocused();
});

test('default theme defines opaque surfaces and a dark translucent modal backdrop', async ({
  page,
}) => {
  const opener = page.getByRole('button', { name: 'Manage alerts' });
  await expect(opener).toHaveCSS('background-color', 'rgb(83, 41, 255)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 246, 249)');
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Alert preferences' });
  await expect(dialog).toHaveCSS('background-color', 'rgb(226, 227, 232)');
  expect(
    await dialog.evaluate((element) => getComputedStyle(element, '::backdrop').backgroundColor),
  ).toBe('rgba(22, 25, 35, 0.6)');
});

test('text, control boundaries and focus colors meet their contrast thresholds', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await setTheme(page, theme);
    const ratios = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      const luminance = (token: string) => {
        const hex = style.getPropertyValue(`--colors-${token}`).trim();
        if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error(`Expected hex color for ${token}: ${hex}`);
        const channel = (offset: number) => {
          const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        };
        return channel(1) * 0.2126 + channel(3) * 0.7152 + channel(5) * 0.0722;
      };
      const contrast = (foreground: string, background: string) => {
        const a = luminance(foreground);
        const b = luminance(background);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      };
      return {
        text: [
          contrast('text-primary', 'surface-base_alt'),
          contrast('text-secondary', 'surface-base_alt'),
          contrast('text-on_brand', 'surface-brand'),
          contrast('text-on_brand', 'action-brand_hover'),
          contrast('text-selected', 'surface-base_alt'),
        ],
        controls: [
          contrast('border-primary', 'surface-base'),
          contrast('border-primary', 'surface-elevated'),
          contrast('border-selected', 'surface-base_alt'),
          contrast('focus-default', 'surface-base_alt'),
          contrast('focus-default', 'surface-elevated'),
        ],
      };
    });
    for (const ratio of ratios.text) expect(ratio).toBeGreaterThanOrEqual(4.5);
    for (const ratio of ratios.controls) expect(ratio).toBeGreaterThanOrEqual(3);
  }
});

test('native modal contains keyboard focus, blocks the background and closes with Escape', async ({
  page,
}) => {
  const opener = page.getByRole('button', { name: 'Manage alerts' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Alert preferences' });
  const heat = dialog.getByRole('checkbox', { name: 'Heat changes' });
  const medal = dialog.getByRole('checkbox', { name: 'Medal ceremonies' });
  const close = dialog.getByRole('button', { name: 'Close' });
  await expect(heat).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(heat).toBeFocused();
  await page.keyboard.press('Space');
  await expect(heat).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(medal).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.locator('#results-tab').evaluate((element) => element.focus());
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Schedule' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('only backdrop clicks dismiss the modal and restore the trigger', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Manage alerts' });
  for (let attempt = 0; attempt < 2; attempt++) {
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Alert preferences' });
    await dialog.getByRole('heading').click();
    await dialog.click({ position: { x: 8, y: 8 } });
    await dialog.getByRole('checkbox', { name: 'Heat changes' }).click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
  await opener.click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(opener).toBeFocused();
});

test('radio arrow keys select exactly one filter and Tab leaves the final option', async ({
  page,
}) => {
  const all = page.getByRole('radio', { name: 'All sessions' });
  await all.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Live only' })).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Heat 1', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Heat 2', exact: true })).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Finished' })).toBeChecked();
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(1);
  await expect(page.getByText('1 session shown')).toHaveAttribute('role', 'status');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Details for Heat 2' })).toBeFocused();
});

test('share toast sits in the page corner and expires three seconds after the last click', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  const share = page.getByRole('button', { name: 'Share event' });
  await share.click();
  const toast = page.getByText('Link copied', { exact: true });
  const region = page.getByRole('status').filter({ has: toast });
  await expect(region).toHaveCSS('position', 'fixed');
  await expect(region).toHaveCSS('bottom', '16px');
  await expect(region).toHaveCSS('right', '16px');
  await expect(share).toBeFocused();
  await page.clock.runFor(2000);
  await share.click();
  await page.clock.runFor(2999);
  await expect(toast).toBeVisible();
  await page.clock.runFor(1);
  await expect(toast).toHaveCount(0);
  await expect(share).toBeFocused();
  await share.click();
  await expect(toast).toBeVisible();
  await page.clock.runFor(3000);
  await expect(toast).toHaveCount(0);
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`toast appearance respects ${reducedMotion} motion preferences`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const share = page.getByRole('button', { name: 'Share event' });
    await share.click();
    const card = page.getByRole('status').filter({ hasText: 'Link copied' }).locator('p');
    await expect(card).toHaveCSS(
      'animation-name',
      reducedMotion === 'reduce' ? 'none' : 'toast-enter',
    );
    if (reducedMotion === 'no-preference') {
      await expect(card).toHaveCSS('animation-duration', '0.32s');
      await card.evaluate(async (element) => {
        await Promise.all(element.getAnimations().map((animation) => animation.finished));
      });
    }
    await expect(card).toHaveCSS('opacity', '1');
    const original = await card.elementHandle();
    if (!original) throw new Error('Expected the visible toast');
    await share.click();
    expect(await original.evaluate((element) => element.isConnected)).toBe(false);
    await expect(card).toBeVisible();
    await expect(share).toBeFocused();
  });
}

for (const width of [320, 768, 1280]) {
  test(`Tab and Shift+Tab reach every schedule control at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const toggle = page.getByRole('switch', { name: 'Dark theme' });
    const toggleBounds = await toggle.boundingBox();
    const headerBounds = await page.locator('header').boundingBox();
    if (!toggleBounds || !headerBounds) throw new Error('Expected the theme switch and header');
    expect(Math.abs(toggleBounds.x + toggleBounds.width / 2 - width / 2)).toBeLessThanOrEqual(1);
    expect(toggleBounds.y + toggleBounds.height).toBeLessThan(headerBounds.y);
    const controls = [
      toggle,
      page.getByRole('button', { name: 'Follow event' }),
      page.getByRole('button', { name: 'Share event' }),
      page.getByRole('button', { name: 'Manage alerts' }),
      page.getByRole('tab', { name: 'Schedule' }),
      page.getByRole('tab', { name: 'Results' }),
      page.getByRole('tab', { name: 'Medals' }),
      page.getByRole('tabpanel', { name: 'Schedule' }),
      page.getByRole('radio', { name: 'Live only' }),
      page.getByRole('radio', { name: 'All sessions' }),
      page.getByRole('radio', { name: 'Finished' }),
      page.getByRole('button', { name: 'Details for Heat 1' }),
      page.getByRole('button', { name: 'Details for Heat 2' }),
      page.getByRole('button', { name: 'Details for Heat 3' }),
    ];
    for (const control of controls) {
      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();
    }
    for (const control of controls.slice(0, -1).reverse()) {
      await page.keyboard.press('Shift+Tab');
      await expect(control).toBeFocused();
    }
    await expect(page.getByRole('tab', { name: 'Schedule' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('radio', { name: 'All sessions' })).toBeChecked();
  });

  test(`tabs follow their visual orientation and expose panels at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const horizontal = width >= 1024;
    await expect(page.getByRole('tablist')).toHaveAttribute(
      'aria-orientation',
      horizontal ? 'horizontal' : 'vertical',
    );
    await page.getByRole('tab', { name: 'Schedule' }).focus();
    await page.keyboard.press(horizontal ? 'ArrowRight' : 'ArrowDown');
    await expect(page.getByRole('tab', { name: 'Results', selected: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tab', { name: 'Medals' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tabpanel', { name: 'Results' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('tab', { name: 'Medals' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('tab', { name: 'Results' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Medals', selected: true })).toBeFocused();
    await page.keyboard.press(horizontal ? 'ArrowRight' : 'ArrowDown');
    await expect(page.getByRole('tab', { name: 'Schedule', selected: true })).toBeFocused();
    await page.keyboard.press(horizontal ? 'ArrowLeft' : 'ArrowUp');
    await expect(page.getByRole('tab', { name: 'Medals', selected: true })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: 'Schedule', selected: true })).toBeFocused();
  });

  test(`all views reflow without page overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addStyleTag({
      content: `
      * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }
    `,
    });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    for (const theme of ['light', 'dark'] as const) {
      await setTheme(page, theme);
      for (const name of ['Schedule', 'Results', 'Medals']) {
        await page.getByRole('tab', { name, exact: true }).click();
        await expectNoPageOverflow(page);
      }
    }
    await page.getByRole('button', { name: 'Share event' }).click();
    await expect(page.getByText('Link copied', { exact: true })).toBeInViewport();
    await expectNoPageOverflow(page);
    await page.getByRole('button', { name: 'Manage alerts' }).click();
    const dialog = page.getByRole('dialog');
    const bounds = await dialog.boundingBox();
    expect(bounds).not.toBeNull();
    if (!bounds) throw new Error('Expected modal bounds');
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(700);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  });
}

test('tab navigation activates views and sorts every results column', async ({ page }) => {
  await page.getByRole('tab', { name: 'Schedule' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('tab', { name: 'Results' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tabpanel', { name: 'Results' })).toBeVisible();
  for (const control of [
    page.getByRole('tab', { name: 'Medals' }),
    page.getByRole('tabpanel', { name: 'Results' }),
    page.getByRole('region', { name: 'Heat results table' }),
  ]) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }
  for (const column of ['rank', 'bib', 'athlete', 'noc', 'status']) {
    const button = page.getByRole('button', { name: `Sort by ${column}` });
    const header = page.getByRole('columnheader', { name: `Sort by ${column}` });
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    await expect(page.locator('th[aria-sort]')).toHaveCount(1);
    await page.keyboard.press('Space');
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(button).toBeFocused();
  }
  await page.getByRole('tab', { name: 'Medals' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('tabpanel', { name: 'Medals' })).toBeVisible();
});

test('short screens keep modal controls reachable by scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 240 });
  await page.getByRole('button', { name: 'Manage alerts' }).click();
  const dialog = page.getByRole('dialog');
  const close = dialog.getByRole('button', { name: 'Close', exact: true });
  await close.scrollIntoViewIfNeeded();
  await expect(close).toBeInViewport();
  await close.click();
  await expect(dialog).toHaveCount(0);
});

test('forced colors retain selected tabs, radios and explicit result statuses', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.getByRole('radio', { name: 'Finished' }).click();
  await expect(page.getByRole('radio', { name: 'Finished' })).toBeChecked();
  await page.getByRole('tab', { name: 'Results' }).click();
  const activeTab = page.getByRole('tab', { name: 'Results', selected: true });
  expect(await activeTab.evaluate((element) => getComputedStyle(element).borderBottomStyle)).toBe(
    'solid',
  );
  const table = page.getByRole('table', { name: 'Heat results' });
  await expect(table.getByText('Qualified', { exact: false })).toHaveCount(2);
  await expect(table.getByText('Eliminated', { exact: false })).toHaveCount(2);
  await expectNoPageOverflow(page);
});

test('results overflow is local to a labelled keyboard-scrollable region', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.getByRole('tab', { name: 'Results' }).click();
  const region = page.getByRole('region', { name: 'Heat results table' });
  await region.focus();
  await expect(region).toBeFocused();
  const before = await region.evaluate((element) => element.scrollLeft);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(before);
  await expectNoPageOverflow(page);
});

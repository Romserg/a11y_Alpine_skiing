# Championship Day

A small React exercise for a WCAG engineering interview. The page is a one-day competition dashboard: switch views, filter sessions, open alert preferences, expand a session, and read results.

## Brief

People using a keyboard, a screen reader, and low-vision settings have reported that the page is difficult to use. The visual layout is intentional. Treat the behaviour you can operate with a mouse as the product behaviour that must keep working.

Please:

1. Audit the rendered page. Record each issue with the user impact, the WCAG 2.1 criterion, and a concrete fix.
2. Implement the fixes in this application.
3. Add or update tests that lock the repaired behaviour.
4. Keep the same content, the same mouse interactions, and a usable layout from a narrow phone width through a desktop width.
5. Publish the result on GitHub.

Two reports from colleagues, without a prescribed root cause:

- The session filter is awkward when using only a keyboard.
- Result status is not clear for colleagues who cannot rely on colour.

Do not assume those are the only issues. Do not change the event, the athlete names, or the available views.

The session filter is a single choice: exactly one of `Live only`, `All sessions` or `Finished` is selected at any time.

## Run

This app is self-contained. Install and run it from this folder:

```bash
pnpm install
pnpm dev
```

Open the URL Vite prints. The app uses port `5174` when that port is free.

```bash
pnpm test
pnpm check
pnpm lint
```

## Repaired implementation

See [AUDIT.md](./AUDIT.md) for the rendered-page findings, user impact, WCAG 2.1
criteria, implemented fixes and verification limits.

The repaired page keeps all three views and the original event, athletes and
mouse actions. Filters are a single-choice radio group; tabs, disclosures,
result sorting and status messages expose their state to assistive technology.
The compact sun/moon toggle at the top center of the page switches between Light
and Dark. The thumb marks the active icon and slides between them, without animation when reduced
motion is requested. It is announced as a Dark theme switch and supports
click, Space and Enter. Light is the default, and your choice is saved locally
and restored on the next visit. If browser storage is unavailable, switching
still works and a message explains that the choice could not be saved.
All five result columns are sortable: Rank and Bib numerically, and Athlete,
NOC and Status alphabetically. Activating a heading toggles its remembered
direction; an arrow and `aria-sort` identify the active ordering. Equal values
keep their original relative order.
Tab and Shift+Tab visit every interactive control, including every view tab and
filter option, without changing its selection. Enter/Space activate a focused
control; arrow keys remain available for tabs and filters. This intentionally
uses more Tab stops than the APG single-stop composite-widget pattern.
The Share event confirmation appears as a bottom-right toast and disappears
three seconds after the last activation, without moving keyboard focus.
Its accent border, confirmation icon and short entrance animation make it
noticeable; reduced-motion preferences disable the animation.
Alert preferences have an opaque surface and a darkened overlay: click the
overlay, press Escape or use Close to dismiss the modal and return focus to
Manage alerts. Tab and Shift+Tab remain inside the open modal.

Real-browser regressions complement the component suite. Install Chromium once,
then run them with:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
```

The browser suite uses the dev server on port `5174`, reusing it locally if it is
already running. It covers light/dark contrast, keyboard interactions, the modal
backdrop, 320px through desktop layouts, enlarged/spaced text and forced colours.

Suggested time box: 2–3 hours. A written audit plus a partial implementation is more useful than an unfinished rewrite. Simple, native fixes are fully acceptable.

## Publish the result

Publish the finished result on GitHub. The repository must contain the repaired application and your written audit. Send the repository URL when you are done.

# Accessibility Audit: Championship Day

## Scope and approach

I audited the Schedule, Results, Medals, and Alert preferences views in Chrome
using keyboard navigation, the accessibility tree, computed styles, and
axe-core's WCAG 2.1 A/AA rules. All mouse interactions were checked against the
original implementation so the event details, athlete names, views, independent
heat disclosures, and per-column sort toggling stay intact.

Going in, the original eight component tests passed, but they didn't cover
keyboard navigation, selection semantics, modal focus, or non-color result
indicators. Type checking was also failing because the matcher setup sat outside
the TypeScript include list, and ESLint had no formatting config.

## Findings and fixes

The WCAG citations below point to the relevant success criteria; not every
usability improvement is necessarily a standalone conformance failure.

| Original issue | Impact | WCAG 2.1 | Fix |
| --- | --- | --- | --- |
| Theme colors only lived under `.light`/`.dark`, neither of which was applied. The body also referenced a nonexistent background token. | Surfaces, selected states, and focus colors never resolved. The modal and overlay rendered transparent, so background text bled through the preferences dialog. | 1.4.3 Contrast (Minimum), 1.4.11 Non-text Contrast | Made the light palette the unconditional default, kept `.dark` overrides, and pointed the body at a real background token. Browser tests verify the actual rendered surface and backdrop colors. |
| Once the palette was active, subtle control borders and a few dark-mode selected/hover states fell short on contrast. | Low-vision users could miss control boundaries, active selections, or button labels. | 1.4.3 Contrast (Minimum), 1.4.11 Non-text Contrast | Strengthened border and dark selected/hover tokens. Verified at least 4.5:1 for text and 3:1 for controls and focus indicators in both palettes. |
| The course banner was an image of text with `alt=""`. | Screen-reader users missed the course info completely, and zooming scaled the raster text instead of reflowing it. | 1.1.1 Non-text Content, 1.4.5 Images of Text | Rebuilt the blue banner and copy as real HTML text so it wraps and scales cleanly. |
| Filter chips were clickable `div`s. Only the first was tabbable, with no keyboard handlers or single-select semantics. | Keyboard users couldn't reach the other filters, and screen readers couldn't announce the group or active choice. | 2.1.1 Keyboard, 1.3.1 Info and Relationships, 4.1.2 Name, Role, Value | Switched to a labeled `radiogroup` of native buttons with `role="radio"` and `aria-checked`. Exactly one chip is checked at a time; arrows select with wrap-around, and Enter/Space activate a choice. Every chip stays individually tabbable by design, while keeping mouse clicks and the visible radio indicator. |
| Tabs had no arrow-key support or associated panels. | Keyboard and screen-reader users couldn't navigate or identify the active view as a tab interface. | 2.1.1 Keyboard, 1.3.1 Info and Relationships, 4.1.2 Name, Role, Value | Replaced them with native buttons wired to labeled tabpanels and selection state, with wrapping Arrow, Home, and End keys. Orientation follows the responsive layout, and each tab remains individually tabbable by design. |
| The preferences dialog had no accessible name or modal state and left the page behind it interactive. `Shift+Tab` escaped the dialog, which then broke `Escape`, and closing dropped focus. | Screen-reader users lacked dialog context, and keyboard users could interact with obscured controls or lose their place on close. | 2.1.1 Keyboard, 2.4.3 Focus Order, 4.1.2 Name, Role, Value | Switched to native `dialog.showModal()` with a heading label and `aria-modal` so the browser makes the background inert. Focus lands on "Heat changes", `Tab`/`Shift+Tab` wrap inside the dialog, `Escape` and native cancel are handled, and every close path returns focus to "Manage alerts". |
| The modal had no max height or internal scrolling. | Controls could fall off-screen on short viewports or with enlarged text. | 1.4.4 Resize Text, 1.4.10 Reflow | Capped the dialog to the dynamic viewport height with internal scrolling, locking background scroll only while open and restoring the prior setting on close. |
| The star button had no accessible name and only showed its state visually. | Screen-reader and voice-control users couldn't tell what the button did or whether it was active. | 4.1.2 Name, Role, Value, 1.4.1 Use of Color | Gave it a stable "Follow event" label and exposed its state with `aria-pressed`, keeping the existing star fill toggle. |
| The share button was mislabeled "Menu", and its confirmation live region mounted at the same time as the message text. | Assistive tech announced the wrong action and could miss the confirmation altogether. | 2.4.6 Headings and Labels, 4.1.2 Name, Role, Value, 4.1.3 Status Messages | Renamed it "Share event" and updated a pre-mounted polite status region with the "Link copied" confirmation, shown as a fixed bottom-right toast. It auto-hides after 3 seconds (resetting on repeat clicks and clearing on unmount) without stealing focus or blocking clicks. It stays a demo confirmation rather than real clipboard copy. |
| Every heat toggle was simply named "Details" with no programmatic link to its content. | Users scanning a list of controls couldn't tell which heat each button belonged to or whether it was expanded. | 1.3.1 Info and Relationships, 2.4.6 Headings and Labels, 4.1.2 Name, Role, Value | Gave each toggle a heat-specific name containing its visible label and wired `aria-expanded` and `aria-controls` to its panel, keeping independent toggling and Enter/Space support. |
| Both result sort buttons were named "Sort by rank", including the visible "Bib" button, and sort direction wasn't exposed. | Voice commands for "Bib" didn't match its accessible name, and screen-reader users couldn't tell how the table was sorted. | 2.5.3 Label in Name, 4.1.2 Name, Role, Value, 1.3.1 Info and Relationships | Fixed the Bib label, set `aria-sort` on the active column only, and added a visible direction arrow while keeping the original per-column remembered sort direction. |
| The athlete column had no header, and an extra visually hidden table repeated an incomplete result. | Table navigation lacked athlete context and exposed duplicate, misleading data. | 1.3.1 Info and Relationships | Consolidated into one captioned table with an "Athlete" column header plus proper column and athlete row headers. |
| Qualified and Eliminated were conveyed only by colored cells containing the same dash. | Anyone who can't distinguish those colors, uses forced colors, or relies on the accessibility tree couldn't read the outcome. | 1.4.1 Use of Color, 1.3.1 Info and Relationships | Kept the colored cells and marks (hidden from assistive tech) and added visible "Qualified" / "Eliminated" text to every row. |
| The results scroll container wasn't focusable or labeled. | On narrow screens, keyboard users couldn't scroll the full table into view. | 2.1.1 Keyboard, 1.4.10 Reflow | Made the overflow wrapper focusable and labeled with a visible focus ring so horizontal scrolling stays contained to the table. |
| Text buttons and chips had fixed heights. | Enlarged or spaced-out text could overflow its control. | 1.4.4 Resize Text, 1.4.12 Text Spacing | Switched to `min-height` and padding with text wrapping, then verified all views under enlarged text and WCAG text-spacing overrides. |

### Interaction details

- **Modal backdrop and dismissal:** The native backdrop uses a dark translucent
  `rgba(22, 25, 35, 0.6)`. Clicking outside the dialog closes it, while clicking
  inside its content or padding leaves it open (a UX choice rather than a WCAG
  requirement).
- **Filter announcements:** Changing a filter announces the matching session
  count through an existing polite live region without moving focus (4.1.3
  Status Messages).
- **Tab order for tabs and filters:** By design, `Tab` and `Shift+Tab` step
  through every individual tab and filter rather than collapsing each group to a
  single APG roving tab stop. Tabbing moves focus without changing the active
  view or selected filter, and arrow keys plus Enter/Space still work as
  expected. Because native radio inputs collapse a group into one Tab stop, the
  filters use button-based ARIA radios to keep this behavior consistent. When a
  modal is open, background content still stays inert and focus stays trapped.
- **Share toast:** Stays out of the Tab order, auto-dismisses at 3000ms (tested
  at the 2999/3000ms boundary), and restarts its timer on repeat clicks. An
  accent border, bold text, confirmation icon, and a 320ms entrance animation
  draw attention without flashing or looping. Repeat clicks replay the entrance,
  and `prefers-reduced-motion: reduce` turns the animation off.
- **Table sorting:** All five result headings are keyboard-accessible sort
  controls. Rank and Bib compare numerically; Athlete, NOC, and Status sort
  alphabetically (English). The table loads sorted by Rank ascending; the first
  activation on any heading sorts descending, and subsequent clicks toggle its
  remembered direction. Ties keep their original fixture order.
- **Theme selection:** A compact sun/moon toggle uses a native button with the
  switch role, a stable Dark theme accessible name, and `aria-checked` to expose
  its state. It sits at the top center of the page, is the first Tab stop, and
  works with click, Space and Enter. A sliding thumb marks the active icon without relying only on
  color; its transition is disabled for reduced motion and forced colors.
  The decorative icons are hidden from assistive technology. Light remains the initial default.
  The selected palette is applied before paint, including the native control
  color scheme, and is saved to local storage for later visits. Known storage
  failures are logged; saving failures also display a polite status message,
  while the selected theme continues to work for the current visit.

## Verification

- **27 component tests** covering content, filters, exclusive selection,
  keyboard navigation, tab/panel wiring, arrow/Home/End keys, disclosures, modal
  naming/focus/Escape/controls, all five sort columns (both directions,
  remembered state, stable tie ordering), per-athlete status text, follow
  toggle, full forward/reverse Tab order, the share live region, and toast
  timing/cleanup, theme selection/restoration, invalid stored preferences,
  blocked storage reads, and failed saves with recovery.
- **27 Chromium browser tests** covering native dialog isolation and focus
  wrapping, every close path, inside/padding clicks, computed surface and
  backdrop colors, contrast thresholds, radio keys, both responsive tab
  orientations, full Tab traversal, view activation, sorting, toast placement,
  timing, replayed entrance animation, reduced-motion support, keyboard table
  scrolling, forced-colors result statuses, keyboard theme selection, persisted
  choices after reload, theme switching with blocked browser storage, the
  sliding theme indicator, reduced-motion support, and forced-colors visibility.
- **axe-core:** Zero WCAG 2.1 A/AA violations across every view, with the toast
  visible, and with the modal open, in both light and dark palettes.
- **Reflow and text spacing:** No page-level horizontal overflow at **320, 768,
  and 1280 CSS px**, including at **200% root font size** with simultaneous WCAG
  text-spacing overrides (1.5 line height, 2em paragraph spacing, 0.12em letter
  spacing, 0.16em word spacing). At 320 × 240, the modal's Close button stays
  reachable by scrolling, and wide tables scroll locally.
- **Checks:** `pnpm test`, `pnpm test:e2e`, `pnpm check`, `pnpm lint`, and
  `pnpm build` all pass. The build logs a harmless annotation warning from
  Panda's generated `is-valid-prop.mjs`, which was left untouched.

## Limitations

This isn't a formal WCAG certification, and automated checks can't prove full
screen-reader usability on their own. VoiceOver/NVDA announcements and
Safari/Firefox behavior still need hands-on testing. Root text scaling and
narrow CSS viewports were tested, though actual browser/OS zoom wasn't measured
separately. Theme selection supports explicit light/dark choices rather than an
automatic system-theme mode.

# Carbon Precision & Cyan-Tally — Admin Design System

Updated 2026-12-02. Implementation source of truth for the Broadcast Planner operator console.

## Direction

Precision broadcast control instrument engineered for operators working under live time pressure.
Dark-only carbon elevation layers with subtle top-edge lighting, crisp 1px borders, electric cyan
interaction focus, and high-contrast physical tally indicators.

Recognition anchor: persistent live Master Tally Bar (live clock + ON AIR tally + countdown),
keyboard Command Palette (`⌘K`), monospaced tabular timecodes, and dense scannable rundowns.

## Tokens

Tokens live as CSS custom properties in `app/globals.css` and are exposed through semantic Tailwind
names in `tailwind.config.ts`. Component code must not introduce raw hex or arbitrary color classes.

| Role             | Value     | Usage                                                  |
| ---------------- | --------- | ------------------------------------------------------ |
| Floor            | `#090b0e` | App canvas, deep stage                                 |
| Rail / Low       | `#101318` | Sidebar, secondary wells, table headers                |
| Surface          | `#161b22` | Primary cards, panels, controls                        |
| Surface Elevated | `#1f2631` | Hover states, active rows, raised inputs               |
| Overlay          | `#283140` | Drawers, popovers, command palette                     |
| Primary (Cyan)   | `#38bdf8` | Primary actions, focus rings, selection                |
| Primary Hover    | `#0ea5e9` | Active / hovered primary CTA                           |
| Creative         | `#a78bfa` | Graphics / slides / creative templates                 |
| Ready (Emerald)  | `#10b981` | Healthy, ready, standby                                |
| Cue (Amber)      | `#f59e0b` | Warnings, gaps, review required                        |
| Tally Live (Red) | `#dc2626` | ON AIR tally & destructive only (white text `#ffffff`) |

Status colors (emerald, amber, red) never represent ordinary navigation or standard actions.
ON AIR / destructive surfaces always pair dark crimson (`#dc2626`) with crisp white text (`#ffffff`)
or translucent `danger-soft` with bright `#fca5a5` text to guarantee WCAG AA/AAA contrast.

## Typography

- Display: **Space Grotesk** 500–700 for page titles, panel headings, and hero time readouts.
- UI: **Plus Jakarta Sans** 400–700 for controls, labels, forms, and prose.
- Technical: **JetBrains Mono** 400–700 (`tabular-nums`) for timecodes, clocks, durations, and IDs.
- Eyebrows / technical labels: uppercase, 11px, `0.08em` tracking.

## Layout & Affordances

- Desktop: fixed 256px sidebar, 60px topbar, live Master Tally Bar (`z-30`), and generous viewport-first workspace.
- Strict z-index scale: sub-sticky `z-20`, topbar `z-30`, sidebar `z-40`, drawers/modals `z-50`, toasts `z-[70]`.
- Every clickable surface shows `cursor-pointer`, distinct hover elevation/border shift, and visible cyan focus ring.
- All destructive actions require an accessible `ConfirmDialog` (never `window.confirm()`).
- All form fields render explicit visible `<label>` elements (never placeholder-only inputs).
- All async form submits expose pending state via `SubmitButton` and user feedback via `Toast`.

## Motion and Accessibility

- Motion is purposeful and brief (150–220ms ease-out), disabled globally under `prefers-reduced-motion: reduce`.
- Keyboard navigation (`⌘K` command palette, `Esc` dismiss, focus traps in drawers/dialogs, keyboard DnD) is mandatory.

## Boundaries

- Admin UI changes must not leak into `/output/*` broadcast plates.
- Preserve existing API, auth, server-action, i18n, and route contracts.

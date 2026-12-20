# CLAUDE.md

Shahnisa storefront: static HTML/CSS/JS at the repo root (served from Render),
Medusa backend in `backend/` (see `backend/CLAUDE.md`). Commit and push every
change to `main`.

## Theme (fixed: every new element must use it)

All tokens live in `:root` at the top of `css/style.css`. Never add a literal
font size, font family, weight or colour; use the tokens below.

**Fonts: three, one job each**
- `var(--display)` Italiana: headings and the logo. Not on legal pages.
- `var(--sans)` Hanken Grotesk: body text, buttons, form fields.
- `var(--geist)` Geist: prices (`var(--price)`), small uppercase labels, order numbers.

**Font sizes: five** (the home hero wordmark is the only exception)
- `--fs-1` 16px body, labels, buttons
- `--fs-2` 20px prices, lead text, card titles
- `--fs-3` 28px section headings (24px on phones)
- `--fs-4` 44px page titles (32px on phones)
- `--fs-5` 84px home hero heading (44px on phones)

**Weights: three**: 400, 500, 600. No 700 (`strong`, `b`, `h5`, `h6` are 600).

**Colours: the palette only**
- Grounds: `--night`, `--night-2`, `--bone`, `--bone-2`, `--bone-light`, `--white`
- Text on light: `--ink`, `--ink-soft`, `--ink-muted`
- Text on dark: `--bone`, `--bone-soft`, `--bone-muted`
- Accents: `--gold`, `--gold-soft`, `--gold-deep`; errors and sale: `--rose`
  (`--rose-light` on dark)
- See-through colours: `rgb(var(--night-rgb | --ink-rgb | --bone-rgb |
  --gold-soft-rgb | --rose-rgb) / A)` with A one of 0.08, 0.14, 0.3, 0.5, 0.75.
  Borders: `var(--line)`, `var(--line-soft)`.
- Inside `.dark-ground` the text tokens (`--ink`, `--ink-soft`, `--ink-muted`,
  `--line`, `--white`, `--rose`) switch to their dark versions automatically.
- Allowed exceptions: product colour swatches (fabric colours), brand logos
  (Google button, payment cards) and the embroidery illustrations on the home page.

**Layout patterns**
- Pages with a back button put the page title beside it: `.shop-head` or
  `.page-head-row` with `.page-title`.
- Buttons: `.btn` with `.btn-fill` (filled gold) or `.btn-primary` (outlined).

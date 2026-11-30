# Earmark

A tax-tracking companion for hybrid earners: people with a paycheck job **and** self-employed side income.
Hi-fi working prototype for CMPM 290A Final Project 2 (Designathon 2), Visual Design for Interactive Experiences, UCSC.

**Persona:** Maya, a bartender and session musician. The bar takes taxes out of her paycheck. Her gig money (PayPal, Venmo, cash) comes in with nothing taken out, so she never knows how much of it is really hers.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in dist/ (works on any static host)
```

**Live link:** pushing to `main` builds and publishes the app to GitHub Pages (`.github/workflows/deploy.yml`). One-time setup: repo **Settings → Pages → Source: GitHub Actions**.

## The two flows

Anything not sorted yet lives in **Needs a look** and counts as work until it’s sorted, so money is set aside to be safe. That includes brand-new payments.

1. **A new payment comes in → see how much is yours.**
   Home’s Needs a look card shows “Jordan Lee · New · $85.00.” Tap it: the payment page asks “What was this for?” (Work is pre-selected from the note) with the split right below, updating live as she picks. Work shows the PayPal fee, $20.39 set aside for taxes, and **$61.15 yours after taxes**; Personal shows all $85 as hers. Then “Sort future payments from Jordan this way too?” Optionally log a gig cost (parking, gas).
2. **Sort what needs a look.**
   Home → **Sort 3 payments**. The app guesses work or personal from each note. Jess’s $40 “dinner” is guessed personal, which is right: **Looks right**. Marcus’s $60 “thanks for saturday!” is also guessed personal, but it was a gig: **Change** opens the payment page, she picks Paid for my work, and the split updates to $15.00 set aside for taxes.

Also working: Activity (search and filters), expense entry (Other requires a note), income entry, source detail with a searchable client list, tax setup (how to cover gig taxes), year-end summary, and a PayPal → bank transfer check that avoids double-counting.

## Demo controls

**You → Prototype demo** can resend the Jordan payment, have Jordan pay again (sorted automatically once you said Yes for Jordan), simulate a PayPal transfer, or reset everything for the next tester. Data is saved in the browser (localStorage key `earmark-demo-v4`).

## Design system

Colors, type, spacing and components come from the Earmark mini design system (Material 3 structure, pastel theme by default).
- `src/styles/tokens.css`: design tokens as CSS variables (Pastel default, Light alternate via `data-theme="light"`)
- `src/styles/components.css`: component styles (`sp-` classes)
- `src/styles/app.css`: app layout (`em-` classes), using tokens only

## Code map

| Path | What’s there |
|---|---|
| `src/data/` | Types, demo data, and the zustand store (all actions) |
| `src/lib/money.ts` | Set-aside math and formatting |
| `src/components/` | Shared UI: top bar, rows, badges, progress and stacked bars, receipt |
| `src/screens/` | Home, Activity, PaymentDetail (with the sort card), You (+ source detail, tax setup, year summary), Add (income, expense, transfer check) |

## Notes

- The 25% set-aside rate and the ~$1,600 April estimate are **illustrative**, not tax advice.
- “Not sure” payments count as work until sorted, so the set-aside errs on the safe side.
- Bank linking, receipt photos, export and group renaming are shown but not built.

Stack: Vite, React 18, TypeScript, zustand, react-router (HashRouter).

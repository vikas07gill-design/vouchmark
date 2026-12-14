# CareerChinta (careerchinta.com)

Verified skill badges, locked salary slabs and placement for accountants. Chapter 1: Accounting & Finance (India, INR).

This is a **demo build**: all data is sample data saved in the browser (localStorage). No real sign-in or payments yet.

## Run locally
```bash
npm install
npm run dev   # http://localhost:3000
```

## Pages
| Route | What it does |
|---|---|
| `/` | Landing page: Tested vs Untested, badge tiers, salary slabs, fees, roadmap |
| `/talent` | Employer directory with filters (Tested only / All, tier, slab, Tally/Busy, GST/TDS/closing, city) |
| `/candidate/onboarding` | Create profile, then book a live interview (5 slots/day cap) |
| `/candidate/dashboard` | Status, badge, locked slab, notes, skill gaps, self-study / course, re-test |
| `/employer/shortlist` | Shortlist, ₹5,000 unlock, placement fee calculator, hire |
| `/admin/evaluate` | Evaluator scorecard: scores, badge tier, slab, modules, publish |

## Structure
```
src/lib/types.ts     domain types (chapters enum, tiers, scores, candidate, shortlist)
src/lib/config.ts    brand, fees, interview cap, salary slabs, courses
src/lib/seed.ts      14 sample accountants
src/lib/privacy.ts   toPublic(): strips contact unless Tested AND unlocked
src/lib/store.tsx    React context + localStorage persistence and all actions
src/components/      UI pieces (cards, badges, slot picker, nav)
src/app/             pages
```

**Privacy rule:** every employer-facing view goes through `toPublic()`. Untested profiles never carry contact details.

Use "Reset demo data" in the footer to restore the sample data.

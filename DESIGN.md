# DESIGN.md — Arise n shine rentals

The site follows the Nairobi dusk design in commit `532a3c7`: full-bleed vehicle photography, deep navy overlays, warm gold actions and Inter throughout. The rebrand changes the wordmark, not the visual identity.

<!-- impeccable:design-schema 1 -->

## Brand

- Name: Arise n shine rentals.
- Keep the existing car mark and the navy, gold and teal palette.
- Voice: assured, warm and practical. Keep booking actions specific and useful.
- Preserve the WhatsApp-first enquiry flow and KSh per-day fleet pricing.

## Tokens

### Color
- `--ink`: #0a1628 — primary navy
- `--ink-soft`: #1a2a42 — secondary navy
- `--slate`: #5a6a7e — supporting text
- `--muted`: #8a97a8 — helper text
- `--paper`: #eef1f4 — page ground
- `--paper-deep`: #e2e7ed — image ground
- `--white`: #f8fafb — light surface and text
- `--line`: #d5dde8 — borders
- `--gold`: #d4a017 — primary action
- `--gold-deep`: #b5850f — gold hover and emphasis
- `--gold-soft`: #f7edd0 — active surface
- `--teal`: #0d6e6e — supporting accent

### Shape and type
- `--radius`: 10px; `--radius-lg`: 16px
- `--font-display` and `--font-body`: Inter, with system sans-serif fallbacks

## Layout

- Centered container: `min(1120px, calc(100% - 2rem))`
- Header height: 72px desktop / 60px mobile; anchored sections account for the sticky header.
- Breakpoints: 980px for tablet layout, 700px for mobile navigation and the fixed booking bar.
- Mobile: full-viewport hero with bottom-weighted navy veil, scrollable fleet filter chips, stacked card CTAs, notch-safe fixed Call/WhatsApp/Fleet bar, and a full-screen mobile menu.
- The hero is photo-led; the search panel overlaps its lower edge. Fleet and process sections use open layouts rather than nested cards.

## Homepage

- **Header:** Dark translucent over the hero, light after scrolling. Car mark and wordmark left; fleet, process, about, FAQ and contact links; phone and WhatsApp actions; mobile menu.
- **Hero:** Full-bleed `assets/hero-car.jpg` with a navy veil, large brand wordmark, direct headline and fleet/WhatsApp actions.
- **Search:** Floating location, vehicle type and date controls.
- **Promises:** Four concise rental details in a ruled strip.
- **Fleet:** Five dynamically loaded vehicles, category filters, image, price, feature summary, expandable details and availability CTA.
- **Process and terms:** Three booking steps, followed by a dark rental-terms band.
- **Help:** Native FAQ disclosures, about section and contact form.
- **Footer:** Dark ground with company and service links. Mobile has fixed call, WhatsApp and fleet actions.

## Vehicle detail

Show the selected vehicle's image, type, KSh/day rate, specifications, features, description, booking availability, payment guidance and related vehicles. The primary action starts a WhatsApp conversation with the vehicle and selected dates.

## Motion and interaction

- The hero photo has a slow drift; hero copy and `.reveal` sections enter once.
- Fleet images scale subtly on hover; cards lift slightly.
- Buttons, links and form controls have visible focus states.
- Respect `prefers-reduced-motion` for the hero, reveals and hover effects.
- Keep mobile navigation, filters, FAQ, availability and form feedback operable by keyboard.

## Image sources

- Hero and about photography remain in `assets/`.
- Fleet images use the Cloudinary URLs supplied by the business and are referenced directly from `scripts/main.js` and `scripts/vehicle.js`; do not copy them into the repository.
- Preserve descriptive alt text and lazy-load below-fold vehicle images.

# DESIGN.md — Arise n shine rides Car Rental

Canon visual world: category standard executed at full craft. Warm ivory ground, DM Serif Display headlines, Inter body, one blue accent, clean grid, real vehicle photography, whitespace-led rhythm.

<!-- impeccable:design-schema 1 -->

## World

canon — category standard, conventions embraced without irony or smuggled quirk. Quality bar: Turo, Kayak, Booking.com.

## Tokens

### Color
- `--paper`: #faf7f3 — warm ivory page ground
- `--white`: #ffffff — card/surface ground
- `--ink`: #141414 — primary text
- `--ink-2`: #202020 — secondary text
- `--slate`: #62645f — tertiary text
- `--muted`: #8a8a8a — helper/meta text
- `--line`: #dedbd3 — hairlines and borders
- `--accent`: #2563eb — single blue accent (primary actions, active states)
- `--accent-dark`: #1d4ed8 — accent hover state
- `--accent-soft`: #eef3fb — accent tint for badges/marks
- `--gold`: #d4a017 — legacy/thin accent
- `--danger`: #b22234 — error state
- `--danger-soft`: #fdecec — error tint
- `--teal`: #0e8f83 — legacy feature dot
- `--paper-deep`: #f5efe5 — image placeholder ground

### Shadow
- `--shadow-sm`: 0 8px 24px rgba(20, 20, 20, .06) — card elevation
- `--shadow-lg`: 0 24px 70px rgba(20, 20, 20, .12) — hero/image elevation
- `--shadow-press`: 4px 4px 0 rgba(20, 20, 20, .08) — crisp press offset

### Radius
- `--radius`: 12px — standard component rounding
- `--radius-lg`: 20px — hero image / card rounding

### Type
- `--font-display`: "DM Serif Display", Georgia, serif — headlines, prices, emphasis
- `--font-body`: Inter, system-ui, -apple-system, "Segoe UI", sans-serif — body, labels, UI text

## Layout

- Container: `min(1180px, calc(100% - 2rem))`, centered
- Sections: `scroll-margin-top: 84px` for anchor navigation
- More space above a heading than below it; tight groups, generous separation between sections
- Breakpoints: 980px (tablet: 2-col grids), 700px (mobile: single column, sticky mobile booking bar)

## Pages

### index.html — Homepage (persuade)

**Header:** Sticky, ivory ground, hairline bottom. Logo left (Aurora + "Car Rental Nairobi" with blue accent on descriptor). Nav right (Fleet, Services, About, FAQ, Contact). Actions: phone number, WhatsApp ghost button, hamburger. Mobile: overlay nav with nav links, phone, WhatsApp primary button.

**Hero:** Split hero on desktop — copy left, vehicle photography right. Warm ivory ground. Large DM Serif Display headline ("Drive away in style. Choose your ride."), lead subcopy, primary WhatsApp search button + ghost WhatsApp button. Hero search form below (location, car type, pickup/return dates). Hero content enters with staggered fade/translate animation; hero image fades in with scale.

**Trust milestones:** Four inline outcomes (free cancellation, unlimited mileage, pickup anywhere, human support) with accent dots.

**Fleet:** Five vehicle cards in a 3-col grid (2-col tablet, 1-col mobile). Each card: image (16:10), tag, name, KSh price/day, feature list, expandable details (specs + blurb), Details toggle + WhatsApp rent CTA. Cards lift on hover with crisp shadow; images scale gently on hover. Scroll-reveal with stagger.

**Services:** Six service cards in 3-col grid. Side-by-side icon mark + heading (no stacked icon tile). Each: mark (44px), heading, description.

**How it works:** Three numbered process cards (01 Choose your car, 02 Send your dates, 03 Drive with confidence).

**Rental terms:** Two-col layout — copy left, four term chips (Deposit, Insurance, Pickup, Payment) right.

**Testimonials:** Three testimonial cards in 3-col grid.

**FAQ:** Two-col — copy + WhatsApp CTA left, accordion list (native `<details>`) right.

**About:** Two-col — text left (heading, body, check-list), editorial card right ("Every mile starts here.").

**Contact:** Two-col — form left (name, phone, email, message + WhatsApp ghost), info card right (locations, phone, WhatsApp, hours).

**Footer:** Dark ink ground, white text. Logo, company links, service links, copyright + legal links.

**Mobile booking bar:** Fixed bottom bar — Call, WhatsApp (accent), View cars.

### vehicle.html — Vehicle detail page (persuade)

**Header:** Same as homepage (Home, Fleet, Contact + phone/WhatsApp).

**Breadcrumb:** Home › Fleet › Vehicle name.

**Media column:** Main image (16:11) + vertical thumbnails (click to swap).

**Info column:** Tag, DM Serif Display title, KSh price/day, status, primary WhatsApp CTA button (large), ghost email CTA, availability notice, Specs, Features, About this vehicle, Payment (M-Pesa Paybill/Till).

**Related vehicles:** Three related cards below (image, name, price/day).

## Motion grammar

One authored moment per surface, not scattered effects:

- **Hero entrance:** Staggered fade + translateY(24px) for kicker/headline/subcopy/actions/form; hero image fades in with translate/scale. All elements animate once on load.
- **Scroll reveal:** `.reveal` elements fade + translateY(22px) into view via IntersectionObserver, with staggered delays (70–350ms).
- **Fleet card hover:** Card lifts `translateY(-4px)` with shadow; image scales to 1.05×. `cubic-bezier(.2,.8,.2,1)`.
- **Button press:** Crisp offset shadow `translate(2px, 2px)` with `box-shadow: 0 0 0` — no smooth easing on active state.
- **Focus:** 3px outline offset, accent-tinted.
- **`prefers-reduced-motion`:** All animations and transitions reduced to 0.01ms; reveals default to visible; hero animations disabled; hover image scale disabled.

## Components

### Buttons
- `.btn`: uppercase, letter-spaced, 2px border, 0 radius, press translate + shadow
- `.btn-primary`: accent fill, white text, shadow
- `.btn-ghost`: transparent fill, hairline border, ink text
- `.btn-wa-lg`: large WhatsApp CTA (56px min-height)

### Cards
- `.car-card`: image-first fleet card, hairline border, 0 radius on images (sharp), lift + shadow on hover
- `.service-card`: side-by-side mark + heading, hairline border
- `.process-card`: numbered process step with accent mark

### Forms
- `.form-field`: label (uppercase, tracked, small), input/select (48px min-height, hairline border, 10px radius)
- Focus: accent-tinted 3px outline

## Accessibility

- Focus-visible outlines on all interactive elements
- Semantic sections and landmarks (header, nav, main, section, footer)
- Native `<details>` for FAQ disclosure
- Associated labels on all form fields
- `aria-label` on icon buttons and hamburger
- `scroll-margin-top` for anchor navigation
- `prefers-reduced-motion` respected
- `loading="lazy"` on below-fold images; `loading="eager"` on hero

## Asset provenance

Hero and fleet imagery are existing `.webp`/`.jpg` assets in `assets/`. No new rasters were generated in this pass; real photography should replace placeholders when supplied by the business. Every shipping raster carries its provenance (source path in `assets/`).

## Compliance

Craft-floor checks: contrast ≥4.5:1 body / ≥3:1 large (detector-verified); shadows carry offset + soft blur; spacing hierarchy observed; display type ≤6rem; tracking ≥-0.04em; one authored motion moment; hover/disabled/focus states present; copy is product language; every brief requirement present and findable within seconds.

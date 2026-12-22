# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mixed travellers in and around Nairobi, Kenya: business travellers (airport pickup at JKIA or Wilson, short-term hire for meetings), families and leisure tourists (safari, upcountry and mountain getaways, family trips), and Nairobi locals needing short-term city hire for errands and commutes. Primary job: find the right car for the trip, confirm availability and pricing quickly, and book with a human over WhatsApp without rental-counter friction.

## Product Purpose

Arise n shine rides Car Rental lets visitors browse a small Nairobi fleet (Economy, Midsize, SUV, Luxury, Minivan), see transparent KSh day rates, check availability for dates and pickup location, and start a booking on WhatsApp. It also captures contact enquiries and serves a vehicle detail page with specs, features, payment info and related vehicles. Success means a traveller lands on the site, finds an available car for their dates, and messages the business on WhatsApp to confirm.

## Positioning

Flexible, human-led car hire in Nairobi: transparent KSh pricing with no hidden fees, free cancellation up to 24 hours before pickup, unlimited mileage, pickup and delivery at JKIA, Wilson Airport, Westlands, Nairobi CBD, Karen, Eastleigh and doorstep, and real-person support on WhatsApp, phone or email. The differentiator is the WhatsApp-first booking conversation with confirmed price and deposit before any payment, not a generic self-service checkout.

## Operating Context

Visitors arrive on mobile or desktop, often mid-trip, and expect to WhatsApp the business directly. The site is static HTML/CSS/JS deployable on Vercel, with optional serverless API routes (/api/vehicles, /api/availability, /api/leads) backed by Postgres when DATABASE_URL is set; the frontend falls back to local fleet data when the API is unavailable. Payments are offline (M-Pesa Paybill/Till or bank transfer), with details confirmed on WhatsApp before any money is sent. An admin dashboard at /admin/ manages vehicles, bookings and leads with staff sign-in.

## Capabilities and Constraints

Confirmed functionality: five vehicle types with name, type, price per day, tag, features, specs and blurb; homepage hero search form (location, car type, pickup/return dates); fleet grid with expandable detail cards and WhatsApp rent links; services, how-it-works, rental terms, testimonials, FAQ and contact sections; vehicle detail page with main image, thumbnails, specs, features, description, payment info and related vehicles; mobile booking bar with Call/WhatsApp/View cars; sticky header with nav, phone and WhatsApp actions; scroll-reveal and hero entrance motion respecting prefers-reduced-motion.
Constraints: no real photos were produced (image generation previously returned credential errors; gradient placeholders are in place); booking and payment happen off-site via WhatsApp/M-Pesa, not on the site; prices are KSh per day; the site is Nairobi-only. Undecided: canonical fleet photography, M-Pesa Paybill/Till verification status.

## Brand Commitments

Name: Arise n shine rides Car Rental (fictional). Keep the existing Aurora mark; per plan.md increase spacing between mark and wordmark and use the orange accent only on the location descriptor. Voice: assured, warm and practical. Headlines are direct and visual ("Take the scenic route."); CTAs are specific ("Check availability on WhatsApp."); avoid empty superlatives and unsupported scale claims.

## Evidence on Hand

index.html (homepage), vehicle.html + scripts/vehicle.js (vehicle detail), admin/index.html + styles/admin.css (admin dashboard), styles/style.css (site styles incl. a transitional editorial theme), scripts/main.js (fleet, search, contact form, cursor), assets/ (favicon, hero and fleet images, gradients as placeholders), plan.md (editorial redesign direction), reference-notes.md (DevStudio and Sakanya visual references), README.md (structure, admin roles, auth, production config, image placeholder note).

## Product Principles

1. Lead with the trip and the vehicle, not generic rental-company language.
2. Use editorial whitespace and large type to make the brand feel premium.
3. Keep booking actions persistent and obvious, especially WhatsApp on mobile.
4. Animate transitions with restrained, purposeful movement that respects reduced-motion preferences.

## Accessibility & Inclusion

No formal standard established. In-code signals: focus-visible outlines on all interactive elements, semantic sections and landmarks, native <details> for FAQ disclosure, associated labels on form fields, scroll-margin for anchor navigation, reduced-motion media query disabling nonessential transitions, and aria labels on icon buttons and the hamburger menu.

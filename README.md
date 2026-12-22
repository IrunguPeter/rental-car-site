# Arise n shine rides Car Rental

Static website for the fictional rental car company **Arise n shine rides Car Rental** — hero, features, fleet with expandable car cards, services, testimonials carousel, FAQ, contact form and footer.

## Structure

- `index.html` — the public fleet and customer enquiry page
- `vehicle.html`, `scripts/vehicle.js` — reusable vehicle detail page and WhatsApp enquiry flow
- `admin/index.html` — the admin dashboard (see below)
- `api/leads.js` — validates, stores, lists, and updates customer enquiries; optionally notifies the owner through Resend
- `styles/style.css`, `styles/admin.css` — site + admin styles (Space Grotesk + Inter from Google Fonts, fall back to system fonts)
- `scripts/main.js`, `scripts/vehicle.js`, `scripts/admin.js` — site, vehicle detail, and admin behavior
- `assets/favicon.svg` — favicon

## Admin dashboard (`admin/index.html`)

The admin page lets you:

- **Add or edit vehicles** — name, type (Economy/Midsize/SUV/Luxury/Minivan), price per day, photos (upload) and availability status
- **See which vehicles are rented** — badges show each vehicle as **Rented** (with a "Rented until …" note), **Upcoming** or **Available**
- **Record bookings** — vehicle + start/return dates; cancel bookings in the bookings table
- **Utilization by vehicle type** — fraction of each vehicle type currently rented
- **At a glance stats** — total vehicles, rented now, available, upcoming, booked days, utilization

Vehicle, booking, invoice and enquiry data is stored in the configured Postgres database. The admin interface is at `/admin/` and requires a staff sign-in.

### Roles

- **Admin** — full access: vehicles, bookings, invoices, team accounts, role changes, password resets and the activity log.
- **Worker** — can sign in, view the fleet and bookings, and create or cancel bookings for customers. Vehicle, invoice and team management are hidden.

### Authentication

Sessions are server-side, stored as SHA-256 hashes in `admin_sessions`, and sent to the browser in an HttpOnly, SameSite=Strict cookie. Passwords are hashed with scrypt. Login attempts are rate limited per account and per IP, with a 30-minute lockout after repeated failures. Mutations require a same-origin custom header.

Set `SITE_URL` to the exact public origin (for example `https://rental-car-site-eta.vercel.app`). `ADMIN_SESSION_HOURS` optionally controls session lifetime (1–168 hours, default 8).

### Create or reset staff accounts

```bash
node scripts/create-admin.mjs <email> <password> <admin|worker> "Full Name"
```

Admins can also create accounts, change roles, disable accounts and reset passwords from the **Team accounts** section of the dashboard.

## Run locally

```bash
cd /home/peter/projects/rental-car-site
python3 -m http.server 8000
# open http://localhost:8000/ (main site) and http://localhost:8000/admin/ (admin dashboard)
```

## Production configuration

Set `DATABASE_URL` (or `POSTGRES_URL`) for the Postgres connection. Set `ADMIN_API_KEY` in the deployment environment to protect booking, invoice and vehicle write operations; the admin dashboard will request the key once and keep it in session storage for that browser tab. Set `SITE_URL` to the exact public origin so enquiry CORS responses are restricted to the live site.

## Images

Car photos were planned as generated assets, but the image tool returned "Invalid credential" errors in this session, so the site uses clean gradient placeholders with car emoji (economy 🚗, midsize 🚘, SUV 🚙, luxury 🚕, minivan 🚐, hero 🚘). Replace the `card-img` / `hero-car` / `about-img` placeholder blocks with `<img>` tags to add real photos.

## Customer enquiry workflow

- Fleet cards link to clean vehicle pages such as `/vehicles/toyota-rav4`.
- Vehicle pages show pricing, specifications, an availability disclaimer, payment-safety copy, and a pre-filled WhatsApp enquiry.
- The admin dashboard includes a lead inbox with status updates and direct WhatsApp follow-up links.
- The admin dashboard includes a month-by-month booking calendar grouped by vehicle.
- New leads are stored in Postgres immediately. To email the owner after each submission, configure `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `LEAD_NOTIFICATION_EMAIL` in the deployment environment. If those variables are not configured, lead capture still works and the lead remains visible in the dashboard.

Payment details should only be published after the business supplies the verified M-Pesa Paybill or Till number. Until then, the site instructs customers to confirm availability and payment details on WhatsApp before sending money.

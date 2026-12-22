(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);

  const VEHICLE_IMAGES = {
    "toyota-vitz": "assets/toyota-vitz.webp",
    "nissan-tiida": "assets/nissan-tiida.webp",
    "toyota-rav4": "assets/toyota-rav4.webp",
    "toyota-prado": "assets/toyota-prado.webp",
    "toyota-hiace": "assets/toyota-vitz.webp"
  };

  const TYPE_META = {
    economy: {
      tag: "City runs",
      features: ["Air conditioning", "Easy to park", "Fuel efficient", "Free fuel policy"],
      specs: { Passengers: "4", Luggage: "3 bags", Transmission: "Automatic", Mileage: "Unlimited" },
      blurb: "A fuel-efficient pick for Nairobi city runs, quick errands and everyday commutes."
    },
    midsize: {
      tag: "Cruising comfort",
      features: ["Roomy cabin and trunk", "Automatic transmission", "Bluetooth audio", "Free fuel policy"],
      specs: { Passengers: "5", Luggage: "4 bags", Transmission: "Automatic", Mileage: "Unlimited" },
      blurb: "Solid for couples, friends or small families — passenger room and a trunk that holds your gear."
    },
    suv: {
      tag: "Upcountry ready",
      features: ["High clearance", "Roof rails", "Extra cargo room", "Free fuel policy"],
      specs: { Passengers: "5", Luggage: "6 bags", Transmission: "Automatic", Mileage: "Unlimited" },
      blurb: "Taller ride height for rougher roads. Great for family trips and mountain getaways."
    },
    luxury: {
      tag: "Premium ride",
      features: ["Premium interior", "Premium sound", "Driver assistance", "Climate control"],
      specs: { Passengers: "4", Luggage: "5 bags", Transmission: "Automatic", Mileage: "Unlimited" },
      blurb: "Refined materials and comfort features that make every mile feel effortless."
    },
    minivan: {
      tag: "Group travel",
      features: ["Seats up to 7", "Sliding side doors", "ISOFIX anchors", "USB charging"],
      specs: { Passengers: "7", Luggage: "8 bags", Transmission: "Automatic", Mileage: "Unlimited" },
      blurb: "Roomy family option with easy loading — ideal for groups and airport transfers."
    }
  };

  const FALLBACK_FLEET = [
    { id: "economy", name: "Toyota Vitz", type: "Economy", price: 2500 },
    { id: "midsize", name: "Nissan Tiida", type: "Midsize", price: 3800 },
    { id: "suv", name: "Toyota RAV4", type: "SUV", price: 7500 },
    { id: "luxury", name: "Toyota Prado", type: "Luxury", price: 12000 },
    { id: "minivan", name: "Toyota Hiace", type: "Minivan", price: 8500 }
  ];

  let bookedVehicleIds = [];

  function normalizeType(type) {
    return String(type || "economy").toLowerCase().trim();
  }

  function slugify(value) {
    return String(value || "vehicle").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function formatPrice(price) {
    const n = Number(price) || 0;
    return "KSh " + n.toLocaleString("en-KE");
  }

  async function fetchAvailability(startDate, endDate) {
    try {
      const response = await fetch(
        "/api/availability?start_date=" + encodeURIComponent(startDate) +
        "&end_date=" + encodeURIComponent(endDate)
      );
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data.booked_vehicle_ids) ? data.booked_vehicle_ids : [];
    } catch (_) {
      return [];
    }
  }

  function updateWhatsAppLinks(message) {
    const url = "https://wa.me/254722461400?text=" + encodeURIComponent(message);
    document.querySelectorAll('a[href^="https://wa.me/254722461400"]').forEach((link) => {
      link.href = url;
    });
  }

  function toast(message) {
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    el.setAttribute("role", "status");
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("visible"));
    setTimeout(() => el.classList.remove("visible"), 2800);
    setTimeout(() => el.remove(), 3200);
  }

  function metaFor(type) {
    return TYPE_META[normalizeType(type)] || TYPE_META.economy;
  }

  function buildCard(vehicle, bookedIds) {
    const type = normalizeType(vehicle.type);
    const meta = metaFor(type);
    const vehicleName = String(vehicle.name || "Vehicle");
    const vehicleSlug = slugify(vehicleName);
    const vehicleId = String(vehicle.id || vehicleSlug);
    const priceLabel = formatPrice(vehicle.price);
    const isBooked = bookedIds.includes(vehicleId);
    const cardImage = VEHICLE_IMAGES[vehicleSlug] || meta.image || "assets/fleet-suv.jpg";
    const article = document.createElement("article");
    article.className = "car-card reveal" + (isBooked ? " is-booked" : "");
    article.dataset.card = type;
    article.dataset.name = vehicleName;
    article.dataset.id = vehicleId;

    const cardImg = document.createElement("div");
    cardImg.className = "card-img";
    const img = document.createElement("img");
    img.src = cardImage;
    img.alt = vehicleName;
    img.width = 1200;
    img.height = 825;
    img.loading = "lazy";
    const badge = document.createElement("span");
    badge.className = "card-badge";
    badge.textContent = isBooked ? "Already booked" : meta.tag;
    badge.style.background = isBooked ? "var(--danger-soft)" : "rgba(248, 250, 251, .92)";
    badge.style.color = isBooked ? "var(--danger)" : "var(--ink)";
    cardImg.append(img, badge);

    const bookedOverlay = document.createElement("div");
    bookedOverlay.className = "card-booked-overlay";
    bookedOverlay.style.position = "absolute";
    bookedOverlay.style.top = "1rem";
    bookedOverlay.style.right = "1rem";
    bookedOverlay.style.zIndex = "10";
    bookedOverlay.style.background = "var(--danger)";
    bookedOverlay.style.color = "#fff";
    bookedOverlay.style.padding = ".35rem .6rem";
    bookedOverlay.style.borderRadius = "6px";
    bookedOverlay.style.fontSize = ".7rem";
    bookedOverlay.style.fontWeight = "800";
    bookedOverlay.style.letterSpacing = ".06em";
    bookedOverlay.textContent = "Already booked for your dates";
    if (isBooked) cardImg.appendChild(bookedOverlay);

    const cardBody = document.createElement("div");
    cardBody.className = "card-body";
    const title = document.createElement("h3");
    title.textContent = vehicleName;

    const price = document.createElement("p");
    price.className = "card-price";
    price.textContent = priceLabel + " ";
    const priceUnit = document.createElement("span");
    priceUnit.className = "card-price-unit";
    priceUnit.textContent = "/ day";
    price.appendChild(priceUnit);

    const featuresList = document.createElement("ul");
    featuresList.className = "card-features";
    meta.features.forEach((f) => {
      const li = document.createElement("li");
      li.textContent = f;
      featuresList.appendChild(li);
    });

    const details = document.createElement("div");
    details.className = "card-details";
    const specsGrid = document.createElement("div");
    specsGrid.className = "card-details-specs";
    Object.entries(meta.specs).forEach(([label, value]) => {
      const spec = document.createElement("div");
      spec.className = "spec";
      const specLabel = document.createElement("span");
      specLabel.className = "spec-label";
      specLabel.textContent = label;
      const specVal = document.createElement("strong");
      specVal.textContent = value;
      spec.append(specLabel, specVal);
      specsGrid.appendChild(spec);
    });
    const blurb = document.createElement("p");
    blurb.className = "card-details-text";
    blurb.textContent = meta.blurb;
    details.append(specsGrid, blurb);

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const toggleBtn = document.createElement("button");
    toggleBtn.className = "card-toggle";
    toggleBtn.type = "button";
    toggleBtn.textContent = "Details";
    const rentLink = document.createElement("a");
    rentLink.className = "card-rent btn btn-primary" + (isBooked ? " btn-disabled" : "");
    rentLink.href = "vehicle.html?id=" + vehicleSlug;
    rentLink.dataset.car = vehicleName;
    rentLink.dataset.price = priceLabel;
    rentLink.textContent = isBooked ? "Already booked" : "Check Availability on WhatsApp";
    if (isBooked) {
      rentLink.style.opacity = "0.6";
      rentLink.style.pointerEvents = "none";
    }
    actions.append(toggleBtn, rentLink);

    cardBody.append(title, price, featuresList, details, actions);
    article.append(cardImg, cardBody);

    return article;
  }

  function bindCardInteractions(root) {
    root.querySelectorAll(".car-card").forEach((card) => {
      const btn = card.querySelector(".card-toggle");
      if (btn) {
        btn.addEventListener("click", () => {
          const open = card.classList.toggle("expanded");
          btn.textContent = open ? "Hide details" : "Details";
        });
      }
    });

    root.querySelectorAll(".card-rent").forEach((link) => {
      link.addEventListener("click", (e) => {
        const car = link.getAttribute("data-car") || "vehicle";
        const pickup = byId("pickup") ? byId("pickup").value.trim() : "";
        const ret = byId("return") ? byId("return").value.trim() : "";
        const locationEl = byId("location");
        const location = locationEl ? locationEl.value : "";

        const locationLabels = {
          jkia: "JKIA Airport",
          wilson: "Wilson Airport",
          westlands: "Westlands",
          cbd: "Nairobi CBD",
          karen: "Karen",
          eastleigh: "Eastleigh"
        };
        const locationLabel = location ? (locationLabels[location] || location) : "";

        const parts = ["Hi, I’m interested in the " + car + "."];
        if (pickup || ret) {
          parts.push("Dates: " + (pickup || "—") + " to " + (ret || "—") + ".");
        }
        if (locationLabel) {
          parts.push("Pickup: " + locationLabel + ".");
        }
        parts.push("Kindly confirm if it’s still available before I proceed. Thank you!");
        const message = parts.join(" ");

        const href = link.getAttribute("href") || ("vehicle.html?id=" + slugify(car));
        const qs = [];
        if (pickup) qs.push("pickup=" + encodeURIComponent(pickup));
        if (ret) qs.push("return=" + encodeURIComponent(ret));
        if (location) qs.push("location=" + encodeURIComponent(location));
        const finalHref = href + (href.includes("?") ? "&" : "?") + qs.join("&");
        link.href = finalHref;

        link.setAttribute("aria-label", "Check availability for " + car + " on WhatsApp");
        link.dataset.message = message;
      });
    });
  }

  function observeReveals(scope) {
    if (!("IntersectionObserver" in window)) {
      scope.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    scope.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  }

  function renderFleet(vehicles, bookedIds) {
    const grid = byId("fleet-grid");
    const status = byId("fleet-status");
    if (!grid) return;

    grid.innerHTML = "";
    vehicles.forEach((v) => grid.appendChild(buildCard(v, bookedIds || [])));
    bindCardInteractions(grid);
    observeReveals(grid);

    const bookedCount = (bookedIds || []).length;
    if (status) {
      if (bookedCount > 0) {
        status.textContent =
          vehicles.length + " vehicle" + (vehicles.length === 1 ? "" : "s") + " — " +
          bookedCount + " already booked for your dates.";
      } else {
        status.textContent =
          vehicles.length + " vehicle" + (vehicles.length === 1 ? "" : "s") + " available to enquire.";
      }
    }
  }

  async function loadFleet(bookedIds) {
    const status = byId("fleet-status");
    if (status) status.textContent = "Loading fleet…";

    try {
      const response = await fetch("/api/vehicles");
      if (!response.ok) throw new Error("Fleet unavailable");
      const rows = await response.json();
      const available = (Array.isArray(rows) ? rows : []).filter(
        (v) => !["archived", "unavailable"].includes(String(v.status || "available").toLowerCase())
      );
      if (!available.length) throw new Error("Empty fleet");
      renderFleet(available, bookedIds);
    } catch (_) {
      renderFleet(FALLBACK_FLEET, bookedIds);
      if (status) status.textContent = "Showing our core Nairobi fleet.";
    }
  }

  // Filters
  const filters = byId("fleet-filters");
  if (filters) {
    filters.addEventListener("click", (e) => {
      const chip = e.target.closest(".filter-chip");
      if (!chip) return;
      const filter = chip.dataset.filter || "all";
      filters.querySelectorAll(".filter-chip").forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-selected", active ? "true" : "false");
      });
      document.querySelectorAll(".car-card").forEach((card) => {
        const show = filter === "all" || card.dataset.card === filter;
        card.classList.toggle("is-hidden", !show);
      });
    });
  }

  // Mobile navigation
  const hamburger = byId("hamburger");
  const mobileNav = byId("mobile-nav");
  if (hamburger && mobileNav) {
    const close = () => {
      mobileNav.classList.remove("open");
      hamburger.setAttribute("aria-expanded", "false");
      mobileNav.setAttribute("aria-hidden", "true");
    };
    const toggle = () => {
      const open = mobileNav.classList.toggle("open");
      hamburger.setAttribute("aria-expanded", open ? "true" : "false");
      mobileNav.setAttribute("aria-hidden", open ? "false" : "true");
    };
    hamburger.addEventListener("click", toggle);
    document.addEventListener("click", (e) => {
      if (mobileNav.classList.contains("open") && !hamburger.contains(e.target) && !mobileNav.contains(e.target)) {
        close();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  }

  // Sticky header
  const header = byId("site-header");
  const updateHeader = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 40);
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  // Scroll reveal for static sections
  observeReveals(document);

  // Hero search form
  const searchForm = byId("search-form");
  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const pickup = byId("pickup").value.trim();
      const ret = byId("return").value.trim();
      const locationEl = byId("location");
      const location = locationEl.value;
      const locationLabel = locationEl.selectedOptions && locationEl.selectedOptions[0]
        ? locationEl.selectedOptions[0].textContent
        : location;
      const carType = normalizeType(byId("carType").value || "all");

      if (!pickup || !ret) {
        toast("Pick a pickup and return date to search cars.");
        (pickup ? byId("return") : byId("pickup")).focus();
        return;
      }
      if (new Date(ret) <= new Date(pickup)) {
        toast("Your return date must be after your pickup date.");
        byId("return").focus();
        return;
      }
      if (!location) {
        toast("Choose a pickup location.");
        byId("location").focus();
        return;
      }

      // Fetch availability for selected dates and mark booked vehicles
      bookedVehicleIds = await fetchAvailability(pickup, ret);
      loadFleet(bookedVehicleIds);

      if (filters) {
        const chip = filters.querySelector('[data-filter="' + (carType === "all" ? "all" : carType) + '"]')
          || filters.querySelector('[data-filter="all"]');
        if (chip) chip.click();
      }

      document.querySelectorAll(".car-card").forEach((c) => c.classList.remove("selected"));
      const match = carType === "all"
        ? document.querySelector(".car-card:not(.is-hidden)")
        : document.querySelector('.car-card[data-card="' + carType + '"]:not(.is-hidden)');
      if (match) match.classList.add("selected");

      const selectedLabel = match ? match.dataset.name || match.querySelector("h3")?.textContent : "a car";
      updateWhatsAppLinks(
        "Hi Arise n shine rides, I’d like to check availability for " +
          selectedLabel +
          " from " +
          pickup +
          " to " +
          ret +
          " in " +
          locationLabel +
          "."
      );
      const bookedCount = bookedVehicleIds.length;
      if (bookedCount > 0) {
        toast("Showing " + (carType === "all" ? "available" : carType) + " cars — " + bookedCount + " already booked for your dates.");
      } else {
        toast("Showing " + (carType === "all" ? "available" : carType) + " cars for your dates.");
      }
      const fleet = byId("fleet");
      if (fleet) fleet.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Contact form
  const contactForm = byId("contact-form");
  const status = byId("form-status");
  if (contactForm && status) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(contactForm));
      if (data.website) return;
      if (!data.name || !data.phone || !data.message) {
        status.textContent = "Please fill in your name, phone number and message.";
        return;
      }
      const submit = contactForm.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      status.textContent = "Sending your enquiry…";

      fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name.trim(),
          phone: data.phone.trim(),
          email: (data.email || "").trim(),
          message: data.message.trim()
        })
      })
        .then(async (response) => {
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "Unable to send enquiry");
          status.textContent = "Thanks, " + data.name + "! Your enquiry is in. We’ll contact you shortly to confirm availability before any payment.";
          contactForm.reset();
        })
        .catch((error) => {
          status.textContent = error.message + ". Please use WhatsApp for a faster reply.";
        })
        .finally(() => {
          if (submit) submit.disabled = false;
        });
    });
  }

  // ---------- Custom cursor follower ----------
  (function initCursor() {
    const dot = document.querySelector(".cursor-dot");
    const outline = document.querySelector(".cursor-outline");
    if (!dot || !outline) return;

    let mouse = { x: 0, y: 0 };
    let pos = { x: 0, y: 0 };
    let speed = 0.18; // lag factor for the outline (lower = more lag)

    // Interactive elements that trigger the hover state
    const hoverables = document.querySelectorAll(
      "a, button, .filter-chip, .car-card, .card-toggle, .card-rent, input, select, textarea"
    );

    function setCursorPosition(el, x, y) {
      el.style.left = x + "px";
      el.style.top = y + "px";
    }

    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      setCursorPosition(dot, mouse.x, mouse.y);
    });

    // Smooth lag for the outline using requestAnimationFrame
    function animate() {
      const dx = mouse.x - pos.x;
      const dy = mouse.y - pos.y;
      pos.x += dx * speed;
      pos.y += dy * speed;
      setCursorPosition(outline, pos.x, pos.y);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    // Hover state toggling
    hoverables.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        document.body.classList.add("cursor-hover");
      });
      el.addEventListener("mouseleave", () => {
        document.body.classList.remove("cursor-hover");
      });
    });
  })();

  loadFleet();
})();

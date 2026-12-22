(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);

  // Rich content for each vehicle (images, features, specs, blurb)
  // Keyed by slug. Falls back to type-based meta if slug not found.
  const VEHICLE_DATA = {
    "toyota-vitz": {
      name: "Toyota Vitz",
      type: "Economy",
      tag: "Nairobi city runs",
      image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Vitz.jpg",
      images: ["https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Vitz.jpg"],
      features: [
        "Centre armrest with cup holder",
        "Split-folding rear seat",
        "Two key fobs"
      ],
      specs: {
        Passengers: "4",
        Luggage: "3 bags",
        Transmission: "Automatic",
        Mileage: "Unlimited",
        "Seat positions": "2"
      },
      blurb: "A practical choice for Nairobi city runs, quick errands and everyday commutes."
    },
    "nissan-tiida": {
      name: "Nissan Tiida",
      type: "Midsize",
      tag: "Cruising comfort",
      image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Tiida.jpg",
      images: ["https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Tiida.jpg"],
      features: [
        "More roomy cabin and trunk",
        "Automatic transmission",
        "Sunroof",
        "Bluetooth audio with USB ports"
      ],
      specs: {
        Passengers: "5",
        Luggage: "4 bags",
        Transmission: "Automatic",
        Mileage: "Unlimited",
        "Seat positions": "4"
      },
      blurb: "A solid choice for couples, friends or small families traveling together — plenty of passenger room and a trunk that holds your gear without a struggle."
    },
    "toyota-rav4": {
      name: "Toyota RAV4",
      type: "SUV",
      tag: "Upcountry and safari ready",
      image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Rav4.jpg",
      images: ["https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Rav4.jpg"],
      features: [
        "High clearance, off-road capable",
        "Roof rails with cargo boxes",
        "Terrain assist mode",
        "More cargo room than a sedan"
      ],
      specs: {
        Passengers: "5",
        Luggage: "6 bags",
        Transmission: "Automatic",
        Mileage: "Unlimited",
        "Seat positions": "4"
      },
      blurb: "Taller ride height and bigger wheels handle rougher roads with ease, and the extra cargo room means every bag and cooler fits. Great for family trips and mountain getaways."
    },
    "toyota-prado": {
      name: "Toyota Prado",
      type: "Luxury",
      tag: "Premium ride",
      image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Prado.jpg",
      images: ["https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Prado.jpg"],
      features: [
        "Premium semi-aniline leather seats",
        "Premium sound system",
        "Driver assistance features",
        "Tinted privacy glass",
        "Automatic climate control"
      ],
      specs: {
        Passengers: "4",
        Luggage: "5 bags",
        Transmission: "Automatic",
        Mileage: "Unlimited",
        "Seat positions": "4"
      },
      blurb: "A premium interior, refined materials and a suite of comfort features designed to make every mile of your trip feel effortless and smooth."
    },
    "toyota-hiace": {
      name: "Toyota Hiace",
      type: "Minivan",
      tag: "Family and group travel",
      image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Hiace.jpg",
      images: ["https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Hiace.jpg"],
      features: [
        "Seats up to 7 passengers",
        "Sliding side doors for easy loading",
        "ISOFIX child seat anchors",
        "Sunroof & USB charging ports"
      ],
      specs: {
        Passengers: "7",
        Luggage: "8 bags",
        Transmission: "Automatic",
        Mileage: "Unlimited",
        "Seat positions": "7"
      },
      blurb: "The roomy family option — plenty of seating, a flat load floor for groceries and gear, and sliding doors that make loading with a loaded stroller simple."
    }
  };

  const ALL_VEHICLES = [
    { slug: "toyota-vitz", name: "Toyota Vitz", type: "Economy", price: 2500, image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Vitz.jpg" },
    { slug: "nissan-tiida", name: "Nissan Tiida", type: "Midsize", price: 3800, image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Tiida.jpg" },
    { slug: "toyota-rav4", name: "Toyota RAV4", type: "SUV", price: 7500, image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Rav4.jpg" },
    { slug: "toyota-prado", name: "Toyota Prado", type: "Luxury", price: 10000, image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Prado.jpg" },
    { slug: "toyota-hiace", name: "Toyota Hiace", type: "Minivan", price: 8500, image: "https://res.cloudinary.com/sbval34y/image/upload/v1797933536/Hiace.jpg" }
  ];

  const MPESA_PAYBILL = "Confirmed on WhatsApp";
  const MPESA_TILL = "Confirmed on WhatsApp";

  function slugify(value) {
    return String(value || "vehicle")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function formatPrice(price) {
    const n = Number(price) || 0;
    return "KSh " + n.toLocaleString("en-KE");
  }

  function formatDateForWhatsApp(isoDate) {
    if (!isoDate) return "";
    const d = new Date(isoDate + "T00:00:00");
    if (isNaN(d)) return isoDate;
    return d.toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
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

  function buildWhatsAppMessage(vehicle, params) {
    const parts = ["Hi, I'm interested in the " + vehicle.name + "."];

    if (params.pickup || params.return) {
      const pickupLabel = params.pickup ? formatDateForWhatsApp(params.pickup) : "—";
      const returnLabel = params.return ? formatDateForWhatsApp(params.return) : "—";
      parts.push("Dates: " + pickupLabel + " to " + returnLabel + ".");
    }

    if (params.location) {
      const locationLabels = {
        jkia: "JKIA Airport",
        wilson: "Wilson Airport",
        westlands: "Westlands",
        cbd: "Nairobi CBD",
        karen: "Karen",
        eastleigh: "Eastleigh"
      };
      const locationLabel = locationLabels[params.location] || params.location;
      parts.push("Pickup: " + locationLabel + ".");
    }

    parts.push("Kindly confirm if it's still available before I proceed. Thank you!");
    return parts.join(" ");
  }

  function buildWhatsAppUrl(vehicle, params) {
    const message = buildWhatsAppMessage(vehicle, params);
    return "https://wa.me/254722461400?text=" + encodeURIComponent(message);
  }

  function updateMetaTags(vehicle, canonicalUrl) {
    const title = vehicle.name + " car hire in Nairobi | Arise n shine rentals";
    const desc = "Hire the " + vehicle.name + " (" + vehicle.type + ") in Nairobi for KSh " +
      vehicle.price + " per day. Ask Arise n shine rentals to confirm availability on WhatsApp.";

    document.title = title;
    byId("vehicle-page-title").textContent = title;
    byId("vehicle-meta-desc").content = desc;
    byId("vehicle-canonical").href = canonicalUrl;

    const ogTitle = byId("vehicle-og-title");
    const ogDesc = byId("vehicle-og-desc");
    const ogImage = byId("vehicle-og-image");
    const ogUrl = byId("vehicle-og-url");

    if (ogTitle) ogTitle.content = title;
    if (ogDesc) ogDesc.content = desc;
    if (ogImage) ogImage.content = vehicle.image;
    if (ogUrl) ogUrl.content = canonicalUrl;
  }

  function renderVehicle(vehicle, params) {
    // Breadcrumb
    const breadcrumb = byId("breadcrumb-car-name");
    if (breadcrumb) breadcrumb.textContent = vehicle.name;

    // Header info
    const tagEl = byId("vehicle-tag");
    const titleEl = byId("vehicle-title");
    const priceEl = byId("vehicle-price");
    const statusEl = byId("vehicle-status");
    const descEl = byId("vehicle-description");

    if (tagEl) tagEl.textContent = vehicle.tag || vehicle.type;
    if (titleEl) titleEl.textContent = vehicle.name;
    if (priceEl) priceEl.textContent = formatPrice(vehicle.price);
    if (statusEl) {
      statusEl.textContent = "Available for enquiry";
      statusEl.style.color = "var(--teal)";
      statusEl.style.fontWeight = "700";
    }
    if (descEl) descEl.textContent = vehicle.blurb || "";

    // Main image
    const mainImageEl = byId("vehicle-main-image");
    if (mainImageEl && vehicle.image) {
      mainImageEl.innerHTML = '<img src="' + vehicle.image +
        '" alt="' + vehicle.name + '" loading="eager" />';
    }

    // Thumbnails
    const thumbsEl = byId("vehicle-thumbs");
    if (thumbsEl && vehicle.images && vehicle.images.length > 1) {
      thumbsEl.innerHTML = "";
      vehicle.images.forEach((src, i) => {
        const thumb = document.createElement("img");
        thumb.src = src;
        thumb.alt = vehicle.name + " " + (i + 1);
        thumb.style.width = "100%";
        thumb.style.height = "72px";
        thumb.style.objectFit = "cover";
        thumb.style.borderRadius = "8px";
        thumb.style.marginBottom = "0.5rem";
        thumb.style.cursor = "pointer";
        thumb.style.opacity = i === 0 ? "1" : "0.6";
        thumb.style.border = i === 0 ? "2px solid var(--gold)" : "1px solid var(--line)";
        thumb.addEventListener("click", () => {
          const mainImg = mainImageEl.querySelector("img");
          if (mainImg) mainImg.src = src;
          thumbsEl.querySelectorAll("img").forEach((t, j) => {
            t.style.opacity = j === i ? "1" : "0.6";
            t.style.border = j === i ? "2px solid var(--gold)" : "1px solid var(--line)";
          });
        });
        thumbsEl.appendChild(thumb);
      });
    } else if (thumbsEl) {
      thumbsEl.innerHTML = "";
    }

    // Specs
    const specsEl = byId("vehicle-specs");
    if (specsEl && vehicle.specs) {
      specsEl.innerHTML = "";
      Object.entries(vehicle.specs).forEach(([label, value]) => {
        const spec = document.createElement("div");
        spec.className = "spec";
        spec.style.display = "flex";
        spec.style.justifyContent = "space-between";
        spec.style.padding = "0.5rem 0";
        spec.style.borderBottom = "1px solid var(--line)";
        const labelSpan = document.createElement("span");
        labelSpan.className = "spec-label";
        labelSpan.textContent = label;
        labelSpan.style.color = "var(--slate)";
        labelSpan.style.fontSize = "0.8rem";
        const valSpan = document.createElement("strong");
        valSpan.textContent = value;
        valSpan.style.color = "var(--ink)";
        spec.append(labelSpan, valSpan);
        specsEl.appendChild(spec);
      });
    }

    // Features
    const featuresEl = byId("vehicle-features");
    if (featuresEl && vehicle.features) {
      featuresEl.innerHTML = "";
      vehicle.features.forEach((f) => {
        const li = document.createElement("li");
        li.textContent = f;
        li.style.color = "var(--slate)";
        li.style.fontSize = "0.9rem";
        li.style.paddingLeft = "1rem";
        li.style.position = "relative";
        li.style.marginBottom = "0.3rem";
        const dot = document.createElement("span");
        dot.style.position = "absolute";
        dot.style.left = "0";
        dot.style.top = "0.6em";
        dot.style.width = "6px";
        dot.style.height = "6px";
        dot.style.borderRadius = "50%";
        dot.style.background = "var(--teal)";
        li.insertBefore(dot, li.firstChild);
        featuresEl.appendChild(li);
      });
    }

    // WhatsApp CTA
    const waBtn = byId("vehicle-whatsapp-btn");
    const mobileWaBar = byId("mobile-whatsapp-bar");
    const mobileWaLink = byId("mobile-whatsapp-link");
    const headerWa = byId("header-whatsapp");

    if (waBtn) {
      waBtn.href = buildWhatsAppUrl(vehicle, params);
    }
    if (mobileWaBar) {
      mobileWaBar.href = buildWhatsAppUrl(vehicle, params);
    }
    if (mobileWaLink) {
      mobileWaLink.href = buildWhatsAppUrl(vehicle, params);
    }
    if (headerWa) {
      headerWa.href = buildWhatsAppUrl(vehicle, params);
    }

    // Availability state: block WhatsApp if already booked for selected dates
    if (vehicle.isBooked) {
      [waBtn, mobileWaBar, mobileWaLink, headerWa].forEach((el) => {
        if (el) {
          el.style.opacity = "0.6";
          el.style.pointerEvents = "none";
        }
      });
      if (waBtn) waBtn.textContent = "Already booked for your dates";
      const notice = byId("vehicle-availability-notice");
      if (notice) {
        notice.innerHTML = '<strong style="color:var(--danger);">Already booked.</strong> This vehicle is not available for your selected dates. Kindly WhatsApp us to check alternative vehicles or different dates.';
        notice.style.background = "var(--danger-soft)";
        notice.style.borderColor = "var(--danger)";
      }
    }

    // Payment info
    const paybillEl = byId("mpesa-paybill");
    const tillEl = byId("mpesa-till");
    if (paybillEl) paybillEl.textContent = MPESA_PAYBILL;
    if (tillEl) tillEl.textContent = MPESA_TILL;

    // Canonical URL
    const canonicalUrl = window.location.origin + window.location.pathname +
      "?id=" + encodeURIComponent(vehicle.slug || slugify(vehicle.name));
    updateMetaTags(vehicle, canonicalUrl);

    // Related vehicles (exclude current)
    const relatedGrid = byId("related-grid");
    if (relatedGrid) {
      relatedGrid.innerHTML = "";
      const related = ALL_VEHICLES.filter(
        (v) => v.slug !== (vehicle.slug || slugify(vehicle.name))
      ).slice(0, 3);

      related.forEach((v) => {
        const card = document.createElement("a");
        card.href = "vehicle.html?id=" + v.slug;
        card.className = "related-card";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.textDecoration = "none";
        card.style.color = "inherit";

        card.innerHTML =
          '<div class="related-img" style="aspect-ratio: 16/11; border-radius: var(--radius-lg); overflow: hidden; background: var(--paper-deep); margin-bottom: 0.75rem;">' +
          '<img src="' + v.image + '" alt="' + v.name + '" style="width:100%; height:100%; object-fit: cover;" loading="lazy" />' +
          "</div>" +
          '<div style="flex: 1;">' +
          '<h3 style="margin: 0 0 0.4rem; font-size: 1rem; color: var(--ink);">' + v.name + "</h3>" +
          '<p style="margin: 0; font-weight: 800; color: var(--ink); font-size: 1.1rem;">' +
          formatPrice(v.price) + ' <span style="font-weight: 500; font-size: 0.8rem; color: var(--slate);">/ day</span></p>' +
          "</div>";

        relatedGrid.appendChild(card);
      });
    }

    // Show content
    const loading = byId("vehicle-loading");
    const content = byId("vehicle-content");
    if (loading) loading.hidden = true;
    if (content) content.hidden = false;
  }

  async function loadVehicle() {
    const slugParam = getQueryParam("id");
    const params = {
      pickup: getQueryParam("pickup"),
      return: getQueryParam("return"),
      location: getQueryParam("location")
    };

    if (!slugParam) {
      toast("No vehicle specified.");
      return;
    }

    // Try API first for price/status, fall back to local data
    let apiVehicle = null;
    try {
      const response = await fetch("/api/vehicles");
      if (response.ok) {
        const rows = await response.json();
        if (Array.isArray(rows)) {
          apiVehicle = rows.find((v) =>
            slugify(v.name) === slugParam || String(v.id) === slugParam
          );
        }
      }
    } catch (_) {
      // API unavailable, use local data
    }

    const local = VEHICLE_DATA[slugParam] ||
      VEHICLE_DATA[Object.keys(VEHICLE_DATA).find((k) => slugify(VEHICLE_DATA[k].name) === slugParam)] ||
      null;

    if (!local && !apiVehicle) {
      toast("Vehicle not found.");
      return;
    }

    // Merge: local data for rich content, API for price/status/images if available
    const apiImages = apiVehicle && Array.isArray(apiVehicle.images)
      ? apiVehicle.images.filter((u) => typeof u === "string" && u.startsWith("https://"))
      : [];
    const vehicle = {
      slug: slugParam,
      name: local ? local.name : (apiVehicle ? apiVehicle.name : "Vehicle"),
      type: local ? local.type : (apiVehicle ? apiVehicle.type : ""),
      tag: local ? local.tag : "",
      image: apiImages[0] || (local ? local.image : "assets/fleet-suv.jpg"),
      images: apiImages.length ? apiImages : (local ? local.images : []),
      features: local ? local.features : [],
      specs: local ? local.specs : {},
      blurb: local ? local.blurb : "",
      price: apiVehicle ? apiVehicle.price : (local ? (ALL_VEHICLES.find((v) => v.slug === slugParam) || {}).price || 0 : 0),
      apiId: apiVehicle ? apiVehicle.id : null,
      isBooked: false
    };

    // Check availability for selected dates
    if (params.pickup && params.return && vehicle.apiId) {
      try {
        const availResponse = await fetch(
          "/api/availability?start_date=" + encodeURIComponent(params.pickup) +
          "&end_date=" + encodeURIComponent(params.return)
        );
        if (availResponse.ok) {
          const availData = await availResponse.json();
          if (Array.isArray(availData.booked_vehicle_ids)) {
            vehicle.isBooked = availData.booked_vehicle_ids.includes(vehicle.apiId);
          }
        }
      } catch (_) {
        // Availability check failed, proceed without blocking
      }
    }

    renderVehicle(vehicle, params);
  }

  // ---------- Mobile nav ----------
  (function initMobileNav() {
    const hamburger = byId("hamburger");
    const mobileNav = byId("mobile-nav");
    if (!hamburger || !mobileNav) return;

    const close = () => {
      mobileNav.classList.remove("open");
      hamburger.setAttribute("aria-expanded", "false");
      hamburger.setAttribute("aria-label", "Open menu");
      mobileNav.setAttribute("aria-hidden", "true");
      document.body.classList.remove("nav-open");
    };
    const toggle = () => {
      const open = mobileNav.classList.toggle("open");
      hamburger.setAttribute("aria-expanded", open ? "true" : "false");
      hamburger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mobileNav.setAttribute("aria-hidden", open ? "false" : "true");
      document.body.classList.toggle("nav-open", open);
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
  })();

  // ---------- Custom cursor follower ----------
  (function initCursor() {
    const dot = document.querySelector(".cursor-dot");
    const outline = document.querySelector(".cursor-outline");
    if (!dot || !outline) return;

    let mouse = { x: 0, y: 0 };
    let pos = { x: 0, y: 0 };
    let speed = 0.18;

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

    function animate() {
      const dx = mouse.x - pos.x;
      const dy = mouse.y - pos.y;
      pos.x += dx * speed;
      pos.y += dy * speed;
      setCursorPosition(outline, pos.x, pos.y);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    hoverables.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        document.body.classList.add("cursor-hover");
      });
      el.addEventListener("mouseleave", () => {
        document.body.classList.remove("cursor-hover");
      });
    });
  })();

  loadVehicle();
})();

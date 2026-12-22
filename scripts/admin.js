(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const API = "/api";
  const GLYPH = { Economy: "🚗", Midsize: "🚘", SUV: "🚙", Luxury: "🚕", Minivan: "🚐" };
  const TYPE_ORDER = ["Economy", "Midsize", "SUV", "Luxury", "Minivan"];

  let vehicles = [];
  let bookings = [];
  let invoices = [];
  let leads = [];
  let currentUser = null;
  let calendarMonth = "";

  // ---------- API helpers ----------
  async function api(path, opts = {}) {
    const headers = {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...opts.headers,
    };
    const res = await fetch(API + path, { ...opts, headers, credentials: "include", cache: "no-store" });

    if (res.status === 401) {
      showLogin("Your session has ended. Please sign in again.");
      throw new Error("Authentication required");
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Request failed (" + res.status + ")");
    }
    if (res.status === 204) return null;
    return res.json();
  }

  // ---------- Authentication ----------
  function showLogin(message) {
    currentUser = null;
    byId("admin-app").hidden = true;
    byId("auth-screen").hidden = false;
    const error = byId("login-error");
    error.textContent = message || "";
    error.hidden = !message;
    byId("login-password").value = "";
  }

  function showApp(user) {
    currentUser = user;
    byId("auth-screen").hidden = true;
    byId("admin-app").hidden = false;
    byId("account-label").textContent = (user.name || user.email) + " · " + (user.role === "admin" ? "Admin" : "Worker");

    const isAdmin = user.role === "admin";
    document.querySelectorAll(".admin-only").forEach((el) => { el.hidden = !isAdmin; });

    loadLeads();
    if (isAdmin) {
      loadUsers();
      loadActivity();
    }
  }

  async function boot() {
    try {
      const session = await api("/auth/me");
      showApp(session.user);
      await init();
    } catch (err) {
      if (!currentUser) showLogin("");
    }
  }

  async function loadVehicles() {
    vehicles = await api("/vehicles");
    return vehicles;
  }

  async function createVehicle(data) {
    const v = await api("/vehicles", {
      method: "POST",
      body: JSON.stringify(data),
    });
    vehicles.unshift(v);
    return v;
  }

  async function updateVehicle(id, data) {
    const v = await api("/vehicles?id=" + id, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const idx = vehicles.findIndex((x) => x.id === v.id);
    if (idx >= 0) vehicles[idx] = v;
    return v;
  }

  async function deleteVehicle(id) {
    await api("/vehicles?id=" + id, { method: "DELETE" });
    vehicles = vehicles.filter((x) => x.id !== id);
  }

  async function loadBookings() {
    bookings = await api("/bookings");
    return bookings;
  }

  async function createBooking(data) {
    const b = await api("/bookings", {
      method: "POST",
      body: JSON.stringify(data),
    });
    bookings.unshift(b);
    return b;
  }

  async function deleteBooking(id) {
    await api("/bookings?id=" + id, { method: "DELETE" });
    bookings = bookings.filter((x) => x.id !== id);
  }

  async function loadInvoices() {
    invoices = await api("/invoices");
    return invoices;
  }

  async function createInvoice(data) {
    const inv = await api("/invoices", {
      method: "POST",
      body: JSON.stringify(data),
    });
    invoices.unshift(inv);
    return inv;
  }

  async function updateInvoice(id, data) {
    const inv = await api("/invoices?id=" + id, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const idx = invoices.findIndex((x) => x.id === inv.id);
    if (idx >= 0) invoices[idx] = inv;
    return inv;
  }

  async function deleteInvoice(id) {
    await api("/invoices?id=" + id, { method: "DELETE" });
    invoices = invoices.filter((x) => x.id !== id);
  }

  // ---------- Leads ----------
  async function loadLeads() {
    try {
      leads = await api("/leads");
      renderLeads();
    } catch (err) { toast(err.message); }
  }

  async function updateLeadStatus(lead, status) {
    try {
      const updated = await api("/leads?id=" + lead.id, { method: "PATCH", body: JSON.stringify({ status }) });
      const index = leads.findIndex((item) => item.id === updated.id);
      if (index >= 0) leads[index] = updated;
      renderLeads();
      toast("Lead marked " + status + ".");
    } catch (err) { toast(err.message); }
  }

  function renderLeads() {
    const tbody = byId("leads-tbody");
    const empty = byId("leads-empty");
    if (!tbody || !empty) return;
    tbody.innerHTML = "";
    empty.hidden = leads.length > 0;
    leads.forEach((lead) => {
      const row = document.createElement("tr");
      const received = document.createElement("td"); received.textContent = fmtStamp(lead.created_at);
      const customer = document.createElement("td"); customer.textContent = lead.name || "—";
      const contact = document.createElement("td"); contact.className = "lead-contact";
      const phone = document.createElement("a"); phone.href = "tel:" + lead.phone; phone.textContent = lead.phone;
      contact.appendChild(phone);
      if (lead.email) { const email = document.createElement("a"); email.href = "mailto:" + lead.email; email.textContent = lead.email; contact.appendChild(email); }
      const message = document.createElement("td"); message.className = "lead-message"; message.textContent = lead.message || "—";
      const status = document.createElement("td");
      const select = document.createElement("select"); select.className = "lead-status-select";
      ["new", "contacted", "converted", "closed"].forEach((value) => { const option = document.createElement("option"); option.value = value; option.textContent = value.charAt(0).toUpperCase() + value.slice(1); option.selected = value === lead.status; select.appendChild(option); });
      select.addEventListener("change", () => updateLeadStatus(lead, select.value)); status.appendChild(select);
      const actions = document.createElement("td");
      const wa = document.createElement("a"); wa.className = "btn small settle"; wa.href = "https://wa.me/" + String(lead.phone).replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent("Hi " + lead.name + ", this is Arise n shine rentals. We received your vehicle enquiry and are checking availability."); wa.target = "_blank"; wa.rel = "noopener"; wa.textContent = "WhatsApp"; actions.appendChild(wa);
      row.append(received, customer, contact, message, status, actions); tbody.appendChild(row);
    });
  }

  // ---------- Team & activity ----------
  async function loadUsers() {
    try {
      const data = await api("/admin/users");
      renderUsers(data.users || []);
    } catch (err) {
      toast(err.message);
    }
  }

  async function loadActivity() {
    try {
      const data = await api("/admin/activity");
      renderActivity(data.events || []);
    } catch (err) {
      toast(err.message);
    }
  }

  function renderUsers(users) {
    const tbody = byId("users-tbody");
    const empty = byId("users-empty");
    tbody.innerHTML = "";
    empty.hidden = users.length > 0;

    users.forEach((user) => {
      const row = document.createElement("tr");

      const name = document.createElement("td");
      name.textContent = user.full_name || "—";
      row.appendChild(name);

      const email = document.createElement("td");
      email.textContent = user.email;
      row.appendChild(email);

      const role = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge badge--" + (user.role === "admin" ? "available" : "upcoming");
      badge.textContent = user.role === "admin" ? "Admin" : "Worker";
      role.appendChild(badge);
      row.appendChild(role);

      const lastLogin = document.createElement("td");
      lastLogin.textContent = user.last_login_at ? fmtStamp(user.last_login_at) : "Never";
      row.appendChild(lastLogin);

      const access = document.createElement("td");
      access.textContent = user.is_active
        ? "Active" + (user.active_sessions ? " · " + user.active_sessions + " session" + (user.active_sessions > 1 ? "s" : "") : "")
        : "Disabled";
      row.appendChild(access);

      const actions = document.createElement("td");
      const resetBtn = document.createElement("button");
      resetBtn.className = "btn small edit";
      resetBtn.type = "button";
      resetBtn.textContent = "Reset password";
      resetBtn.title = "Set a new password for this user";
      resetBtn.addEventListener("click", () => resetUserPassword(user));
      actions.appendChild(resetBtn);

      const roleBtn = document.createElement("button");
      roleBtn.className = "btn small archive";
      roleBtn.type = "button";
      roleBtn.textContent = user.role === "admin" ? "Make worker" : "Make admin";
      roleBtn.title = "Change this user's role";
      roleBtn.addEventListener("click", () => changeUserRole(user));
      actions.appendChild(roleBtn);

      const toggleBtn = document.createElement("button");
      toggleBtn.className = "btn small danger";
      toggleBtn.type = "button";
      toggleBtn.textContent = user.is_active ? "Disable" : "Enable";
      toggleBtn.title = user.is_active ? "Disable this account" : "Enable this account";
      toggleBtn.addEventListener("click", () => toggleUserActive(user));
      actions.appendChild(toggleBtn);

      row.appendChild(actions);
      tbody.appendChild(row);
    });
  }

  function renderActivity(events) {
    const tbody = byId("activity-tbody");
    const empty = byId("activity-empty");
    tbody.innerHTML = "";
    empty.hidden = events.length > 0;

    events.forEach((event) => {
      const row = document.createElement("tr");
      const when = document.createElement("td");
      when.textContent = fmtStamp(event.created_at);
      const who = document.createElement("td");
      who.textContent = event.actor_email || "System";
      const action = document.createElement("td");
      action.textContent = event.action;
      const details = document.createElement("td");
      details.textContent = event.entity + (event.details && Object.keys(event.details).length ? " · " + JSON.stringify(event.details) : "");
      row.append(when, who, action, details);
      tbody.appendChild(row);
    });
  }

  // ---------- Date helpers ----------
  function toISOLocal(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function todayStr() { return toISOLocal(new Date()); }
  function parseDate(s) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "").trim());
    if (!match) return null;
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return isNaN(d) ? null : d;
  }
  function fmtDate(s) {
    const d = parseDate(s);
    if (!d) return String(s);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function fmtStamp(s) {
    const d = new Date(s);
    if (isNaN(d)) return String(s || "—");
    return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function daysBetween(start, end) {
    const a = parseDate(start), b = parseDate(end);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000) + 1;
  }
  function isBookingClosed(b) {
    return !b || b.status === "cancelled" || b.status === "completed";
  }
  function isActive(b) {
    if (isBookingClosed(b)) return false;
    const today = parseDate(todayStr());
    const start = parseDate(b.start_date);
    const end = parseDate(b.end_date);
    return !!today && !!start && !!end && start <= today && today <= end;
  }
  function bookingDisplayStatus(b) {
    if (b && b.status === "cancelled") return "Cancelled";
    if (isActive(b)) return "Active";
    const end = parseDate(b.end_date);
    const today = parseDate(todayStr());
    if ((b && b.status === "completed") || (end && today && end < today)) return "Completed";
    return "Upcoming";
  }
  function invoiceStatusLabel(inv) {
    if (inv.status === 'settled') return { label: 'Settled', badge: 'settled' };
    if (inv.status === 'overdue') return { label: 'Overdue', badge: 'overdue' };
    return { label: 'Pending', badge: 'pending' };
  }
  function addDays(s, n) {
    const d = parseDate(s);
    if (!d) return s;
    d.setDate(d.getDate() + n);
    return toISOLocal(d);
  }

  // ---------- Toast ----------
  function toast(message) {
    const el = byId("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("visible");
    setTimeout(() => el.classList.remove("visible"), 2600);
  }

  // ---------- Status & stats ----------
  function vehicleStatus(v) {
    if (v.status === "archived") return { label: "Archived", badge: "archived", note: "Hidden from the rental fleet." };
    const active = bookings.find((b) => Number(b.vehicle_id) === Number(v.id) && isActive(b));
    if (active) return { label: "Rented", badge: "rented", note: "Rented until " + fmtDate(active.end_date) };
    const today = parseDate(todayStr());
    const upcoming = bookings.find((b) => !isBookingClosed(b) && Number(b.vehicle_id) === Number(v.id) && parseDate(b.start_date) > today);
    if (upcoming) return { label: "Upcoming", badge: "upcoming", note: "Booked from " + fmtDate(upcoming.start_date) };
    return { label: "Available", badge: "available", note: "Ready for new bookings" };
  }

  function statTotals() {
    const nonArchived = vehicles.filter((v) => v.status !== "archived");
    const statuses = vehicles.map(vehicleStatus);
    const rented = statuses.filter((s) => s.label === "Rented").length;
    return {
      total: vehicles.length,
      rented,
      available: statuses.filter((s) => s.label === "Available").length,
      upcoming: statuses.filter((s) => s.label === "Upcoming").length,
      bookedDays: bookings.reduce((n, b) => n + daysBetween(b.start_date, b.end_date), 0),
      utilization: nonArchived.length ? Math.round((rented / nonArchived.length) * 100) : 0,
    };
  }

  // ---------- Rendering: stats ----------
  function renderStats() {
    const totals = statTotals();
    const items = [
      ["Total vehicles", totals.total],
      ["Rented now", totals.rented],
      ["Available", totals.available],
      ["Upcoming", totals.upcoming],
      ["Booked days", totals.bookedDays],
      ["Utilization", totals.utilization + "%"],
    ];
    const grid = byId("stats-grid");
    grid.innerHTML = "";
    items.forEach(([label, value]) => {
      const card = document.createElement("div");
      card.className = "stat-card";
      card.innerHTML = '<span class="stat-label">' + label + '</span><span class="stat-value">' + value + "</span>";
      grid.appendChild(card);
    });
  }

  // ---------- Rendering: vehicles ----------
  function renderVehicleGrid() {
    const grid = byId("vehicle-grid");
    grid.innerHTML = "";
    vehicles.forEach((v) => grid.appendChild(renderVehicleCard(v)));
    if (!vehicles.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "No vehicles yet — add one above.";
      grid.appendChild(p);
    }
  }

  function renderVehicleCard(v) {
    const st = vehicleStatus(v);
    const card = document.createElement("article");
    card.className = "vehicle-card";

    const typeName = String(v.type || "Economy");
    const imgWrap = document.createElement("div");
    imgWrap.className = "vehicle-card-image";
    const coverUrl = Array.isArray(v.images) && v.images[0] ? String(v.images[0]) : "";
    if (coverUrl) {
      const img = document.createElement("img");
      img.src = coverUrl;
      img.alt = v.name || "Vehicle";
      img.loading = "lazy";
      imgWrap.appendChild(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "vehicle-placeholder card-img card-img--" + typeName.toLowerCase();
      const span = document.createElement("span");
      span.className = "car-glyph";
      span.textContent = GLYPH[typeName] || "🚗";
      ph.appendChild(span);
      imgWrap.appendChild(ph);
    }

    const body = document.createElement("div");
    body.className = "vehicle-card-body";

    const head = document.createElement("div");
    head.className = "vehicle-head";
    const h3 = document.createElement("h3");
    h3.textContent = v.name;
    const badge = document.createElement("span");
    badge.className = "badge badge--" + st.badge;
    badge.textContent = st.label;
    head.append(h3, badge);

    const price = document.createElement("p");
    price.className = "vehicle-price";
    price.textContent = "KSh " + v.price + " / day";

    const note = document.createElement("p");
    note.className = "vehicle-note";
    note.textContent = st.note;

    body.append(head, price, note);

    if (currentUser && currentUser.role === "admin") {
      const actions = document.createElement("div");
      actions.className = "vehicle-actions";
      const editBtn = document.createElement("button");
      editBtn.className = "btn small edit";
      editBtn.type = "button";
      editBtn.textContent = "Edit";
      editBtn.title = "Edit this vehicle";
      editBtn.addEventListener("click", () => editVehicle(v));
      const archiveBtn = document.createElement("button");
      archiveBtn.className = "btn small archive";
      archiveBtn.type = "button";
      archiveBtn.textContent = v.status === "archived" ? "Restore" : "Archive";
      archiveBtn.title = v.status === "archived" ? "Restore this vehicle" : "Archive this vehicle";
      archiveBtn.addEventListener("click", () => archiveVehicle(v));
      const delBtn = document.createElement("button");
      delBtn.className = "btn small danger";
      delBtn.type = "button";
      delBtn.textContent = "Delete";
      delBtn.title = "Delete this vehicle";
      delBtn.addEventListener("click", () => deleteVehicleConfirm(v));
      actions.append(editBtn, archiveBtn, delBtn);
      body.appendChild(actions);
    }

    card.append(imgWrap, body);
    return card;
  }

  async function archiveVehicle(v) {
    try {
      await updateVehicle(v.id, { status: v.status === "archived" ? "available" : "archived" });
      toast(v.status === "archived" ? "Vehicle restored." : "Vehicle archived.");
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  }

  async function deleteVehicleConfirm(v) {
    if (!confirm("Delete " + v.name + "?")) return;
    try {
      await deleteVehicle(v.id);
      toast("Vehicle deleted.");
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  }

  function editVehicle(v) {
    byId("vehicle-id").value = v.id;
    byId("name").value = v.name;
    byId("type").value = v.type;
    byId("price").value = v.price;
    byId("status").value = v.status;
    vehicleImages = Array.isArray(v.images) ? v.images.filter((u) => typeof u === "string" && u.startsWith("https://")) : [];
    renderImageList();
    byId("save-btn").textContent = "Save Vehicle";
    byId("cancel-btn").hidden = false;
    byId("vehicle-form").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // ---------- Rendering: bookings ----------
  function renderBookings() {
    const tbody = byId("bookings-tbody");
    const empty = byId("bookings-empty");
    tbody.innerHTML = "";
    empty.hidden = bookings.length > 0;
    bookings.forEach((b) => {
      const vehicle = vehicles.find((v) => Number(v.id) === Number(b.vehicle_id));
      const row = document.createElement("tr");
      const cells = [
        vehicle ? vehicle.name : "Vehicle #" + b.vehicle_id,
        b.customer_name || "—",
        fmtDate(b.start_date) + " – " + fmtDate(b.end_date),
        daysBetween(b.start_date, b.end_date) + " days",
        bookingDisplayStatus(b),
      ];
      cells.forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        row.appendChild(td);
      });
      const actions = document.createElement("td");
      const cancelBtn = document.createElement("button");
      cancelBtn.className = "btn small danger";
      cancelBtn.type = "button";
      cancelBtn.textContent = "Cancel";
      cancelBtn.title = "Cancel this booking";
      cancelBtn.addEventListener("click", () => cancelBooking(b));
      actions.appendChild(cancelBtn);
      row.appendChild(actions);
      tbody.appendChild(row);
    });
  }

  async function cancelBooking(b) {
    if (!confirm("Cancel booking for " + (b.customer_name) + "?")) return;
    try {
      await deleteBooking(b.id);
      toast("Booking cancelled.");
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  }

  // ---------- Rendering: invoices ----------
  function renderInvoices() {
    const tbody = byId("invoices-tbody");
    const empty = byId("invoices-empty");
    tbody.innerHTML = "";
    empty.hidden = invoices.length > 0;
    invoices.forEach((inv) => {
      const booking = bookings.find((b) => Number(b.id) === Number(inv.booking_id));
      const vehicle = booking ? vehicles.find((v) => Number(v.id) === Number(booking.vehicle_id)) : null;
      const st = invoiceStatusLabel(inv);
      const row = document.createElement("tr");
      const cells = [
        "INV-" + String(inv.id).padStart(4, "0"),
        vehicle ? vehicle.name : "Vehicle #" + (booking ? booking.vehicle_id : "-"),
        inv.customer_name || (booking ? booking.customer_name : "-"),
        "KSh " + inv.amount,
        fmtDate(inv.due_date),
      ];
      cells.forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        row.appendChild(td);
      });
      // status cell with toggle
      const statusTd = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge badge--" + st.badge;
      badge.textContent = st.label;
      const settleBtn = document.createElement("button");
      settleBtn.className = "btn small settle";
      settleBtn.type = "button";
      settleBtn.textContent = inv.status === "settled" ? "Unsettle" : "Mark Settled";
      settleBtn.title = inv.status === "settled" ? "Mark this invoice as unpaid" : "Mark this invoice as paid";
      settleBtn.addEventListener("click", () => toggleSettled(inv));
      statusTd.append(badge, document.createElement("br"), settleBtn);
      row.appendChild(statusTd);

      const actions = document.createElement("td");
      const delBtn = document.createElement("button");
      delBtn.className = "btn small danger";
      delBtn.type = "button";
      delBtn.textContent = "Delete";
      delBtn.title = "Delete this invoice";
      delBtn.addEventListener("click", () => deleteInvoiceConfirm(inv));
      actions.appendChild(delBtn);
      row.appendChild(actions);

      tbody.appendChild(row);
    });
  }

  async function toggleSettled(inv) {
    const nextStatus = inv.status === "settled" ? "pending" : "settled";
    try {
      await updateInvoice(inv.id, { status: nextStatus });
      toast("Invoice " + (nextStatus === "settled" ? "marked settled." : "marked unsettled."));
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  }

  async function deleteInvoiceConfirm(inv) {
    if (!confirm("Delete invoice INV-" + String(inv.id).padStart(4, "0") + "?")) return;
    try {
      await deleteInvoice(inv.id);
      toast("Invoice deleted.");
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  }

  function renderBookingVehicleOptions() {
    const select = byId("booking-vehicle");
    select.innerHTML = '<option value="">— Choose a vehicle —</option>';
    vehicles.forEach((v) => {
      const o = document.createElement("option");
      o.value = v.id;
      o.textContent = v.name + (v.status === "archived" ? " (Archived)" : " — KSh " + v.price + "/day");
      select.appendChild(o);
    });
  }

  function renderUtilization() {
    const list = byId("utilization-list");
    if (!list) return;
    list.innerHTML = "";
    const extraTypes = vehicles
      .map((v) => v.type)
      .filter((t) => t && !TYPE_ORDER.includes(t));
    const types = [...TYPE_ORDER, ...new Set(extraTypes)];

    types.forEach((type) => {
      const ofType = vehicles.filter((v) => v.type === type && v.status !== "archived");
      const rented = ofType.filter((v) => vehicleStatus(v).label === "Rented").length;
      const pct = ofType.length ? Math.round((rented / ofType.length) * 100) : 0;

      const item = document.createElement("div");
      item.className = "util-item";

      const head = document.createElement("div");
      head.className = "util-head";
      const name = document.createElement("span");
      name.className = "util-name";
      name.textContent = type;
      const num = document.createElement("span");
      num.className = "util-num";
      num.textContent = rented + " / " + ofType.length + " ";
      const pctEl = document.createElement("span");
      pctEl.className = "util-pct";
      pctEl.textContent = "(" + pct + "%)";
      num.appendChild(pctEl);
      head.append(name, num);

      const bar = document.createElement("div");
      bar.className = "util-bar";
      const fill = document.createElement("div");
      fill.className = "util-fill";
      fill.style.width = pct + "%";
      bar.appendChild(fill);

      item.append(head, bar);
      list.appendChild(item);
    });
  }

  function renderCalendar() {
    const wrap = byId("booking-calendar");
    if (!wrap) return;
    const month = calendarMonth || todayStr().slice(0, 7);
    const [year, monthNum] = month.split("-").map(Number);
    const days = new Date(year, monthNum, 0).getDate();
    const today = todayStr();
    const table = document.createElement("table"); table.className = "booking-calendar";
    const head = document.createElement("tr");
    const vehicleHead = document.createElement("th"); vehicleHead.className = "calendar-vehicle"; vehicleHead.textContent = "Vehicle"; head.appendChild(vehicleHead);
    for (let day = 1; day <= days; day++) { const th = document.createElement("th"); th.className = "calendar-day"; const date = month + "-" + String(day).padStart(2, "0"); th.textContent = day; if (date === today) th.classList.add("is-today"); head.appendChild(th); }
    table.appendChild(head);
    vehicles.filter((v) => v.status !== "archived").forEach((vehicle) => {
      const row = document.createElement("tr"); const name = document.createElement("td"); name.className = "calendar-vehicle"; name.textContent = vehicle.name; row.appendChild(name);
      for (let day = 1; day <= days; day++) {
        const date = month + "-" + String(day).padStart(2, "0"); const cell = document.createElement("td"); cell.className = "calendar-day";
        const booking = bookings.find((b) => Number(b.vehicle_id) === Number(vehicle.id) && !["cancelled", "completed"].includes(b.status) && b.start_date <= date && b.end_date >= date);
        if (booking) { cell.classList.add("booked"); cell.title = (booking.customer_name || "Booking") + " · " + fmtDate(booking.start_date) + " to " + fmtDate(booking.end_date); cell.textContent = "•"; if (booking.start_date === date) cell.classList.add("booked-start"); if (booking.end_date === date) cell.classList.add("booked-end"); }
        else if (date === today) cell.classList.add("is-today");
        row.appendChild(cell);
      }
      table.appendChild(row);
    });
    wrap.innerHTML = ""; wrap.appendChild(table);
    const legend = document.createElement("p"); legend.className = "calendar-legend"; legend.textContent = "● Booked · Gold edge marks the booking start/end · Today is highlighted"; wrap.appendChild(legend);
  }

  function renderAll() {
    renderCalendar();
    renderLeads();
    renderStats();
    renderVehicleGrid();
    renderBookingVehicleOptions();
    renderInvoiceBookingOptions();
    renderBookings();
    renderUtilization();
    renderInvoices();
  }

  async function resetUserPassword(user) {
    const password = window.prompt("New temporary password for " + (user.full_name || user.email) + " (at least 12 characters):");
    if (!password) return;
    if (password.length < 12) { toast("Use at least 12 characters."); return; }
    try {
      await api("/admin/users/password", { method: "POST", body: JSON.stringify({ user_id: user.id, new_password: password }) });
      toast("Password updated. " + (user.full_name || user.email) + " must sign in again.");
      loadActivity();
    } catch (err) {
      toast(err.message);
    }
  }

  async function changeUserRole(user) {
    const role = user.role === "admin" ? "worker" : "admin";
    if (!confirm("Make " + (user.full_name || user.email) + " a " + role + "?")) return;
    try {
      await api("/admin/users?id=" + user.id, { method: "PUT", body: JSON.stringify({ role }) });
      toast("Role updated.");
      loadUsers();
      loadActivity();
    } catch (err) {
      toast(err.message);
    }
  }

  async function toggleUserActive(user) {
    if (!confirm((user.is_active ? "Disable" : "Enable") + " access for " + (user.full_name || user.email) + "?")) return;
    try {
      await api("/admin/users?id=" + user.id, { method: "PUT", body: JSON.stringify({ is_active: !user.is_active }) });
      toast(user.is_active ? "Account disabled." : "Account enabled.");
      loadUsers();
      loadActivity();
    } catch (err) {
      toast(err.message);
    }
  }

  // ---------- State & init ----------
  let initialized = false;
  async function init() {
    try {
      await loadVehicles();
      await loadBookings();
      // Invoices are admin-only on the API — skip for workers so their dashboard still loads.
      if (currentUser && currentUser.role === "admin") {
        await loadInvoices();
      } else {
        invoices = [];
      }
      await loadLeads();
      renderAll();
      initialized = true;
    } catch (err) {
      toast("Failed to load data: " + err.message);
      console.error(err);
    }
  }

  // ---------- Vehicle form ----------
  function resetVehicleForm() {
    byId("vehicle-id").value = "";
    byId("name").value = "";
    byId("type").value = "Economy";
    byId("price").value = "";
    byId("status").value = "available";
    byId("save-btn").textContent = "Add Vehicle";
    byId("cancel-btn").hidden = true;
    clearImagePreviews();
  }

  byId("vehicle-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = byId("vehicle-id").value.trim();
    const name = byId("name").value.trim();
    const type = byId("type").value;
    const price = parseFloat(byId("price").value.trim());
    const status = byId("status").value;

    if (!name) { toast("Enter a vehicle name."); byId("name").focus(); return; }
    if (!Number.isFinite(price) || price < 0) { toast("Enter a valid price per day."); byId("price").focus(); return; }

    if (uploadingCount > 0) { toast("Wait for photo uploads to finish before saving."); return; }

    try {
      const payload = { name, type, price, status, images: vehicleImages };
      if (id) {
        await updateVehicle(id, payload);
        toast("Vehicle " + name + " saved.");
      } else {
        await createVehicle(payload);
        toast("Vehicle " + name + " added.");
      }
      resetVehicleForm();
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  });

  byId("cancel-btn").addEventListener("click", () => resetVehicleForm());

  // ---------- Cloudinary direct photo uploads ----------
  const MAX_VEHICLE_IMAGES = 8;
  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
  let vehicleImages = [];
  let uploadingCount = 0;

  function setUploadingState(delta) {
    uploadingCount = Math.max(0, uploadingCount + delta);
    const uploadBtn = byId("upload-btn");
    const saveBtn = byId("save-btn");
    if (uploadBtn) {
      uploadBtn.disabled = uploadingCount > 0;
      uploadBtn.textContent = uploadingCount > 0 ? "Uploading…" : "Upload photos";
    }
    if (saveBtn) saveBtn.disabled = uploadingCount > 0;
  }

  function clearImagePreviews() {
    vehicleImages = [];
    renderImageList();
    byId("vehicle-image-input").value = "";
  }

  function renderImageList() {
    const wrap = byId("image-previews");
    wrap.innerHTML = "";
    vehicleImages.forEach((url, index) => {
      const item = document.createElement("div");
      item.className = "image-preview";
      if (index === 0) item.title = "Cover photo";
      const img = document.createElement("img");
      img.src = url;
      img.alt = index === 0 ? "Cover photo" : "Vehicle photo " + (index + 1);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "preview-remove";
      remove.setAttribute("aria-label", "Remove photo");
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        vehicleImages.splice(index, 1);
        renderImageList();
      });
      item.append(img, remove);
      wrap.appendChild(item);
    });
  }

  async function uploadFileToCloudinary(file) {
    const sign = await api("/vehicles?action=sign-upload", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sign.apiKey);
    formData.append("timestamp", String(sign.timestamp));
    formData.append("signature", sign.signature);
    formData.append("folder", sign.folder);

    const res = await fetch(
      "https://api.cloudinary.com/v1_1/" + encodeURIComponent(sign.cloudName) + "/image/upload",
      { method: "POST", body: formData }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.secure_url) {
      throw new Error((data.error && data.error.message) || "Cloudinary upload failed.");
    }
    return data.secure_url;
  }

  async function handleImageFiles(fileList) {
    const remaining = MAX_VEHICLE_IMAGES - vehicleImages.length;
    if (remaining <= 0) {
      toast("Maximum of " + MAX_VEHICLE_IMAGES + " photos per vehicle.");
      return;
    }
    const validFiles = Array.from(fileList || []).filter((f) => {
      if (!f.type.startsWith("image/")) return false;
      if (f.size > MAX_IMAGE_BYTES) {
        toast(f.name + " is larger than 10 MB.");
        return false;
      }
      return true;
    }).slice(0, remaining);

    if (!validFiles.length) return;

    setUploadingState(validFiles.length);
    let uploaded = 0;
    for (const file of validFiles) {
      try {
        const url = await uploadFileToCloudinary(file);
        vehicleImages.push(url);
        uploaded += 1;
        renderImageList();
      } catch (err) {
        toast(err.message || ("Failed to upload " + file.name));
      } finally {
        setUploadingState(-1);
      }
    }
    byId("vehicle-image-input").value = "";
    if (uploaded) {
      toast("Uploaded " + uploaded + " photo" + (uploaded === 1 ? "" : "s") + ". Click Save to keep changes.");
    }
  }

  byId("upload-btn").addEventListener("click", () => byId("vehicle-image-input").click());
  byId("vehicle-image-input").addEventListener("change", (e) => {
    handleImageFiles(e.target.files);
  });

  // ---------- Booking form ----------
  function setBookingDefaults() {
    byId("booking-start").value = todayStr();
    byId("booking-end").value = addDays(todayStr(), 3);
  }

  byId("booking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const vehicleId = byId("booking-vehicle").value;
    const customer = byId("booking-customer").value.trim();
    const start = byId("booking-start").value;
    const end = byId("booking-end").value;

    if (!vehicleId) { toast("Choose a vehicle."); return; }
    if (customer.length < 2) { toast("Enter the customer's name."); byId("booking-customer").focus(); return; }
    if (!start || !end) { toast("Choose a start and return date."); return; }

    const startDate = parseDate(start), endDate = parseDate(end), today = parseDate(todayStr());
    if (!startDate || !endDate) { toast("Invalid dates."); return; }
    if (endDate < today) { toast("The return date is in the past."); return; }
    if (startDate >= endDate) { toast("The return date must be after the start date."); return; }

    const vehicle = vehicles.find((v) => Number(v.id) === Number(vehicleId));
    if (!vehicle) { toast("Choose a valid vehicle."); return; }
    const isActiveBooking = !!today && startDate <= today && endDate >= today;

    try {
      await createBooking({
        vehicle_id: parseInt(vehicleId, 10),
        customer_name: customer,
        start_date: start,
        end_date: end,
        status: isActiveBooking ? "active" : "upcoming",
      });
      toast("Booking created for " + vehicle.name + ".");
      byId("booking-form").reset();
      setBookingDefaults();
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  });

  // ---------- Invoice form ----------
  function renderInvoiceBookingOptions() {
    const select = byId("invoice-booking");
    select.innerHTML = '<option value="">— Choose a booking —</option>';
    bookings.forEach((b) => {
      const vehicle = vehicles.find((v) => Number(v.id) === Number(b.vehicle_id));
      const o = document.createElement("option");
      o.value = b.id;
      o.textContent = "Booking #" + String(b.id).padStart(4, "0") + " — " + (vehicle ? vehicle.name : "Vehicle") + " (" + fmtDate(b.start_date) + " to " + fmtDate(b.end_date) + ")";
      select.appendChild(o);
    });
  }

  byId("invoice-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const booking_id = parseInt(byId("invoice-booking").value, 10);
    const amount = parseFloat(byId("invoice-amount").value.trim());
    const status = byId("invoice-status").value;
    const due_date = byId("invoice-due").value;

    if (!booking_id) { toast("Choose a booking."); return; }
    if (!Number.isFinite(amount) || amount <= 0) { toast("Enter a valid amount."); byId("invoice-amount").focus(); return; }
    if (!due_date) { toast("Choose a due date."); return; }

    try {
      await createInvoice({ booking_id, amount: Math.round(amount), status, due_date });
      toast("Invoice created.");
      byId("invoice-form").reset();
      renderInvoiceBookingOptions();
      renderAll();
    } catch (err) {
      toast(err.message);
    }
  });

  // ---------- Sign in / sign out ----------
  byId("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = byId("login-email").value.trim();
    const password = byId("login-password").value;
    const error = byId("login-error");
    error.hidden = true;
    error.textContent = "";
    const submit = byId("login-submit");
    submit.disabled = true;
    submit.textContent = "Signing in…";

    try {
      const res = await fetch(API + "/auth/login", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        error.textContent = data.error || "Sign in failed. Please try again.";
        error.hidden = false;
        return;
      }
      byId("login-password").value = "";
      showApp(data.user);
      await init();
    } catch (err) {
      error.textContent = "Could not reach the server. Check your connection.";
      error.hidden = false;
    } finally {
      submit.disabled = false;
      submit.textContent = "Sign in";
    }
  });

  byId("logout-btn").addEventListener("click", async () => {
    try {
      await fetch(API + "/auth/logout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      });
    } catch (err) {
      console.error(err);
    }
    vehicles = [];
    bookings = [];
    invoices = [];
    initialized = false;
    byId("password-section").hidden = true;
    showLogin("");
  });

  byId("change-password-btn").addEventListener("click", () => {
    const section = byId("password-section");
    section.hidden = !section.hidden;
    if (!section.hidden) section.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  byId("password-cancel").addEventListener("click", () => {
    byId("password-section").hidden = true;
    byId("password-form").reset();
  });

  byId("password-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const current = byId("current-password").value;
    const next = byId("new-password").value;
    const confirm = byId("confirm-password").value;
    if (next.length < 12) { toast("Use at least 12 characters."); return; }
    if (next !== confirm) { toast("The new passwords do not match."); return; }
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      byId("password-form").reset();
      byId("password-section").hidden = true;
      toast("Password updated.");
    } catch (err) {
      toast(err.message);
    }
  });

  byId("user-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = byId("user-email").value.trim();
    const fullName = byId("user-name").value.trim();
    const role = byId("user-role").value;
    const password = byId("user-password").value;
    if (password.length < 12) { toast("Use at least 12 characters for the temporary password."); return; }
    try {
      await api("/admin/users", {
        method: "POST",
        body: JSON.stringify({ email, full_name: fullName, role, password }),
      });
      byId("user-form").reset();
      toast("Account created.");
      loadUsers();
      loadActivity();
    } catch (err) {
      toast(err.message);
    }
  });

  // ---------- Calendar ----------
  const calendarMonthInput = byId("calendar-month");
  if (calendarMonthInput) {
    calendarMonth = todayStr().slice(0, 7);
    calendarMonthInput.value = calendarMonth;
    calendarMonthInput.addEventListener("change", () => { calendarMonth = calendarMonthInput.value || todayStr().slice(0, 7); renderCalendar(); });
  }

  // ---------- Boot ----------
  setBookingDefaults();
  boot();
})();

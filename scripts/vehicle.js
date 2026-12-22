(function () {
  "use strict";

  const TYPE_META = {
    economy: { image: "/assets/fleet-economy.jpg", tag: "City runs", blurb: "A fuel-efficient pick for Nairobi city runs, quick errands and everyday commutes.", specs: { Passengers: "4", Luggage: "3 bags", Transmission: "Automatic", Mileage: "Unlimited" } },
    midsize: { image: "/assets/fleet-midsize.jpg", tag: "Cruising comfort", blurb: "Solid for couples, friends or small families — passenger room and a trunk that holds your gear.", specs: { Passengers: "5", Luggage: "4 bags", Transmission: "Automatic", Mileage: "Unlimited" } },
    suv: { image: "/assets/fleet-suv.jpg", tag: "Upcountry ready", blurb: "Taller ride height for rougher roads. Great for family trips and mountain getaways.", specs: { Passengers: "5", Luggage: "6 bags", Transmission: "Automatic", Mileage: "Unlimited" } },
    luxury: { image: "/assets/fleet-luxury.jpg", tag: "Premium ride", blurb: "Refined materials and comfort features that make every mile feel effortless.", specs: { Passengers: "4", Luggage: "5 bags", Transmission: "Automatic", Mileage: "Unlimited" } },
    minivan: { image: "/assets/fleet-minivan.jpg", tag: "Group travel", blurb: "Roomy family option with easy loading — ideal for groups and airport transfers.", specs: { Passengers: "7", Luggage: "8 bags", Transmission: "Automatic", Mileage: "Unlimited" } }
  };

  const slugify = (value) => String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const money = (value) => "KSh " + (Number(value) || 0).toLocaleString("en-KE");
  const byId = (id) => document.getElementById(id);
  const slug = new URLSearchParams(window.location.search).get("slug") || window.location.pathname.split("/").filter(Boolean).pop();

  function showError() {
    byId("vehicle-loading").hidden = true;
    byId("vehicle-content").hidden = true;
    byId("vehicle-error").hidden = false;
  }

  async function load() {
    try {
      const response = await fetch("/api/vehicles", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load vehicle");
      const vehicles = await response.json();
      const vehicle = (Array.isArray(vehicles) ? vehicles : []).find((item) => slugify(item.name) === slug && item.status !== "archived" && item.status !== "unavailable");
      if (!vehicle) return showError();

      const meta = TYPE_META[String(vehicle.type || "economy").toLowerCase()] || TYPE_META.economy;
      const name = String(vehicle.name || "Vehicle");
      const price = money(vehicle.price);
      document.title = name + " hire Nairobi | Arise n shine rides";
      document.querySelector('meta[name="description"]').setAttribute("content", name + " hire in Nairobi from " + price + " per day. Check availability with Arise n shine rides on WhatsApp.");
      byId("vehicle-name").textContent = name;
      byId("vehicle-price").textContent = price;
      byId("vehicle-tag").textContent = meta.tag + " · " + vehicle.type;
      byId("vehicle-blurb").textContent = meta.blurb;
      const image = byId("vehicle-image");
      image.src = meta.image;
      image.alt = name + " available for hire in Nairobi";
      Object.entries(meta.specs).forEach(([label, value]) => {
        const wrapper = document.createElement("div");
        const dt = document.createElement("dt"); dt.textContent = label;
        const dd = document.createElement("dd"); dd.textContent = value;
        wrapper.append(dt, dd); byId("vehicle-specs").appendChild(wrapper);
      });
      const message = "Hi, I’m interested in the " + name + " for [dates]. Kindly confirm if it’s available. Pickup location: [location].";
      byId("vehicle-whatsapp").href = "https://wa.me/254722461400?text=" + encodeURIComponent(message);
      byId("vehicle-loading").hidden = true;
      byId("vehicle-content").hidden = false;
    } catch (_) { showError(); }
  }

  load();
})();

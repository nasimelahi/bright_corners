/* Bright Corners - shared script for every page. No libraries, no build step.
   All prices and settings live in /assets/js/pricing.js (loaded before this file). */

/* Postcode districts we cover */
var AREAS = { NE1: "Newcastle city centre", NE2: "Jesmond, Sandyford", NE3: "Gosforth, Kenton", NE4: "Fenham", NE6: "Heaton, Byker", NE7: "High Heaton, Benton", NE12: "Longbenton, Forest Hall" };

/* Works out a quote from the choices made. Pure function: no page access, so it can be tested.
   sel = { type: "regular" | "deep" | "eot", freq: "weekly" | "fortnightly" | "one-off",
           beds: 1-5 (5 = 5+), baths: 1-5 (5 = 5+), oven, fridge, windows: true/false,
           ironingHours: 0-3, offer: true/false } */
function calcQuote(sel, P) {
  P = P || PRICING;
  var q = { byQuote: sel.beds >= 5 || sel.baths >= 5, type: sel.type, freq: sel.type === "regular" ? sel.freq : "one-off" };
  if (q.byQuote) return q;
  var b = sel.beds, extraBaths = Math.max(0, sel.baths - 1);
  q.base = sel.type === "regular" ? P.firstClean[b] : P[sel.type][b];
  q.bathCost = extraBaths * P.extraBathroom.oneOff;
  q.extras = [];
  var eot = sel.type === "eot";
  ["oven", "fridge", "windows"].forEach(function (k) {
    if (sel[k] && !eot) q.extras.push({ key: k, label: P.extras[k].label, short: P.extras[k].short, price: P.extras[k].price });
  });
  var h = Math.min(P.extras.ironingMaxHours, Math.max(0, sel.ironingHours | 0));
  if (h) q.extras.push({ key: "ironing", label: "Ironing (" + h + (h === 1 ? " hour)" : " hours)"), short: "ironing (" + h + (h === 1 ? " hr)" : " hrs)"), price: h * P.extras.ironingPerHour });
  q.extrasCost = q.extras.reduce(function (s, x) { return s + x.price; }, 0);
  q.full = q.base + q.bathCost + q.extrasCost;
  // Founding offer: % off the base price only, rounded DOWN to whole pounds
  q.offer = !!sel.offer;
  q.discountedBase = q.offer ? Math.floor(q.base * (100 - P.FOUNDING_OFFER_PERCENT) / 100) : q.base;
  q.total = q.discountedBase + q.bathCost + q.extrasCost;
  q.deposit = sel.type === "regular" ? P.deposits.firstClean : P.deposits[sel.type][b];
  q.balance = q.total - q.deposit;
  if (sel.type === "regular") q.recurring = P.regular[sel.freq][b] + extraBaths * P.extraBathroom.regular;
  q.slug = P.calSlugs[sel.type].replace("{n}", b);
  return q;
}

(function () {
  "use strict";
  if (typeof PRICING === "undefined") return;
  var P = PRICING;
  var $ = function (id) { return document.getElementById(id); };
  var isLink = function (u) { return /^https?:\/\//.test(u || ""); };

  /* Founding offer text: shown only while the offer is on */
  if (!P.FOUNDING_OFFER_ACTIVE) document.querySelectorAll("[data-offer]").forEach(function (el) { el.hidden = true; });

  /* Google review links: shown only once a real link is filled in */
  document.querySelectorAll("[data-review-link]").forEach(function (el) {
    if (isLink(P.GOOGLE_REVIEW_LINK)) { el.href = P.GOOGLE_REVIEW_LINK; el.hidden = false; } else el.hidden = true;
  });

  /* Footer year and social links */
  var yr = $("yr"); if (yr) yr.textContent = new Date().getFullYear();
  var social = $("social");
  if (social) {
    var links = { facebook: P.FACEBOOK_URL, google: P.GOOGLE_REVIEW_LINK }, any = false;
    Object.keys(links).forEach(function (k) {
      var p = social.querySelector('[data-link="' + k + '"]');
      if (p && isLink(links[k])) { p.querySelector("a").href = links[k]; p.hidden = false; any = true; }
    });
    social.hidden = !any;
  }

  /* Areas page: postcode checker */
  var pcBtn = $("pcBtn");
  if (pcBtn) {
    pcBtn.addEventListener("click", function () {
      var v = $("pcIn").value.toUpperCase().replace(/\s+/g, "");
      var out = $("pcOut");
      if (!v) { out.textContent = "Type your postcode first."; return; }
      // Outward code: whole input if short, otherwise everything before the last 3 characters
      var code = v.length > 4 ? v.slice(0, v.length - 3) : v;
      out.textContent = AREAS[code]
        ? "Yes, we cover " + code + " (" + AREAS[code] + ")."
        : "We may not cover you yet. Send us your postcode on WhatsApp and we'll check.";
    });
    $("pcIn").addEventListener("keydown", function (e) { if (e.key === "Enter") pcBtn.click(); });
  }

  /* ===== Quote page ===== */
  var form = $("qf");
  if (!form) return;

  var TYPES = { "Regular": "regular", "Deep clean": "deep", "End of tenancy": "eot" };
  var TYPE_NAMES = { regular: "Regular clean", deep: "Deep clean", eot: "End of tenancy" };
  var val = function (n) { var r = form.querySelector('[name="' + n + '"]:checked'); return r ? r.value : ""; };
  var radio = function (n, v) { return form.querySelector('[name="' + n + '"][value="' + v + '"]'); };
  var gbp = function (n) { return "£" + n; };
  var num = function (id) { return parseInt($(id).value, 10) || 5; }; // "5+" counts as 5
  var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var current = null;

  function show(id, on) { $(id).hidden = !on; }

  function readForm() {
    var type = TYPES[val("type")] || "regular";
    // Regular is weekly or fortnightly; deep and end of tenancy are one-off. Hide the rest.
    form.querySelectorAll('[name="frequency"]').forEach(function (r) {
      var ok = type === "regular" ? r.value !== "One-off" : r.value === "One-off";
      r.disabled = !ok; r.closest("label").hidden = !ok;
    });
    if (type === "regular" && val("frequency") !== "Weekly" && val("frequency") !== "Fortnightly") radio("frequency", "Fortnightly").checked = true;
    if (type !== "regular") radio("frequency", "One-off").checked = true;
    // Oven, fridge and inside windows are already in end of tenancy
    ["ex_oven", "ex_fridge", "ex_windows"].forEach(function (id) {
      var box = $(id), eot = type === "eot";
      box.disabled = eot; if (eot) box.checked = false;
      box.closest("label").hidden = eot;
    });
    show("eotIncl", type === "eot");
    var iron = $("ex_ironing").checked;
    $("ironHours").disabled = !iron;
    show("ironWrap", iron);
    return {
      type: type, freq: val("frequency").toLowerCase(),
      beds: num("beds"), baths: num("baths"),
      oven: $("ex_oven").checked, fridge: $("ex_fridge").checked, windows: $("ex_windows").checked,
      ironingHours: iron ? parseInt($("ironHours").value, 10) : 0,
      offer: P.FOUNDING_OFFER_ACTIVE
    };
  }

  function summary(sel, q) {
    var per = sel.freq === "weekly" ? "week" : "fortnight";
    var s = TYPE_NAMES[sel.type] + ", " + (sel.beds >= 5 ? "5+" : sel.beds) + "-bed, " +
      (sel.baths >= 5 ? "5+" : sel.baths) + (sel.baths === 1 ? " bathroom" : " bathrooms");
    if (q.byQuote) return s + ". Quote needed. Frequency: " + q.freq + ". Postcode: " + ($("post").value.trim().toUpperCase() || "not given") + ".";
    s += ", extras: " + (q.extras.length ? q.extras.map(function (x) { return x.short; }).join(", ") : "none") + ".";
    s += " Full price " + gbp(q.full);
    if (q.offer) s += ", founding customer price " + gbp(q.total);
    s += ", deposit " + gbp(q.deposit) + ", balance " + gbp(q.balance) + ".";
    if (sel.type === "regular") s += " Then " + gbp(q.recurring) + " per " + per + ".";
    s += " Frequency: " + q.freq + ". Postcode: " + ($("post").value.trim().toUpperCase() || "not given") + ".";
    s += " Founding offer applied: " + (q.offer ? "yes" : "no") + ".";
    return s;
  }

  function render() {
    var sel = readForm(), q = calcQuote(sel, P);
    var per = sel.freq === "weekly" ? "week" : "fortnight";
    current = { sel: sel, q: q, text: summary(sel, q) };

    show("priceBox", !q.byQuote);
    show("quoteBox", q.byQuote);
    show("bookBtn", !q.byQuote);
    show("bookNote", !q.byQuote);
    if (!q.byQuote) {
      $("est").textContent = gbp(q.total);
      $("estLine").textContent = sel.type === "regular"
        ? "First clean: " + gbp(q.total) + ", then " + gbp(q.recurring) + " per " + per
        : "Your price: " + gbp(q.total);
      show("estOffer", q.offer);
      if (q.offer) $("estOffer").innerHTML = "Founding customer price (" + P.FOUNDING_OFFER_PERCENT + "% off your first clean): " +
        '<span class="was">' + gbp(q.full) + "</span> <b>" + gbp(q.total) + "</b>";
      var parts = [(sel.type === "regular" ? "First clean " : TYPE_NAMES[sel.type] + " ") + gbp(q.base)];
      if (q.bathCost) parts.push((sel.baths - 1) + " extra bathroom" + (sel.baths > 2 ? "s" : "") + " " + gbp(q.bathCost));
      q.extras.forEach(function (x) { parts.push(x.label + " " + gbp(x.price)); });
      $("estParts").textContent = parts.join(" + ");
      $("estDep").textContent = gbp(q.deposit);
      $("estBal").textContent = gbp(q.balance);
      $("estPay").textContent = sel.type === "regular"
        ? "The balance of your first clean is due on the day. After that, your " + (sel.freq === "weekly" ? "weekly" : "fortnightly") + " clean is paid by Direct Debit, set up securely through Stripe."
        : "Pay the balance by card link before the day, or in cash when we arrive (only if someone is home).";
    }

    // Hidden fields so every detail reaches us by email
    $("estField").value = q.byQuote ? "Quote needed (5+ bedrooms or bathrooms)" : $("estLine").textContent;
    $("sumField").value = current.text;
    $("totField").value = q.byQuote ? "" : gbp(q.total);
    $("fullField").value = q.byQuote ? "" : gbp(q.full);
    $("depField").value = q.byQuote ? "" : gbp(q.deposit);
    $("balField").value = q.byQuote ? "" : gbp(q.balance);
    $("offerField").value = !q.byQuote && q.offer ? "Yes" : "No";
    $("extrasField").value = q.byQuote ? "" : (q.extras.map(function (x) { return x.label; }).join(", ") || "None");
    $("policyField").value = $("agree").checked ? "Yes" : "No";
    $("startField").value = $("start14").checked ? "Yes" : "No";

    $("waLink").href = "https://wa.me/" + P.WHATSAPP_NUMBER + "?text=" +
      encodeURIComponent("Hi Bright Corners, I'd like to " + (q.byQuote ? "get a quote" : "book") + ". " + current.text);
  }
  form.addEventListener("change", render);
  form.addEventListener("input", render);
  render();

  /* Required fields */
  var REQ = [["name", "your name"], ["phone", "your phone number"], ["email", "your email"], ["post", "your postcode"]];
  function missing() {
    return REQ.filter(function (x) {
      var v = $(x[0]).value.trim();
      return !v || (x[0] === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
    });
  }
  function listText(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  /* Cal.com: official embed, loaded on this page only. If it fails, we open the booking link in a new tab. */
  var calReady = false;
  (function (C, A, L) { var p = function (a, ar) { a.q.push(ar); }; var d = C.document; C.Cal = C.Cal || function () { var cal = C.Cal; var ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { var api = function () { p(api, arguments); }; var namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; } p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
  try {
    Cal("init", { origin: "https://cal.com" });
    var calScript = document.querySelector('script[src="https://app.cal.com/embed/embed.js"]');
    if (calScript) {
      calScript.addEventListener("load", function () { calReady = true; });
      calScript.addEventListener("error", function () { calReady = false; });
    }
  } catch (e) { calReady = false; }

  $("bookBtn").addEventListener("click", function () {
    render();
    var err = $("err"), need = missing().map(function (x) { return x[1]; }), agreed = $("agree").checked;
    if (need.length || !agreed) {
      var msg = [];
      if (need.length) msg.push("add " + listText(need));
      if (!agreed) msg.push("tick the booking & cancellation policy box");
      err.textContent = "Nearly there! To book online, please " + msg.join(", and ") + ".";
      var first = missing()[0]; (first ? $(first[0]) : $("agree")).focus();
      return;
    }
    err.textContent = "";
    var q = current.q, calLink = P.CAL_USERNAME + "/" + q.slug;
    var pre = { name: $("name").value.trim(), email: $("email").value.trim(), notes: current.text };
    var url = "https://cal.com/" + calLink + "?name=" + encodeURIComponent(pre.name) +
      "&email=" + encodeURIComponent(pre.email) + "&notes=" + encodeURIComponent(pre.notes);
    $("bookBtn").dataset.url = url; // kept for testing
    if (calReady && window.Cal) {
      try { Cal("modal", { calLink: calLink, config: { name: pre.name, email: pre.email, notes: pre.notes, layout: "month_view" } }); return; }
      catch (e) { /* fall through to new tab */ }
    }
    window.open(url, "_blank", "noopener");
  });

  /* "Send me this quote": Formspree submit (the policy box is not needed here) */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    render();
    var err = $("err"), btn = $("send"), bad = missing();
    if (bad.length) {
      err.textContent = "Please add " + listText(bad.map(function (x) { return x[1]; })) + " so we can send your quote.";
      $(bad[0][0]).focus();
      return;
    }
    if (form.action.indexOf("YOUR_FORM_ID") !== -1) {
      err.textContent = "The form isn't connected yet. Please message us on WhatsApp or call instead.";
      return;
    }
    err.textContent = "";
    btn.disabled = true; btn.textContent = "Sending...";
    var data = new FormData(form);
    fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) {
          // Formspree refused the background send (for example reCAPTCHA is on).
          // Fall back to a normal form post, which Formspree always accepts.
          HTMLFormElement.prototype.submit.call(form);
          return;
        }
        $("formBody").hidden = true;
        $("sumWrap").hidden = true;
        var done = $("done"); done.hidden = false; done.focus();
        form.scrollIntoView({ block: "start" });
      })
      .catch(function () {
        err.textContent = "Sorry, that didn't send. Please try again, or message us on WhatsApp or call.";
      })
      .then(function () { btn.disabled = false; btn.textContent = "Send me this quote"; });
  });
})();

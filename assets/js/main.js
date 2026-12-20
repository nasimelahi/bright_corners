/* Bright Corners - shared script for every page. No libraries, no build step. */

/* ===== Settings you may want to change ===== */
var CONFIG = {
  // Founding customer offer: 20% off the first clean. Set to false when the offer ends.
  OFFER: true,
  // Paste your page links here when you have them. Empty links stay hidden.
  FACEBOOK_URL: "",
  GOOGLE_REVIEWS_URL: ""
};

/* Prices from the content sheet. null means "we'll quote". */
var PRICES = {
  regular: { 1: [34, 38, "2 hours"], 2: [40, 45, "2 to 2.5 hours"], 3: [50, 55, "3 hours"], 4: [65, 72, "4 hours"], 5: null },
  deep: { 1: 95, 2: 95, 3: 130, 4: 170, 5: null },
  eot: { 1: 140, 2: 170, 3: 210, 4: 260, 5: null }
};

/* Postcode districts we cover */
var AREAS = { NE1: "Newcastle city centre", NE2: "Jesmond, Sandyford", NE3: "Gosforth, Kenton", NE4: "Fenham", NE6: "Heaton, Byker", NE7: "High Heaton, Benton", NE12: "Longbenton, Forest Hall" };

(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  /* Footer year and social links */
  var yr = $("yr"); if (yr) yr.textContent = new Date().getFullYear();
  var social = $("social");
  if (social) {
    var links = { facebook: CONFIG.FACEBOOK_URL, google: CONFIG.GOOGLE_REVIEWS_URL }, any = false;
    Object.keys(links).forEach(function (k) {
      var p = social.querySelector('[data-link="' + k + '"]');
      if (p && links[k]) { p.querySelector("a").href = links[k]; p.hidden = false; any = true; }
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

  /* Quote page: live estimate and Formspree submit */
  var form = $("qf");
  if (!form) return;

  var val = function (n) { var r = form.querySelector('[name="' + n + '"]:checked'); return r ? r.value : ""; };
  var radio = function (n, v) { return form.querySelector('[name="' + n + '"][value="' + v + '"]'); };
  var off = CONFIG.OFFER ? 0.8 : 1;

  function calc() {
    var t = val("type"), beds = parseInt($("beds").value, 10) || 5;
    // Regular cleans are weekly or fortnightly; deep and end of tenancy are one-off
    form.querySelectorAll('[name="frequency"]').forEach(function (r) {
      r.disabled = t === "Regular" ? r.value === "One-off" : r.value !== "One-off";
    });
    if (t === "Regular" && val("frequency") === "One-off") radio("frequency", "Fortnightly").checked = true;
    if (t !== "Regular") radio("frequency", "One-off").checked = true;

    var f = val("frequency"), big, sub = "", next = "", plain;
    var offerTxt = CONFIG.OFFER ? ", with 20% founding customer offer " : "";
    if (t === "Regular") {
      var r = PRICES.regular[beds], first = PRICES.deep[beds];
      if (!r) { big = "We'll quote"; sub = "Larger homes get a fixed price after a quick chat."; plain = "Quote needed (5+ bed)"; }
      else {
        var after = f === "Weekly" ? r[0] : r[1], firstNow = Math.round(first * off);
        big = "£" + firstNow;
        sub = "First clean" + offerTxt + (CONFIG.OFFER ? '<span class="was">£' + first + "</span>" : " (charged at the Deep Clean price)");
        next = "Then <b>£" + after + "</b> " + (f === "Weekly" ? "a week" : "a fortnight") + (CONFIG.OFFER ? ", fixed for 6 months" : "") + ". About " + r[2] + " per visit.";
        plain = "First clean £" + firstNow + ", then £" + after + " " + (f === "Weekly" ? "weekly" : "fortnightly");
      }
    } else {
      var p = (t === "Deep clean" ? PRICES.deep : PRICES.eot)[beds];
      if (!p) { big = "We'll quote"; sub = "Larger homes get a fixed price after a quick chat."; plain = "Quote needed (5+ bed)"; }
      else {
        var now = Math.round(p * off);
        big = "£" + now;
        sub = t + offerTxt + (CONFIG.OFFER ? '<span class="was">£' + p + "</span>" : "");
        next = "25% deposit to book: £" + Math.round(now * 0.25) + ".";
        plain = t + " £" + now;
      }
    }
    $("est").textContent = big;
    $("estSub").innerHTML = sub;
    $("estNext").innerHTML = next;
    $("estField").value = plain;
  }
  form.addEventListener("change", calc);
  calc();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("err"), btn = $("send");
    var req = [["name", "Name"], ["phone", "Phone number"], ["post", "Postcode"]];
    var bad = req.filter(function (x) { return !$(x[0]).value.trim(); });
    if (bad.length) {
      err.textContent = "Please fill in: " + bad.map(function (x) { return x[1]; }).join(", ");
      $(bad[0][0]).focus();
      return;
    }
    if (form.action.indexOf("YOUR_FORM_ID") !== -1) {
      err.textContent = "The form isn't connected yet. Please message us on WhatsApp or call instead.";
      return;
    }
    err.textContent = "";
    btn.disabled = true; btn.textContent = "Sending...";
    // Disabled radios are not sent, so read the values before sending
    var data = new FormData(form);
    data.set("frequency", val("frequency"));
    fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) {
          // Formspree refused the background send (for example reCAPTCHA is on).
          // Fall back to a normal form post, which Formspree always accepts.
          HTMLFormElement.prototype.submit.call(form);
          return;
        }
        $("formBody").hidden = true;
        var done = $("done"); done.hidden = false; done.focus();
        form.scrollIntoView({ block: "start" });
      })
      .catch(function () {
        err.textContent = "Sorry, that didn't send. Please try again, or message us on WhatsApp or call.";
      })
      .then(function () { btn.disabled = false; btn.textContent = "Send my quote request"; });
  });
})();

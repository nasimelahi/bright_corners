/* Bright Corners - prices and settings. This is the ONE place the quote calculator reads from.
   If you change a price here, also change the matching text in prices.html, index.html
   (including the "minPrice" numbers in its structured data block), faq.html and terms.html. */
var PRICING = {
  /* ===== Settings ===== */
  CAL_USERNAME: "brightcorners",          // cal.com/brightcorners
  WHATSAPP_NUMBER: "447346407910",        // international format, no + or spaces
  FOUNDING_OFFER_ACTIVE: true,            // false hides all founding-offer text and calculations
  FOUNDING_OFFER_PERCENT: 10,             // % off the base price of the first clean, rounded DOWN to whole pounds
  GOOGLE_REVIEW_LINK: "GOOGLE_REVIEW_LINK", // paste your Google review link here (starts with https://)
  FACEBOOK_URL: "https://www.facebook.com/profile.php?id=61597301924896", // your Facebook page, shown in the footer

  /* ===== Regular clean, per visit (1 bathroom included) ===== */
  regular: {
    weekly:      { 1: 36, 2: 44, 3: 54, 4: 70 },
    fortnightly: { 1: 40, 2: 48, 3: 60, 4: 78 },
    hours:       { 1: "2 hrs", 2: "2–2.5 hrs", 3: "3 hrs", 4: "4 hrs" }
  },
  /* First regular clean (the regular price applies from the second clean) */
  firstClean: { 1: 85, 2: 95, 3: 130, 4: 170 },
  /* One-off cleans */
  deep: { 1: 110, 2: 140, 3: 180, 4: 230 },
  eot:  { 1: 140, 2: 170, 3: 210, 4: 260 },
  /* 5+ bedrooms or 5+ bathrooms are always "by quote" */

  /* Extra bathroom or toilet, each one beyond the first */
  extraBathroom: {
    regular: 5,   // on each regular clean
    oneOff: 20    // on first cleans, deep cleans and end of tenancy
  },

  /* Extras (oven, fridge and inside windows are already included in end of tenancy) */
  extras: {
    oven:    { label: "Oven clean",     short: "oven",           price: 40 },
    fridge:  { label: "Inside fridge",  short: "fridge",         price: 15 },
    windows: { label: "Inside windows", short: "inside windows", price: 15 },
    ironingPerHour: 16,
    ironingMaxHours: 3
  },

  /* Deposits, charged online when booking, based on the base price only.
     Extra bathrooms, extras and any discount come off the balance, not the deposit. */
  deposits: {
    firstClean: 20,                          // any size
    deep: { 1: 28, 2: 35, 3: 45, 4: 58 },
    eot:  { 1: 35, 2: 43, 3: 53, 4: 65 }
  },

  /* Cal.com event slugs: cal.com/<CAL_USERNAME>/<slug>. {n} is the number of bedrooms. */
  calSlugs: {
    regular: "first-clean-{n}-bed",
    deep: "deep-clean-{n}-bed",
    eot: "end-of-tenancy-{n}-bed"
  }
};

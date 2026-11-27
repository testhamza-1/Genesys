// Site settings. Fill these in when the backend (AWS Lambda) is deployed.
window.SITE_CONFIG = {
  brand: "CX & CA Consultation",
  // POST {messages:[...]} -> {reply:"..."}. Empty = built-in FAQ answers only.
  chatApiUrl: "",
  // POST {customer, website, socials, vertical} -> discovery report JSON. Empty = not connected.
  discoveryApiUrl: "",
  contactEmail: "" // e.g. "hello@bayanatcx.com"
};

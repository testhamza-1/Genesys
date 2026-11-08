// Pricing data for the calculator. Edit the numbers here to update the page.
// All prices are USD list prices per month.
// verified: true  = matches published list price (Genesys pricing page, as reported Oct 2026)
// verified: false = placeholder estimate - check with Genesys / your price book
window.PRICING = {
  currency: "USD",
  packages: [
    { id: "cx1",  name: "Genesys Cloud CX 1", price: 75,  verified: true,
      summary: "Voice: inbound/outbound, IVR, routing, recording, analytics" },
    { id: "cx2d", name: "Genesys Cloud CX 2 Digital", price: 95, verified: false,
      summary: "Digital-only: chat, messaging, email, social" },
    { id: "cx2",  name: "Genesys Cloud CX 2", price: 115, verified: true,
      summary: "CX 1 + digital channels, quality management" },
    { id: "cx3d", name: "Genesys Cloud CX 3 Digital", price: 135, verified: false,
      summary: "CX 2 Digital + workforce engagement (WEM)" },
    { id: "cx3",  name: "Genesys Cloud CX 3", price: 155, verified: true,
      summary: "CX 2 + workforce management, forecasting & scheduling" },
    { id: "cx4",  name: "Genesys Cloud CX 4", price: 240, verified: true,
      summary: "CX 3 + journey management, AI, 30 AI Experience tokens/user" }
  ],
  // perUser: true -> quantity follows the number of users unless you change it
  addons: [
    { id: "wem",     name: "Workforce Engagement Management (WEM) add-on", unit: "per user / month", price: 35, perUser: true,  verified: false },
    { id: "sta",     name: "Speech & Text Analytics",                      unit: "per user / month", price: 30, perUser: true,  verified: false },
    { id: "copilot", name: "Agent Copilot",                                unit: "per user / month", price: 40, perUser: true,  verified: false },
    { id: "pe",      name: "Predictive Engagement",                        unit: "per user / month", price: 20, perUser: true,  verified: false },
    { id: "digital", name: "Digital channels add-on (for CX 1)",           unit: "per user / month", price: 40, perUser: true,  verified: false },
    { id: "tokens",  name: "AI Experience tokens",                         unit: "per token",        price: 1,  perUser: false, verified: false },
    { id: "voice",   name: "Genesys Cloud Voice minutes",                  unit: "per minute",       price: 0.012, perUser: false, verified: false },
    { id: "storage", name: "Extra recording storage",                      unit: "per GB / month",   price: 0.5, perUser: false, verified: false }
  ]
};

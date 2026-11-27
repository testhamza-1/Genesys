(function () {
  const pct = (v) => (isFinite(v) ? v.toFixed(1) + "%" : "–");
  const n = (v) => { const x = parseFloat(v); return isFinite(x) && x >= 0 ? x : 0; };
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const band = (cls, text) => `<span class="band ${cls}">${text}</span>`;

  // Each calculator: inputs [id, label, default] and a compute(values) -> {big, sub, band}
  const CALCS = [
    { id: "nps", title: "Net Promoter Score (NPS)", what: "\"How likely are you to recommend us?\" on a 0-10 scale.",
      inputs: [["p", "Promoters (9-10)", 120], ["pa", "Passives (7-8)", 50], ["d", "Detractors (0-6)", 30]],
      formula: "NPS = % promoters − % detractors (−100 to +100)",
      compute: (v) => { const t = v.p + v.pa + v.d; if (!t) return { big: "–" };
        const s = (v.p - v.d) / t * 100;
        return { big: (s > 0 ? "+" : "") + s.toFixed(0), sub: `${t} responses · ${pct(v.p / t * 100)} promoters · ${pct(v.d / t * 100)} detractors`,
          band: s >= 50 ? band("good", "Excellent") : s >= 0 ? band("ok", "Positive") : band("bad", "Needs work") }; } },
    { id: "csat", title: "Customer Satisfaction (CSAT)", what: "Share of customers who said they were satisfied (e.g. 4-5 on a 1-5 scale).",
      inputs: [["s", "Satisfied responses", 170], ["t", "Total responses", 200]],
      formula: "CSAT = satisfied ÷ total × 100",
      compute: (v) => { if (!v.t) return { big: "–" }; const s = Math.min(v.s / v.t * 100, 100);
        return { big: pct(s), sub: `${v.s} of ${v.t} satisfied`, band: s >= 80 ? band("good", "Strong") : s >= 70 ? band("ok", "Average") : band("bad", "Low") }; } },
    { id: "ces", title: "Customer Effort Score (CES)", what: "\"It was easy to get my issue resolved\" on a 1-7 agree scale.",
      inputs: [["e", "Agree responses (5-7)", 140], ["t", "Total responses", 200]],
      formula: "CES = agree (5-7) ÷ total × 100",
      compute: (v) => { if (!v.t) return { big: "–" }; const s = Math.min(v.e / v.t * 100, 100);
        return { big: pct(s), sub: "of customers found it easy", band: s >= 80 ? band("good", "Low effort") : s >= 60 ? band("ok", "Moderate") : band("bad", "High effort") }; } },
    { id: "fcr", title: "First Contact Resolution (FCR)", what: "Issues fixed on the first call or chat, with no follow-up needed.",
      inputs: [["r", "Resolved on first contact", 720], ["t", "Total contacts", 1000]],
      formula: "FCR = resolved first time ÷ total contacts × 100",
      compute: (v) => { if (!v.t) return { big: "–" }; const s = Math.min(v.r / v.t * 100, 100);
        return { big: pct(s), sub: `${v.t - Math.min(v.r, v.t)} contacts needed a follow-up`, band: s >= 75 ? band("good", "Strong") : s >= 65 ? band("ok", "Average") : band("bad", "Low") }; } },
    { id: "ret", title: "Retention & Churn", what: "How many customers you kept over a period (month, quarter or year).",
      inputs: [["s", "Customers at start", 1000], ["e", "Customers at end", 980], ["nw", "New customers gained", 80]],
      formula: "Retention = (end − new) ÷ start × 100 · Churn = 100 − retention",
      compute: (v) => { if (!v.s) return { big: "–" }; const r = Math.max(0, Math.min((v.e - v.nw) / v.s * 100, 100));
        return { big: pct(r) + " kept", sub: `Churn: ${pct(100 - r)} · ${Math.max(0, Math.round(v.s - (v.e - v.nw)))} customers lost`,
          band: r >= 90 ? band("good", "Healthy") : r >= 80 ? band("ok", "Watch") : band("bad", "High churn") }; } },
    { id: "clv", title: "Customer Lifetime Value (CLV)", what: "How much profit an average customer brings in over their whole relationship with you.",
      inputs: [["a", "Average purchase value ($)", 120], ["f", "Purchases per year", 4], ["y", "Customer lifespan (years)", 3], ["m", "Gross margin (%)", 40]],
      formula: "CLV = purchase value × purchases/year × years × margin",
      compute: (v) => { const rev = v.a * v.f * v.y; const clv = rev * Math.min(v.m, 100) / 100;
        return { big: money.format(clv), sub: `Lifetime revenue ${money.format(rev)} per customer` }; } },
    { id: "cc", title: "Contact Centre: Abandonment & AHT", what: "Calls that hang up before answer, and average handle time.",
      inputs: [["o", "Calls offered", 5000], ["ab", "Calls abandoned", 250], ["h", "Total handle time (minutes)", 26000]],
      formula: "Abandon = abandoned ÷ offered · AHT = handle time ÷ handled calls",
      compute: (v) => { if (!v.o) return { big: "–" }; const a = Math.min(v.ab / v.o * 100, 100); const handled = Math.max(v.o - v.ab, 0);
        const aht = handled ? v.h / handled : 0; const mm = Math.floor(aht), ss = Math.round((aht - mm) * 60);
        return { big: pct(a) + " abandoned", sub: `AHT ${mm}m ${String(ss).padStart(2, "0")}s across ${handled} handled calls`,
          band: a <= 5 ? band("good", "On target") : a <= 8 ? band("ok", "Borderline") : band("bad", "High") }; } },
    { id: "sl", title: "Service Level", what: "Share of calls answered within your target time (e.g. 80% in 20 seconds).",
      inputs: [["w", "Answered within target", 3800], ["o", "Calls offered", 5000]],
      formula: "Service level = answered within target ÷ offered × 100",
      compute: (v) => { if (!v.o) return { big: "–" }; const s = Math.min(v.w / v.o * 100, 100);
        return { big: pct(s), sub: "answered within target time", band: s >= 80 ? band("good", "Meets 80/20") : s >= 70 ? band("ok", "Close") : band("bad", "Below") }; } }
  ];

  const host = document.getElementById("calcs");
  host.innerHTML = CALCS.map((c) => `
    <article class="calc" id="${c.id}">
      <h3>${c.title}</h3><p class="what">${c.what}</p>
      ${c.inputs.map(([k, label, d]) => `<label>${label}<input type="number" min="0" step="any" inputmode="decimal" data-k="${k}" value="${d}"></label>`).join("")}
      <div class="out" aria-live="polite"><div><span class="big"></span><span class="b"></span></div><div class="sub"></div></div>
      <div class="formula">${c.formula}</div>
    </article>`).join("");

  function run(c) {
    const el = document.getElementById(c.id); const v = {};
    el.querySelectorAll("input").forEach((i) => (v[i.dataset.k] = n(i.value)));
    const r = c.compute(v);
    el.querySelector(".big").textContent = r.big; el.querySelector(".b").innerHTML = r.band || ""; el.querySelector(".sub").textContent = r.sub || "";
    return r;
  }
  CALCS.forEach((c) => { run(c); document.getElementById(c.id).addEventListener("input", () => run(c)); });

  document.getElementById("cx-copy").addEventListener("click", async (e) => {
    const lines = CALCS.map((c) => { const r = run(c); const b = document.getElementById(c.id).querySelector(".band");
      return `${c.title}: ${r.big}${b ? " (" + b.textContent + ")" : ""}${r.sub ? " | " + r.sub : ""}`; });
    try { await navigator.clipboard.writeText("CX metrics summary\n" + lines.join("\n")); e.target.textContent = "Copied ✓"; }
    catch { e.target.textContent = "Copy failed"; }
    setTimeout(() => (e.target.textContent = "Copy all results"), 1500);
  });
  document.getElementById("cx-print").addEventListener("click", () => window.print());
})();

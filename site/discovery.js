// Sends the form to SITE_CONFIG.discoveryApiUrl and renders the report.
// Expected response JSON (see docs/ARCHITECTURE.md):
// { summary, sentiment:{positive,neutral,negative}, strengths:[], painPoints:[], recommendations:[],
//   benchmarks:[{metric, customer, verticalAvg, unit}], sources:[url] }
(function () {
  const C = window.SITE_CONFIG || {};
  const out = document.getElementById("disc-out");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const list = (a) => (a && a.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>None found.</p>");

  function render(name, r) {
    const s = r.sentiment || {};
    out.innerHTML = `<div class="report">
      <div class="block"><h3>${esc(name)}: summary</h3><p>${esc(r.summary)}</p>
        ${r.sentiment ? `<p><strong>Public sentiment:</strong> ${esc(s.positive)}% positive · ${esc(s.neutral)}% neutral · ${esc(s.negative)}% negative</p>` : ""}</div>
      <div class="block"><h3>What customers like</h3>${list(r.strengths)}</div>
      <div class="block"><h3>Main pain points</h3>${list(r.painPoints)}</div>
      ${r.benchmarks && r.benchmarks.length ? `<div class="block"><h3>Compared with industry</h3><div class="table-wrap"><table>
        <thead><tr><th>Area (score 0-10)</th><th class="num">${esc(name)}</th><th class="num">Industry average</th><th>Evidence</th></tr></thead>
        <tbody>${r.benchmarks.map((b) => `<tr><td>${esc(b.metric)}</td><td class="num">${esc(b.customer)}${esc(b.unit || "")}</td><td class="num">${esc(b.verticalAvg)}${esc(b.unit || "")}</td><td class="src">${esc(b.evidence || "")}</td></tr>`).join("")}</tbody>
      </table></div></div>` : ""}
      <div class="block"><h3>Recommendations</h3>${list(r.recommendations)}</div>
      ${r.sources && r.sources.length ? `<div class="block"><h3>Sources checked</h3>${r.sources.map((u) => `<div class="src">${esc(u)}</div>`).join("")}
        ${r.skipped && r.skipped.length ? `<h3 style="margin-top:14px">Not read</h3>${r.skipped.map((s) => `<div class="src">${esc(s.url)}: ${esc(s.reason)}</div>`).join("")}` : ""}</div>` : ""}
    </div>`;
  }

  document.getElementById("disc-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(this).entries());
    const payload = {
      customer: f.customer.trim(), website: f.website, vertical: f.vertical, country: f.country,
      socials: { linkedin: f.linkedin, x: f.x, instagram: f.instagram, facebook: f.facebook, google: f.google, reviews: f.reviews }
    };
    if (!C.discoveryApiUrl) {
      out.innerHTML = `<div class="report"><div class="notice"><strong>The discovery engine isn't connected yet.</strong>
        When it is, we'll check ${esc(payload.website || "the company website")} and any social and review pages you entered for
        <strong>${esc(payload.customer)}</strong>, then compare the findings with other ${esc(payload.vertical)} companies.</div></div>`;
      return;
    }
    const btn = this.querySelector("button"); btn.disabled = true; btn.textContent = "Running… this can take a minute";
    out.innerHTML = "";
    try {
      const r = await fetch(C.discoveryApiUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "HTTP " + r.status);
      render(payload.customer, data);
    } catch (err) {
      out.innerHTML = `<div class="report"><div class="notice">Sorry, discovery failed: ${esc(err.message)}</div></div>`;
    } finally { btn.disabled = false; btn.textContent = "Run discovery"; }
  });
})();

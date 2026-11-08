(function () {
  const D = window.PRICING;
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: D.currency, maximumFractionDigits: 2 });
  const $ = (id) => document.getElementById(id);
  const num = (v) => { const n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  let state;
  function fresh() {
    return {
      pkg: "cx3",
      users: 10,
      discount: 0,
      addons: D.addons.map((a) => ({ ...a, on: false, qty: a.perUser ? 10 : 0, qtyTouched: false })),
      nextCustom: 1
    };
  }

  function renderPackages() {
    $("packages").innerHTML = D.packages.map((p) => `
      <button type="button" class="pkg" role="radio" data-id="${p.id}" aria-checked="${p.id === state.pkg}">
        <span class="n">${esc(p.name)}${p.verified ? "" : '<span class="est">est.</span>'}</span>
        <span class="p">${fmt.format(p.price)} <small>/ user / month</small></span>
        <span class="s">${esc(p.summary)}</span>
      </button>`).join("");
  }

  function renderAddons() {
    $("addons").innerHTML = state.addons.map((a, i) => `
      <tr class="${a.on ? "" : "off"}" data-i="${i}">
        <td><input type="checkbox" data-f="on" ${a.on ? "checked" : ""} aria-label="Include ${esc(a.name)}"></td>
        <td>${a.custom
            ? `<input type="text" data-f="name" value="${esc(a.name)}" aria-label="Custom item name">`
            : `${esc(a.name)}${a.verified ? "" : '<span class="est">est.</span>'}`}
          <span class="unit">${esc(a.unit)}</span></td>
        <td><input type="number" min="0" step="any" data-f="price" value="${a.price}" aria-label="Unit price"></td>
        <td><input type="number" min="0" step="1" data-f="qty" value="${a.qty}" aria-label="Quantity"></td>
        <td class="num" data-total>${fmt.format(a.on ? a.price * a.qty : 0)}${a.custom ? ' <button type="button" class="rm" data-rm aria-label="Remove">✕</button>' : ""}</td>
      </tr>`).join("");
  }

  function calc() {
    const pkg = D.packages.find((p) => p.id === state.pkg);
    const lines = [{ label: `${pkg.name} × ${state.users}`, amount: pkg.price * state.users }];
    state.addons.forEach((a) => { if (a.on && a.qty > 0) lines.push({ label: `${a.name || "Custom item"} × ${a.qty}`, amount: a.price * a.qty }); });
    const subtotal = lines.reduce((s, l) => s + l.amount, 0);
    const disc = subtotal * Math.min(state.discount, 100) / 100;
    return { lines, subtotal, disc, monthly: subtotal - disc };
  }

  function renderSummary() {
    const r = calc();
    let html = r.lines.map((l) => `<li><span>${esc(l.label)}</span><span>${fmt.format(l.amount)}</span></li>`).join("");
    if (r.disc > 0) html += `<li><span>Discount (${state.discount}%)</span><span>−${fmt.format(r.disc)}</span></li>`;
    $("lines").innerHTML = html;
    $("monthly").textContent = fmt.format(r.monthly);
    $("annual").textContent = fmt.format(r.monthly * 12);
    // update row totals without re-rendering inputs (keeps focus while typing)
    document.querySelectorAll("#addons tr").forEach((tr) => {
      const a = state.addons[tr.dataset.i];
      tr.classList.toggle("off", !a.on);
      const cell = tr.querySelector("[data-total]");
      cell.firstChild.nodeValue = fmt.format(a.on ? a.price * a.qty : 0) + (a.custom ? " " : "");
    });
  }

  function renderAll() {
    renderPackages(); renderAddons();
    $("users").value = state.users; $("discount").value = state.discount;
    renderSummary();
  }

  $("packages").addEventListener("click", (e) => {
    const b = e.target.closest(".pkg"); if (!b) return;
    state.pkg = b.dataset.id; renderPackages(); renderSummary();
  });

  $("users").addEventListener("input", (e) => {
    state.users = Math.floor(num(e.target.value));
    state.addons.forEach((a, i) => {
      if (a.perUser && !a.qtyTouched) {
        a.qty = state.users;
        const inp = document.querySelector(`#addons tr[data-i="${i}"] [data-f="qty"]`);
        if (inp) inp.value = a.qty;
      }
    });
    renderSummary();
  });

  $("discount").addEventListener("input", (e) => { state.discount = num(e.target.value); renderSummary(); });

  $("addons").addEventListener("input", (e) => {
    const tr = e.target.closest("tr"); const a = state.addons[tr.dataset.i]; const f = e.target.dataset.f;
    if (f === "on") a.on = e.target.checked;
    else if (f === "price") a.price = num(e.target.value);
    else if (f === "qty") { a.qty = Math.floor(num(e.target.value)); a.qtyTouched = true; if (a.qty > 0) { a.on = true; tr.querySelector('[data-f="on"]').checked = true; } }
    else if (f === "name") a.name = e.target.value;
    renderSummary();
  });

  $("addons").addEventListener("click", (e) => {
    if (!e.target.closest("[data-rm]")) return;
    state.addons.splice(e.target.closest("tr").dataset.i, 1); renderAddons(); renderSummary();
  });

  $("add-custom").addEventListener("click", () => {
    state.addons.push({ id: "custom" + state.nextCustom++, name: "", unit: "custom item", price: 0, qty: 1, on: true, custom: true, verified: true, qtyTouched: true });
    renderAddons(); renderSummary();
    const inputs = document.querySelectorAll('#addons [data-f="name"]'); inputs[inputs.length - 1].focus();
  });

  $("copy").addEventListener("click", async () => {
    const r = calc();
    const text = [
      "Genesys Cloud estimate",
      ...r.lines.map((l) => `- ${l.label}: ${fmt.format(l.amount)}/month`),
      ...(r.disc > 0 ? [`- Discount ${state.discount}%: -${fmt.format(r.disc)}`] : []),
      `Monthly total: ${fmt.format(r.monthly)}`,
      `Annual total: ${fmt.format(r.monthly * 12)}`
    ].join("\n");
    const btn = $("copy");
    try { await navigator.clipboard.writeText(text); btn.textContent = "Copied ✓"; }
    catch { btn.textContent = "Copy failed"; }
    setTimeout(() => (btn.textContent = "Copy summary"), 1500);
  });

  $("print").addEventListener("click", () => window.print());
  $("reset").addEventListener("click", () => { state = fresh(); renderAll(); });

  state = fresh(); renderAll();
})();

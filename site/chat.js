// Chat widget. Uses SITE_CONFIG.chatApiUrl (LLM backend) when set, otherwise built-in FAQ answers.
(function () {
  const C = window.SITE_CONFIG || {};
  const root = document.getElementById("chat-root") || document.body.appendChild(document.createElement("div"));
  root.innerHTML = `
    <button class="chat-fab" type="button" aria-label="Open chat" aria-expanded="false" aria-controls="chat-panel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
    </button>
    <section class="chat-panel" id="chat-panel" hidden aria-label="Chat">
      <div class="chat-head"><strong>Chat with us</strong><button type="button" aria-label="Close chat">✕</button></div>
      <div class="chat-log" role="log" aria-live="polite"></div>
      <div class="chat-chips"></div>
      <form class="chat-form"><input placeholder="Type a message..." aria-label="Message" autocomplete="off"><button type="submit">Send</button></form>
    </section>`;
  const fab = root.querySelector(".chat-fab"), panel = root.querySelector(".chat-panel"), log = root.querySelector(".chat-log");
  const form = root.querySelector(".chat-form"), input = form.querySelector("input"), chips = root.querySelector(".chat-chips");
  const history = [];

  const FAQ = [
    { k: ["service", "offer", "do you do", "help with"], a: "We help businesses improve customer experience: CX strategy, survey and feedback management, speech and text analytics, benchmarking and contact-centre (Genesys Cloud) consulting. See the Services page for the full list." },
    { k: ["nps", "net promoter"], a: "NPS = % promoters (scores 9-10) − % detractors (0-6). It ranges from −100 to +100. Try the CX Calculator page to work yours out." },
    { k: ["csat", "satisfaction"], a: "CSAT = satisfied responses (usually 4-5 on a 5-point scale) ÷ total responses × 100. The CX Calculator does this for you." },
    { k: ["ces", "effort"], a: "Customer Effort Score is the average answer to \"How easy was it to get your issue resolved?\" (usually 1-7). Higher means easier." },
    { k: ["price", "pricing", "cost", "genesys", "licen"], a: "Our Pricing page estimates Genesys Cloud CX licence costs: pick a package (CX 1-4), add extras and quantities, and see monthly and annual totals." },
    { k: ["discover", "research", "benchmark", "analy"], a: "Customer Discovery: enter a company name and website, and we build a CX snapshot from its website and public reviews, then compare it with its industry. Open the Customer Discovery page to start." },
    { k: ["contact", "email", "call", "talk", "meeting", "human"], a: "You can reach us through the Contact Us page. Leave your details and we'll get back to you." },
    { k: ["hello", "hi", "hey", "salam", "marhaba"], a: "Hello! How can we help you today?" }
  ];
  function faq(text) {
    const t = text.toLowerCase();
    const hit = FAQ.find(f => f.k.some(k => t.includes(k)));
    return hit ? hit.a : "Thanks for your message! I can answer questions about our services, CX metrics (NPS, CSAT, CES), pricing and customer discovery. For anything else, please use the Contact Us page and our team will reply.";
  }

  function add(role, text) {
    const d = document.createElement("div"); d.className = "msg " + (role === "user" ? "me" : "bot"); d.textContent = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  async function reply(text) {
    history.push({ role: "user", content: text });
    if (!C.chatApiUrl) { const a = faq(text); history.push({ role: "assistant", content: a }); add("bot", a); return; }
    const pending = add("bot", "…");
    try {
      const r = await fetch(C.chatApiUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-12) }) });
      if (!r.ok) throw new Error(r.status);
      const data = await r.json(); pending.textContent = data.reply || faq(text);
    } catch (e) { pending.textContent = faq(text); }
    history.push({ role: "assistant", content: pending.textContent });
  }
  function send(text) { text = text.trim(); if (!text) return; add("user", text); chips.hidden = true; reply(text); }

  ["What services do you offer?", "How is NPS calculated?", "Genesys pricing", "Customer discovery"].forEach(q => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = () => send(q); chips.appendChild(b);
  });
  function toggle(open) {
    panel.hidden = !open; fab.setAttribute("aria-expanded", open);
    if (open) { if (!log.children.length) add("bot", "Hi! 👋 How can we help you today?"); input.focus(); }
  }
  fab.onclick = () => toggle(panel.hidden);
  root.querySelector(".chat-head button").onclick = () => { toggle(false); fab.focus(); };
  form.onsubmit = (e) => { e.preventDefault(); send(input.value); input.value = ""; };
})();

// Injects the shared sidebar, footer and chat widget into every page.
(function () {
  const C = window.SITE_CONFIG || {};
  const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const links = [
    ["index.html", "Home"], ["services.html", "Services"], ["cx-calculator.html", "CX Calculator"],
    ["discovery.html", "Customer Discovery"], ["pricing.html", "Pricing"], ["contact.html", "Contact Us"]
  ];
  const nav = links.map(([href, label]) =>
    `<a href="${href}"${href === page || (page === "" && href === "index.html") ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  const side = document.getElementById("sidebar");
  if (side) side.innerHTML = `
    <a class="brand" href="index.html">${C.brand || "CX & CA Consultation"}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav">${nav}</nav>`;
  const btn = side && side.querySelector(".menu-btn");
  if (btn) btn.addEventListener("click", () => {
    const open = side.classList.toggle("open"); btn.setAttribute("aria-expanded", open);
  });
  const foot = document.getElementById("footer");
  if (foot) foot.innerHTML = `<span>Copyright © ${new Date().getFullYear()} ${(C.brand || "").toUpperCase()} - All rights reserved.</span>`;
})();

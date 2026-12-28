onData(() => {
  if (CARS.length) $("all").textContent = `شوف كل السيارات (${CARS.length})`;

  /* ---------- الأقسام ---------- */
  $("sections").innerHTML = SECTIONS.map((s, n) => {
    const list = (s.ids ? s.ids.map(id => CARS.find(c => c.id === id)).filter(Boolean) : CARS.filter(c => matches(c, s.where)));
    if (s.sort) list.sort(SORTS[s.sort]);
    const cars = list.slice(0, s.limit || 6);
    if (!cars.length) return "";
    const query = new URLSearchParams(Object.entries(s.where || {}).flatMap(([k, v]) => [].concat(v).map(x => [k, x])));
    if (s.sort && s.sort !== "new") query.set("sort", s.sort);
    return `<section class="shelf${s.look === "dark" ? " dark" : ""}" aria-labelledby="sec-${n}"><div class="wrap">
      <div class="shelf-head"><h2 id="sec-${n}">${esc(s.title).replace(/[$₪€]\s?[\d,.]+/g, m => `<bdi dir="ltr">${m}</bdi>`)}</h2><a href="cars.html${query.size ? "?" + esc(query) : ""}">شوف الكل</a></div>
      <div class="grid">${cars.map((c, i) => card(c, s.look === "lead" && i === 0)).join("")}</div>
    </div></section>`;
  }).join("");

  /* ---------- الطلب والزيارة ---------- */
  $("request").addEventListener("submit", e => { e.preventDefault(); window.open(wa(`مرحبا، بدوّر على: ${$("r-want").value.trim()}`), "_blank", "noopener"); });
  const later = `<span class="later">رح ينضاف قريباً</span>`;
  $("info").innerHTML = [
    ["العنوان", SHOWROOM.address && (SHOWROOM.mapUrl ? `<a href="${esc(SHOWROOM.mapUrl)}" target="_blank" rel="noopener">${esc(SHOWROOM.address)}</a>` : esc(SHOWROOM.address))],
    ["ساعات الدوام", esc(SHOWROOM.hours)],
    ["واتساب", SHOWROOM.contacts.map(p => `${p.name ? esc(p.name) + ": " : ""}<a href="${esc(wa("مرحبا، عندي سؤال عن سيارات المعرض.", p.number))}" target="_blank" rel="noopener"><bdi dir="ltr">+${esc(p.number)}</bdi></a>`).join("<br>")],
    ...(SHOWROOM.phone ? [["تلفون", `<a href="tel:${esc(SHOWROOM.phone)}"><bdi dir="ltr">${esc(SHOWROOM.phone)}</bdi></a>`]] : []),
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v || later}</dd></div>`).join("");
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
});

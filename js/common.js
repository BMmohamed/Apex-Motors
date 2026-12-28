/* أدوات مشتركة بين كل الصفحات */
const $ = id => document.getElementById(id);
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => n.toLocaleString("en-US");
const money = n => `<bdi>${SHOWROOM.currency}${num(n)}</bdi>`;
const wa = text => `https://wa.me/${SHOWROOM.whatsapp}?text=${encodeURIComponent(text)}`;
const countText = n => n === 0 ? "ما في سيارات" : n === 1 ? "سيارة وحدة" : n === 2 ? "سيارتين" : n <= 10 ? `${n} سيارات` : `${n} سيارة`;
const picture = c => c.photos?.[0] ? `<img src="${esc(c.photos[0])}" alt="${esc(c.make + " " + c.model)}" loading="lazy">` : drawCar(c.type, c.paint);

/* المعرض للسيارات الجديدة: زيرو، وأحياناً كسر زيرو. الحالة بتنحسب من الممشى */
for (const c of CARS) c.state = c.km ? "كسر زيرو" : "زيرو";

const SORTS = { new: (a, b) => (b.fresh || 0) - (a.fresh || 0) || !!a.km - !!b.km || b.year - a.year, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price };

/* توحيد الأحرف عشان البحث يلاقي "اوكتافيا" و"أوكتافيا" */
const plain = s => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

function matches(c, w = {}) {
  const one = k => { const v = [].concat(w[k] || []).map(String); return !v.length || v.includes(String(c[k])); };
  const text = plain(`${c.make} ${c.model} ${c.en} ${c.year} ${c.color} ${c.state} ${TYPES[c.type]}`);
  return one("state") && one("make") && one("type") && one("fuel") && one("gear") && (!w.max || c.price <= w.max) && one("year")
    && plain(w.q || "").split(/\s+/).every(p => text.includes(p));
}

function card(c, lead) {
  return `<article class="card${lead ? " lead" : ""}">
    <div class="shot">${picture(c)}</div>
    <div class="info">
      <h3><a href="car.html?id=${c.id}">${esc(c.make)} ${esc(c.model)}</a></h3>
      <p class="price">${money(c.price)}</p>
      <p class="spec">${c.fresh ? "<strong>وصلت جديد</strong>" : ""}<b>${c.state}</b>${c.km ? `<span>${num(c.km)} كم</span>` : ""}<span>${c.year}</span><span>${esc(c.fuel)}</span><span>${esc(c.gear)}</span></p>
    </div>
  </article>`;
}

$("year").textContent = new Date().getFullYear();

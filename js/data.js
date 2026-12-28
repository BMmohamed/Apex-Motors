/* قراءة السيارات والأقسام ومعلومات المعرض من قاعدة البيانات */
const TYPES = { sedan: "سيدان", suv: "جيب SUV", hatch: "هاتشباك", coupe: "كوبيه", pickup: "بك أب" };
let ALL = [], CARS = [], SECTIONS = []; // ALL فيها المباعة كمان، وCARS بس المعروضة والمحجوزة

const photoUrl = p => p.startsWith("photos/") ? p : `${DB.url}/storage/v1/object/public/cars/${p}`;

async function fetchSite() {
  const get = async path => {
    const r = await fetch(`${DB.url}/rest/v1/${path}`, { headers: { apikey: DB.key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Error(r.status);
    return r.json();
  };
  const [cars, sections, showroom, contacts] = await Promise.all([
    get("cars?select=*,car_photos(path,thumb,credit,position)&order=created_at.desc"),
    get("sections?select=*&order=position,id"), get("showroom?select=*"), get("contacts?select=name,number&order=position,id"),
  ]);
  return { cars, sections, showroom: showroom[0], contacts };
}

function useSite({ cars, sections, showroom: s, contacts }) {
  ALL = cars.map(({ car_photos, ...c }) => {
    const photos = car_photos.sort((a, b) => a.position - b.position);
    return { ...c, state: c.km ? "كسر زيرو" : "زيرو", photos: photos.map(p => photoUrl(p.path)), thumb: photos[0] && photoUrl(photos[0].thumb || photos[0].path), credit: photos.find(p => p.credit)?.credit };
  });
  CARS = ALL.filter(c => c.status !== "sold");
  SECTIONS = sections.map(x => ({ title: x.title, limit: x.max_cars, look: x.look, ...(x.car_ids ? { ids: x.car_ids } : { where: x.rule, sort: x.sort }) }));
  if (s) SHOWROOM = { address: s.address, mapUrl: s.map_url, hours: s.hours, phone: s.phone, currency: s.currency, contacts };
}

/* بتشغّل الصفحة بعد وصول البيانات. إذا النت ضعيف بتجرّب مرتين، وبعدها بتعرض آخر نسخة محفوظة عند الزائر */
async function onData(page) {
  const place = $("car") || $("sections") || $("results");
  const wait = setTimeout(() => { if (!place.textContent.trim() || place.id === "results") $(place.id === "results" ? "grid" : place.id).innerHTML = `<p class="wrap loading" role="status">عم نحمّل السيارات...</p>`; }, 400);
  let data;
  try { data = await fetchSite().catch(fetchSite); try { localStorage.setItem("site", JSON.stringify(data)); } catch {} }
  catch { try { data = JSON.parse(localStorage.getItem("site")); } catch {} }
  clearTimeout(wait);
  if (data) useSite(data);
  if (data || place.id === "sections") { place.querySelector(".loading")?.remove(); page(); }
  if (!data) place.innerHTML = `<div class="wrap gone"><h2>ما قدرنا نحمّل السيارات</h2><p>يمكن النت ضعيف. جرّب مرة ثانية، أو اسألنا عالواتساب.</p><a href="">جرّب مرة ثانية</a> <a href="${esc(wa("مرحبا، شو السيارات المتوفرة عندكم؟"))}" target="_blank" rel="noopener">اسألنا واتساب</a></div>`;
  for (const p of document.querySelectorAll(".sample")) p.hidden = !CARS.some(c => c.credit);
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

/* لوحة التحكم. الصلاحيات الفعلية بقاعدة البيانات، وهالصفحة واجهة إلها بس */
const sb = supabase.createClient(DB.url, DB.key), view = $("view");
const FUEL = ["بنزين", "ديزل", "هايبرد", "كهرباء"], GEAR = ["أوتوماتيك", "عادي"];
const STATUS = { live: "معروضة", reserved: "محجوزة", sold: "مباعة", draft: "مسودة" };
const MAKES = ["مرسيدس", "بي إم دبليو", "أودي", "بورش", "رنج روفر", "لكزس", "تويوتا", "هيونداي", "كيا", "نيسان", "شيفروليه", "فورد", "فولكسفاغن"];
const COLORS = { "أبيض": "#eceded", "أسود": "#1d1d1f", "فضي": "#b4b8bc", "رمادي": "#77787a", "أحمر": "#a3261f", "أزرق": "#2b4a78", "كحلي": "#1c2a44", "بيج": "#b9ab98", "بني": "#5a4031", "أخضر": "#33523f", "أصفر": "#c4d92e", "ذهبي": "#b99a5b" };
let cars = [], sections = [], showroom = {}, contacts = [], dirty = false, busy = false, here = "", photos = [], gone = [];

/* ---------- أدوات ---------- */
let toastTimer;
function toast(text, bad) { const t = $("toast"); t.textContent = text; t.className = "on" + (bad ? " bad" : ""); clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ""; }, bad ? 7000 : 3000); }
const ok = r => { if (r.error) throw r.error; return r.data; };
/* تعديل لازم يصيب سطر فعلاً، وإلا معناها ما في صلاحية */
const hit = r => { if (!ok(r)?.length) throw Error("nothing changed"); return r.data; };
function explain(e) {
  console.error(e);
  if (!navigator.onLine || /fetch|network|timeout/i.test(e.message)) return "ما في اتصال. تأكد من النت وجرّب مرة ثانية";
  if (e.code === "42501" || e.code === "PGRST301" || /jwt|nothing changed|security/i.test(e.message)) return "انتهى الدخول. اطلع وادخل من جديد";
  return "ما زبطت العملية. جرّب مرة ثانية";
}
/* أرقام عربية أو فواصل: كلها بتنقرأ */
const digits = v => String(v).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[^\d]/g, "");
const opts = (list, on) => list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(on ?? "") ? " selected" : ""}>${esc(t)}</option>`).join("");
const same = list => list.map(x => [x, x]);
const name = c => `${c.make} ${c.model}`;
const mainPhoto = c => c.car_photos[0] && photoUrl(c.car_photos[0].thumb || c.car_photos[0].path);
function sure(text, yes) {
  return new Promise(done => {
    $("ask-text").textContent = text; $("ask-yes").textContent = yes; $("ask-yes").className = "risk";
    $("ask").returnValue = ""; $("ask").showModal(); $("ask-no").focus();
    $("ask-yes").onclick = () => $("ask").close("yes"); $("ask-no").onclick = () => $("ask").close();
    $("ask").onclose = () => done($("ask").returnValue === "yes");
  });
}
/* بيمنع الكبس مرتين، وبيعرض الخطأ إذا صار */
async function work(btn, text, fn) {
  if (busy) return;
  busy = true; const old = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = text; }
  try { return await fn(t => { if (btn) btn.textContent = t; }); }
  catch (e) { toast(explain(e), true); }
  finally { busy = false; if (btn) { btn.disabled = false; btn.textContent = old; } }
}
function wrong(id, text) { const i = $(id); i.setAttribute("aria-invalid", "true"); i.addEventListener("input", () => i.removeAttribute("aria-invalid"), { once: true }); i.focus(); i.scrollIntoView({ block: "center" }); toast(text, true); return false; }

/* ---------- الدخول ---------- */
function login(message = "") {
  $("tabs").hidden = $("out").hidden = true;
  view.innerHTML = `<form class="login" id="login"><h1>لوحة التحكم</h1>
    <div><label for="email">الإيميل</label><input id="email" type="email" autocomplete="username" dir="ltr" required></div>
    <div><label for="pass">كلمة السر</label><input id="pass" type="password" autocomplete="current-password" dir="ltr" required></div>
    <p class="err" id="login-err" role="alert">${esc(message)}</p><button>ادخل</button></form>`;
  $("login").addEventListener("submit", e => {
    e.preventDefault(); $("login-err").textContent = "";
    work(e.submitter, "لحظة...", async () => {
      const { error } = await sb.auth.signInWithPassword({ email: $("email").value.trim(), password: $("pass").value });
      if (error) { if (error.status === 400) return void ($("login-err").textContent = "الإيميل أو كلمة السر غلط"); throw error; }
      await enter();
    });
  });
}
async function enter() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return login();
  view.innerHTML = `<p class="loading" role="status">لحظة...</p>`;
  try {
    if (!ok(await sb.from("admins").select("user_id")).length) { await sb.auth.signOut(); return login("هالحساب ما إله صلاحية على اللوحة"); }
    await load();
  } catch (e) {
    view.innerHTML = `<div class="gone"><h1>ما قدرنا نفتح اللوحة</h1><p>${explain(e)}</p><button type="button" id="again">جرّب مرة ثانية</button></div>`;
    $("again").onclick = enter; $("out").hidden = false; return;
  }
  $("tabs").hidden = $("out").hidden = false; route();
}
async function load() {
  const [a, b, c, d] = (await Promise.all([
    sb.from("cars").select("*,car_photos(*)").order("created_at", { ascending: false }),
    sb.from("sections").select("*").order("position").order("id"),
    sb.from("showroom").select("*"), sb.from("contacts").select("*").order("position").order("id"),
  ])).map(ok);
  for (const x of a) x.car_photos.sort((p, q) => p.position - q.position);
  cars = a; sections = b; showroom = c[0]; contacts = d;
}

/* ---------- التنقل ---------- */
function route() {
  const [page, id] = (location.hash.slice(1) || "cars").split("/");
  here = location.hash; dirty = false; gone = [];
  for (const p of photos) if (p.blob) URL.revokeObjectURL(p.url);
  photos = [];
  for (const a of $("tabs").children) ({ car: "#cars", section: "#sections" }[page] || "#" + page) === a.hash ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  if (page === "car") carForm(cars.find(c => c.id === +id)); else if (page === "section") sectionForm(sections.find(s => s.id === +id));
  else if (page === "sections") sectionList(); else if (page === "showroom") showroomForm(); else carList();
  scrollTo(0, 0);
}
const go = hash => { dirty = false; if (location.hash === hash) route(); else location.hash = hash; };
addEventListener("hashchange", async () => {
  if ($("tabs").hidden || location.hash === here) return;
  if (busy) { history.replaceState(null, "", here || "#cars"); return toast("استنى لحد ما يخلص الحفظ", true); }
  if (dirty) {
    const to = location.hash; history.replaceState(null, "", here || "#cars");
    if (!await sure("في تعديلات ما انحفظت. بدك تطلع بدون حفظ؟", "اطلع بدون حفظ")) return;
    history.replaceState(null, "", to || "#cars");
  }
  route();
});
addEventListener("beforeunload", e => { if (dirty || busy) e.preventDefault(); });
view.addEventListener("input", e => { if (e.target.closest("form.edit")) dirty = true; });
$("out").addEventListener("click", async () => { if (busy || dirty && !await sure("في تعديلات ما انحفظت. بدك تطلع بدون حفظ؟", "اطلع بدون حفظ")) return; dirty = false; await sb.auth.signOut({ scope: "local" }); login(); });

/* ---------- قائمة السيارات ---------- */
function carList() {
  view.innerHTML = `<div class="head"><h1>السيارات</h1><a class="btn" href="#car/new">+ سيارة جديدة</a></div>
    <label for="find-car" class="sr">دوّر على سيارة</label><input id="find-car" type="search" placeholder="دوّر على سيارة">
    <ul class="list" id="car-list"></ul>`;
  const draw = () => {
    const q = plain($("find-car").value.trim()), list = cars.filter(c => plain(`${name(c)} ${c.en} ${c.year} ${STATUS[c.status]}`).includes(q));
    $("car-list").innerHTML = list.map(c => `<li class="row${["draft", "sold"].includes(c.status) ? " off" : ""}">
      <div class="pic">${mainPhoto(c) ? `<img src="${esc(mainPhoto(c))}" alt="" loading="lazy">` : `<span class="hint">بدون صور</span>`}</div>
      <div><h2>${esc(name(c))}</h2><p>${money(c.price)}، ${c.year}، ${c.km ? "كسر زيرو" : "زيرو"}</p></div>
      <div class="do"><select data-id="${c.id}" aria-label="حالة ${esc(name(c))}">${opts(Object.entries(STATUS), c.status)}</select><a class="btn plain" href="#car/${c.id}" aria-label="عدّل ${esc(name(c))}">تعديل</a></div></li>`).join("")
      || `<li>${cars.length ? "ما في سيارة بهالاسم." : "لسا ما في سيارات. ضيف أول وحدة من الزر فوق."}</li>`;
  };
  draw();
  $("find-car").addEventListener("input", draw);
  $("car-list").addEventListener("change", async e => {
    const s = e.target, c = cars.find(x => x.id === +s.dataset.id), status = s.value; s.disabled = true;
    try { hit(await sb.from("cars").update({ status }).eq("id", c.id).select("id")); c.status = status; toast(`${name(c)}: ${STATUS[status]}`); }
    catch (err) { toast(explain(err), true); }
    draw();
  });
}

/* ---------- الصور: بتتصغّر على الموبايل قبل الرفع ---------- */
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    const make = (max, q) => new Promise((yes, no) => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(b => b ? yes(b) : no(Error("blob")), "image/jpeg", q);
    });
    return [await make(1600, .8), await make(720, .75)];
  } finally { URL.revokeObjectURL(url); }
}
function drawPhotos() {
  $("photos").innerHTML = photos.map((p, i) => `<div class="ph"><div class="im"><img src="${esc(p.url)}" alt="صورة ${i + 1}">${i ? "" : "<b>الرئيسية</b>"}</div>
    <div>${i ? `<button type="button" data-do="main" data-i="${i}">رئيسية</button><button type="button" data-do="up" data-i="${i}" aria-label="قدّم صورة ${i + 1}">قدّم</button>` : ""}<button type="button" data-do="del" data-i="${i}" aria-label="شيل صورة ${i + 1}">شيل</button></div></div>`).join("");
}

/* ---------- إضافة وتعديل سيارة ---------- */
function carForm(c) {
  if (!c && location.hash !== "#car/new") return go("#cars");
  const v = c || { km: 0, year: new Date().getFullYear(), fresh: true, type: "suv", status: "draft", car_photos: [] };
  let id = c?.id; /* بيضل محفوظ إذا انقطع النت بنص الإضافة، فما بتنضاف السيارة مرتين */
  photos = v.car_photos.map(p => ({ id: p.id, path: p.path, thumb: p.thumb, url: photoUrl(p.thumb || p.path) }));
  view.innerHTML = `<h1>${c ? esc(name(c)) : "سيارة جديدة"}</h1><form class="edit" id="car-form" novalidate>
    <div class="set"><div class="photos" id="photos"></div>
      <label class="pick"><span id="pick-text">ضيف صور<br><span class="hint">من الكاميرا أو المعرض، أكتر من صورة سوا</span></span><input type="file" id="files" accept="image/*" multiple></label></div>
    <div class="set">
      <div><label for="make">الشركة</label><input id="make" list="makes" maxlength="60" value="${esc(v.make || "")}"><datalist id="makes">${[...new Set([...cars.map(x => x.make), ...MAKES])].map(m => `<option value="${esc(m)}">`).join("")}</datalist></div>
      <div><label for="model">الموديل</label><input id="model" maxlength="80" value="${esc(v.model || "")}" placeholder="مثلاً: لاندكروزر 300 VX"></div>
      <div><label for="en">الاسم بالإنجليزي <span class="hint">(اختياري، بيساعد بالبحث)</span></label><input id="en" dir="ltr" maxlength="120" value="${esc(v.en || "")}"></div>
      <div class="two"><div><label for="price">السعر ${esc(showroom.currency)}</label><input id="price" inputmode="numeric" dir="ltr" value="${v.price ? num(v.price) : ""}"></div>
        <div><label for="car-year">سنة الصنع</label><input id="car-year" inputmode="numeric" dir="ltr" value="${v.year}"></div></div>
      <div><label for="km">الممشى بالكيلومتر</label><input id="km" inputmode="numeric" dir="ltr" value="${num(v.km)}" aria-describedby="km-hint"><p class="hint" id="km-hint"></p></div>
      <div class="two"><div><label for="type">الشكل</label><select id="type">${opts(Object.entries(TYPES), v.type)}</select></div>
        <div><label for="fuel">الوقود</label><select id="fuel">${opts(same([...new Set([...FUEL, ...(v.fuel ? [v.fuel] : [])])]), v.fuel)}</select></div></div>
      <div class="two"><div><label for="gear">الجير</label><select id="gear">${opts(same([...new Set([...GEAR, ...(v.gear ? [v.gear] : [])])]), v.gear)}</select></div>
        <div><label for="engine">المحرك</label><input id="engine" dir="ltr" maxlength="40" value="${esc(v.engine || "")}" placeholder="2000cc"></div></div>
      <div><label for="color">اللون</label><input id="color" list="colors" maxlength="40" value="${esc(v.color || "")}"><datalist id="colors">${Object.keys(COLORS).map(x => `<option value="${x}">`).join("")}</datalist></div>
      <div><label for="note">وصف <span class="hint">(اختياري)</span></label><textarea id="note" rows="4" maxlength="2000" placeholder="مثلاً: فل كامل، فتحة سقف بانوراما">${esc(v.note || "")}</textarea></div>
      <label class="check"><input type="checkbox" id="fresh"${v.fresh ? " checked" : ""}> وصلت جديد، وبتطلع أول وحدة</label>
    </div>
    <div class="save">${!c || c.status === "draft" ? `<button data-status="live">انشر</button><button class="plain" data-status="draft">احفظ مسودة</button>` : `<button class="wide" data-status="${c.status}">احفظ التعديلات</button>`}
      ${c ? `<button type="button" class="plain wide" id="del">احذف السيارة</button>` : ""}</div></form>`;
  drawPhotos();
  const kmHint = () => { $("km-hint").textContent = +digits($("km").value) ? "رح تظهر: كسر زيرو" : "رح تظهر: زيرو"; };
  kmHint(); $("km").addEventListener("input", kmHint);
  for (const k of ["price", "km"]) $(k).addEventListener("blur", () => { const n = digits($(k).value); $(k).value = n ? num(+n) : ""; });

  $("files").addEventListener("change", async e => {
    const files = [...e.target.files]; e.target.value = ""; let bad = 0;
    if (!files.length || busy) return;
    const form = $("car-form"), text = $("pick-text").innerHTML; busy = true; dirty = true;
    for (const [i, f] of files.entries()) {
      $("pick-text").textContent = `عم نجهّز ${i + 1} من ${files.length}...`;
      try { const [blob, small] = await shrink(f); if (!form.isConnected) break; photos.push({ blob, small, url: URL.createObjectURL(small) }); drawPhotos(); } catch { bad++; }
    }
    busy = false; if (form.isConnected) $("pick-text").innerHTML = text;
    if (bad) toast(bad === 1 ? "في صورة ما قدرنا نفتحها. جرّب صورة JPG" : `في ${bad} صور ما قدرنا نفتحهم. جرّب صور JPG`, true);
  });
  $("photos").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || busy) return;
    const i = +b.dataset.i, [p] = photos.splice(i, 1);
    if (b.dataset.do === "main") photos.unshift(p); else if (b.dataset.do === "up") photos.splice(i - 1, 0, p);
    else { if (p.id || p.path) gone.push(p); if (p.blob) URL.revokeObjectURL(p.url); }
    dirty = true; drawPhotos();
  });
  $("del")?.addEventListener("click", async () => {
    if (!await sure(`بدك تحذف ${name(c)} مع صورها؟ ما فيك ترجّعها بعدين. إذا انباعت، الأحسن تغيّر حالتها لـ"مباعة".`, "احذفها")) return;
    work($("del"), "عم نحذف...", async () => { hit(await sb.from("cars").delete().eq("id", id).select("id")); await wipe(c.car_photos); await load(); toast("انحذفت السيارة"); busy = false; go("#cars"); });
  });
  $("car-form").addEventListener("submit", e => {
    e.preventDefault();
    const row = { make: $("make").value.trim(), model: $("model").value.trim(), en: $("en").value.trim(), price: +digits($("price").value), year: +digits($("car-year").value), km: +digits($("km").value), type: $("type").value, fuel: $("fuel").value, gear: $("gear").value, engine: $("engine").value.trim(), color: $("color").value.trim(), note: $("note").value.trim(), fresh: $("fresh").checked };
    const status = (e.submitter || $("car-form").querySelector("[data-status]")).dataset.status;
    if (!row.make) return wrong("make", "اكتب اسم الشركة");
    if (!row.model) return wrong("model", "اكتب الموديل");
    if (!row.price && status !== "draft") return wrong("price", "اكتب السعر");
    if (row.price > 2e9) return wrong("price", "السعر كبير كتير");
    if (row.year < 1990 || row.year > new Date().getFullYear() + 2) return wrong("car-year", "سنة الصنع مش مزبوطة");
    if (row.km > 1e6) return wrong("km", "الممشى مش مزبوط");
    row.paint = Object.entries(COLORS).find(([k]) => row.color.startsWith(k))?.[1] || v.paint || "#8b8f94";
    work(e.submitter, "عم نحفظ...", async say => {
      /* الجديدة بتنحفظ مسودة لحد ما تنرفع كل صورها، فالزبون ما بيشوف سيارة ناقصة */
      if (id) hit(await sb.from("cars").update(row).eq("id", id).select("id"));
      else id = ok(await sb.from("cars").insert({ ...row, status: "draft" }).select("id").single()).id;
      const fresh = photos.filter(p => !p.id);
      for (const [i, p] of fresh.entries()) {
        say(`صورة ${i + 1} من ${fresh.length}...`);
        const key = p.key ||= `${id}/${crypto.randomUUID()}`, set = { contentType: "image/jpeg", cacheControl: "31536000" };
        for (const [k, blob, path] of [["path", p.blob, key + ".jpg"], ["thumb", p.small, key + "-s.jpg"]]) if (!p[k]) {
          const r = await sb.storage.from("cars").upload(path, blob, set);
          if (r.error && !/exists|duplicate/i.test(r.error.message)) throw r.error;
          p[k] = path;
        }
        p.id = ok(await sb.from("car_photos").insert({ car_id: id, path: p.path, thumb: p.thumb, position: photos.indexOf(p) }).select("id").single()).id;
      }
      say("عم نحفظ...");
      for (const r of await Promise.all(photos.map((p, i) => sb.from("car_photos").update({ position: i }).eq("id", p.id).select("id")))) hit(r);
      if (gone.some(p => p.id)) ok(await sb.from("car_photos").delete().in("id", gone.filter(p => p.id).map(p => p.id)));
      await wipe(gone);
      hit(await sb.from("cars").update({ status }).eq("id", id).select("id"));
      await load();
      toast(c && c.status !== "draft" ? "انحفظت التعديلات" : status === "draft" ? "انحفظت كمسودة" : "انتشرت السيارة عالموقع");
      busy = false; go("#cars");
    });
  });
}
/* حذف ملفات الصور. إذا ما زبط، السيارة محذوفة أصلاً والملف ما بيظهر لحدا */
async function wipe(list) {
  const files = list.flatMap(p => [p.path, p.thumb]).filter(f => f && !f.startsWith("photos/"));
  if (files.length) try { ok(await sb.storage.from("cars").remove(files)); } catch (e) { console.warn(e); }
}

/* ---------- أقسام الصفحة الرئيسية ---------- */
function sectionList() {
  const say = s => s.car_ids ? `بتختارها بإيدك: ${countText(s.car_ids.length)}` : Object.entries(s.rule).map(([k, v]) => k === "max" ? `لحد ${num(+v)}` : k === "type" ? TYPES[v] : v).join("، ") || "كل السيارات";
  view.innerHTML = `<div class="head"><h1>أقسام الرئيسية</h1><a class="btn" href="#section/new">+ قسم جديد</a></div><p class="hint">بيظهروا بالموقع بنفس هالترتيب. القسم اللي ما فيه سيارات بيختفي لحاله.</p>
    <ul class="list" id="sec-list">${sections.map((s, i) => `<li class="sec"><h2>${esc(s.title)}</h2><p class="hint">${esc(say(s))}${s.visible ? "" : "، مخفي"}</p><div class="do">
      <a class="btn plain" href="#section/${s.id}">تعديل</a>${i ? `<button type="button" class="plain" data-do="up" data-i="${i}">ارفعه لفوق</button>` : ""}<button type="button" class="plain" data-do="eye" data-i="${i}">${s.visible ? "خبّيه" : "أظهره"}</button></div></li>`).join("") || "<li>لسا ما في أقسام.</li>"}</ul>`;
  $("sec-list").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const i = +b.dataset.i, s = sections[i];
    work(b, "لحظة...", async () => {
      if (b.dataset.do === "eye") hit(await sb.from("sections").update({ visible: !s.visible }).eq("id", s.id).select("id"));
      else { const order = [...sections]; order.splice(i, 1); order.splice(i - 1, 0, s); for (const r of await Promise.all(order.map((x, n) => sb.from("sections").update({ position: n }).eq("id", x.id).select("id")))) hit(r); }
      await load(); sectionList();
    });
  });
}
function sectionForm(s) {
  if (!s && location.hash !== "#section/new") return go("#sections");
  const v = s || { title: "", rule: {}, sort: "new", max_cars: 3, look: "" }, r = v.rule, any = [["", "الكل"]];
  view.innerHTML = `<h1>${s ? esc(s.title) : "قسم جديد"}</h1><form class="edit" id="sec-form" novalidate>
    <div class="set"><div><label for="title">اسم القسم</label><input id="title" maxlength="80" value="${esc(v.title)}" placeholder="مثلاً: سيارات عائلية"></div>
      <div role="radiogroup" aria-label="السيارات اللي بالقسم"><span class="lab">السيارات اللي بالقسم</span>
        <label class="check"><input type="radio" name="kind" value="rule"${v.car_ids ? "" : " checked"}> حسب شرط، وبتتحدّث لحالها</label>
        <label class="check"><input type="radio" name="kind" value="ids"${v.car_ids ? " checked" : ""}> بختارها بإيدي</label></div></div>
    <div class="set" id="by-rule">
      <div class="two"><div><label for="s-type">الشكل</label><select id="s-type">${opts([...any, ...Object.entries(TYPES)], r.type)}</select></div><div><label for="s-state">الحالة</label><select id="s-state">${opts([...any, ...same(["زيرو", "كسر زيرو"])], r.state)}</select></div></div>
      <div class="two"><div><label for="s-make">الشركة</label><select id="s-make">${opts([...any, ...same([...new Set([...cars.map(c => c.make), ...(r.make ? [r.make] : [])])])], r.make)}</select></div><div><label for="s-fuel">الوقود</label><select id="s-fuel">${opts([...any, ...same(FUEL)], r.fuel)}</select></div></div>
      <div class="two"><div><label for="s-max">السعر لحد</label><input id="s-max" inputmode="numeric" dir="ltr" value="${r.max ? num(+r.max) : ""}" placeholder="بدون حد"></div><div><label for="s-sort">الترتيب</label><select id="s-sort">${opts([["new", "الأحدث"], ["low", "الأرخص"], ["high", "الأغلى"]], v.sort)}</select></div></div></div>
    <div class="cars-pick" id="by-ids" role="group" aria-label="اختار السيارات">${cars.map(c => `<label class="check"><input type="checkbox" value="${c.id}"${v.car_ids?.includes(c.id) ? " checked" : ""}> ${esc(name(c))} ${c.year}</label>`).join("")}</div>
    <div class="two"><div><label for="s-count">أكتر عدد سيارات</label><select id="s-count">${opts(same([...new Set([2, 3, 4, 6, 9, 12, v.max_cars])].sort((a, b) => a - b)), v.max_cars)}</select></div>
      <div><label for="s-look">الشكل بالموقع</label><select id="s-look">${opts([["", "عادي"], ["lead", "أول سيارة كبيرة"], ["dark", "خلفية سودا"]], v.look)}</select></div></div>
    <div class="save"><button class="wide">احفظ القسم</button>${s ? `<button type="button" class="plain wide" id="sec-del">احذف القسم</button>` : ""}</div></form>`;
  const form = $("sec-form"), kind = () => { const m = form.kind.value === "ids"; $("by-ids").hidden = !m; $("by-rule").hidden = m; };
  kind(); form.addEventListener("change", kind);
  $("s-max").addEventListener("blur", () => { const n = digits($("s-max").value); $("s-max").value = n ? num(+n) : ""; });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const title = $("title").value.trim(), manual = form.kind.value === "ids", ids = [...$("by-ids").querySelectorAll(":checked")].map(i => +i.value);
    if (!title) return wrong("title", "اكتب اسم القسم");
    if (manual && !ids.length) return toast("اختار سيارة وحدة عالأقل", true);
    /* المختارة بالإيد بتضل بترتيب اختيارها القديم، والجديدة بآخرها */
    const kept = (v.car_ids || []).filter(x => ids.includes(x));
    const rule = manual ? {} : Object.fromEntries([["type", $("s-type").value], ["state", $("s-state").value], ["make", $("s-make").value], ["fuel", $("s-fuel").value], ["max", +digits($("s-max").value)]].filter(([, x]) => x));
    const row = { title, rule, car_ids: manual ? [...kept, ...ids.filter(x => !kept.includes(x))] : null, sort: $("s-sort").value, max_cars: +$("s-count").value, look: $("s-look").value };
    work(e.submitter, "عم نحفظ...", async () => {
      hit(s ? await sb.from("sections").update(row).eq("id", s.id).select("id") : await sb.from("sections").insert({ ...row, position: Math.max(-1, ...sections.map(x => x.position)) + 1 }).select("id"));
      await load(); toast("انحفظ القسم"); busy = false; go("#sections");
    });
  });
  $("sec-del")?.addEventListener("click", async () => {
    if (!await sure(`بدك تحذف قسم "${s.title}"؟ السيارات نفسها ما بتنحذف.`, "احذفه")) return;
    work($("sec-del"), "عم نحذف...", async () => { hit(await sb.from("sections").delete().eq("id", s.id).select("id")); await load(); toast("انحذف القسم"); busy = false; go("#sections"); });
  });
}

/* ---------- معلومات المعرض ---------- */
function showroomForm() {
  const line = (p = {}) => `<div class="contact"><div><label>الاسم<input data-k="name" maxlength="60" value="${esc(p.name || "")}" placeholder="المبيعات"></label></div><div><label>الرقم<input data-k="number" inputmode="tel" dir="ltr" value="${p.number ? "+" + esc(p.number) : ""}" placeholder="+963..."></label></div><button type="button" class="plain" aria-label="شيل هالرقم">شيل</button></div>`;
  view.innerHTML = `<h1>معلومات المعرض</h1><form class="edit" id="info-form" novalidate>
    <div class="set"><div><h2>أرقام الواتساب</h2><p class="hint">أول رقم هو اللي بتروح عليه أزرار الواتساب بالموقع. اكتب الرقم مع رمز البلد.</p></div><div class="set" id="contacts">${(contacts.length ? contacts : [{}]).map(line).join("")}</div><button type="button" class="plain" id="more-contact">+ رقم ثاني</button></div>
    <div class="set"><div><label for="address">العنوان</label><input id="address" maxlength="200" value="${esc(showroom.address)}"></div>
      <div><label for="map">رابط خرائط جوجل <span class="hint">(اختياري)</span></label><input id="map" type="url" dir="ltr" value="${esc(showroom.map_url)}" placeholder="https://maps.app.goo.gl/..."></div>
      <div><label for="hours">ساعات الدوام</label><textarea id="hours" rows="3" maxlength="400">${esc(showroom.hours)}</textarea></div>
      <div><label for="phone">رقم للاتصال <span class="hint">(اختياري)</span></label><input id="phone" inputmode="tel" dir="ltr" value="${esc(showroom.phone)}"></div></div>
    <div class="save"><button class="wide">احفظ</button></div></form>
    <section style="margin-top:36px"><h2>نسخة احتياطية</h2><p class="hint">بتنزّل ملف فيه بيانات السيارات والأقسام والمعرض. ملفات الصور نفسها ما بتكون جواته.</p><button type="button" class="plain" id="backup" style="margin-top:12px">نزّل نسخة</button></section>`;
  $("more-contact").addEventListener("click", () => { $("contacts").insertAdjacentHTML("beforeend", line()); $("contacts").lastChild.querySelector("input").focus(); });
  $("contacts").addEventListener("click", e => { if (e.target.closest("button")) { e.target.closest(".contact").remove(); dirty = true; } });
  $("info-form").addEventListener("submit", e => {
    e.preventDefault();
    const list = [];
    for (const el of $("contacts").children) {
      const i = el.querySelector("[data-k=number]"), number = digits(i.value).replace(/^00/, ""), label = el.querySelector("[data-k=name]").value.trim();
      if (!number && !label) continue;
      if (!/^[1-9]\d{7,14}$/.test(number)) { i.focus(); return toast("الرقم لازم يبلّش برمز البلد، مثلاً +963", true); }
      list.push({ name: label, number, position: list.length });
    }
    if (!list.length) return toast("لازم رقم واتساب واحد عالأقل", true);
    const map = $("map").value.trim(), phone = $("phone").value.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[^\d+ ]/g, "").trim();
    if (map && !/^https:\/\//.test(map)) return wrong("map", "الرابط لازم يبلّش بـ https://");
    if (phone.length > 24) return wrong("phone", "رقم الاتصال طويل كتير");
    work(e.submitter, "عم نحفظ...", async () => {
      hit(await sb.from("showroom").update({ address: $("address").value.trim(), map_url: map, hours: $("hours").value.trim(), phone }).eq("id", 1).select("id"));
      const old = contacts.map(x => x.id);
      hit(await sb.from("contacts").insert(list).select("id"));
      if (old.length) ok(await sb.from("contacts").delete().in("id", old));
      await load(); dirty = false; toast("انحفظت المعلومات"); showroomForm();
    });
  });
  $("backup").addEventListener("click", () => work($("backup"), "لحظة...", async () => {
    if (!dirty) await load();
    const a = document.createElement("a"), day = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ date: day, cars, sections, showroom, contacts }, null, 1)], { type: "application/json" }));
    a.download = `apex-motors-${day}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }));
}

sb.auth.onAuthStateChange(event => { if (event === "SIGNED_OUT" && !$("tabs").hidden) { dirty = false; login("انتهى الدخول. ادخل من جديد"); } });
enter();

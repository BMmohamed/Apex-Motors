onData(() => {
  const c = ALL.find(x => x.id === +new URLSearchParams(location.search).get("id"));
  let from = "";
  try { from = sessionStorage.getItem("cars") || ""; } catch {}
  const back = `cars.html${esc(from)}`;

  if (!c) {
    $("car").innerHTML = `<div class="wrap gone"><h1>هالسيارة مش موجودة</h1><p>يمكن انباعت أو الرابط غلط.</p><a href="cars.html">شوف السيارات الموجودة</a></div>`;
  } else if (c.status === "sold") {
    const like = CARS.sort((a, b) => (b.type === c.type) - (a.type === c.type) || Math.abs(a.price - c.price) - Math.abs(b.price - c.price)).slice(0, 3);
    document.title = `${c.make} ${c.model} انباعت | أبيكس موتورس`;
    $("car").innerHTML = `<div class="wrap gone"><h1>${esc(c.make)} ${esc(c.model)} انباعت</h1><p>${like.length ? "شوف هالسيارات القريبة منها، أو قلّنا شو بتدوّر عليه." : "قلّنا شو بتدوّر عليه ومنخبّرك."}</p><a href="index.html#request">اطلب سيارة</a></div>
      ${like.length ? `<section class="like wrap"><div class="shelf-head"><h2>سيارات قريبة منها</h2><a href="cars.html">كل السيارات</a></div><div class="grid">${like.map(x => card(x)).join("")}</div></section>` : ""}`;
  } else {
    const name = `${c.make} ${c.model}`, photos = c.photos || [];
    document.title = `${name} ${c.year} | أبيكس موتورس`;
    const facts = [["الموديل", c.year], ["الحالة", c.state], ...(c.km ? [["الممشى", `${num(c.km)} كم`]] : []), ["الوقود", c.fuel], ["الجير", c.gear], ["المحرك", c.engine], ["اللون", c.color]];
    /* المشابهة: نفس الشكل أولاً، وبعدها الأقرب بالسعر */
    const like = CARS.filter(x => x !== c).sort((a, b) => (b.type === c.type) - (a.type === c.type) || Math.abs(a.price - c.price) - Math.abs(b.price - c.price)).slice(0, 3);
    const ask = wa(`مرحبا، بدي أسأل عن ${name} ${c.year} (${c.state}) المعروضة عالموقع.${location.protocol.startsWith("http") ? "\n" + location.href : ""}`);

    $("car").innerHTML = `
      <section class="show"><div class="wrap">
        <a class="back" href="${back}">رجوع للسيارات</a>
        <div class="name">
          <span class="tag">${c.state}</span>${c.status === "reserved" ? ` <span class="tag line">محجوزة</span>` : c.fresh ? ` <span class="tag line">وصلت جديد</span>` : ""}
          <h1>${esc(name)}</h1>
          <p>موديل ${c.year}، ${esc(TYPES[c.type])}</p>
          <p class="cost">${money(c.price)}</p>
          <div class="do"><a class="main" target="_blank" rel="noopener" href="${esc(ask)}">اسأل عنها واتساب</a>
            ${SHOWROOM.phone ? `<a href="tel:${esc(SHOWROOM.phone)}">اتصل فينا</a>` : ""}
            <button type="button" id="share">ابعت الرابط</button></div>
        </div>
        <div class="view">${photos.length ? `<img id="big" src="${esc(photos[0])}" alt="${esc(name)}">` : drawCar(c.type, c.paint)}
          ${c.credit ? `<p class="credit">تصوير: <a href="${esc(c.credit.page)}" target="_blank" rel="noopener"><bdi>${esc(c.credit.by)}</bdi></a>، <a href="${esc(c.credit.licenseUrl)}" target="_blank" rel="noopener"><bdi>${esc(c.credit.license)}</bdi></a></p>` : ""}
          ${photos.length > 1 ? `<div class="thumbs">${photos.map((p, i) => `<button type="button" data-src="${esc(p)}" aria-pressed="${!i}" aria-label="صورة ${i + 1}"><img src="${esc(p)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}</div>
      </div></section>
      <section class="facts" aria-label="المواصفات"><dl class="wrap">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join("")}</dl></section>
      ${c.note ? `<section class="note wrap"><h2>عن السيارة</h2><p>${esc(c.note)}</p></section>` : ""}
      <section class="like wrap"><div class="shelf-head"><h2>سيارات قريبة منها</h2><a href="cars.html?type=${c.type}">كل الـ${esc(TYPES[c.type])}</a></div>
        <div class="grid">${like.map(x => card(x)).join("")}</div></section>
      <p class="wrap sample">السيارات والصور والأسعار مؤقتة لعرض التصميم. اسم المصوّر بصفحة كل سيارة</p>`;

    document.querySelector(".thumbs")?.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      $("big").src = b.dataset.src;
      for (const t of b.parentNode.children) t.setAttribute("aria-pressed", t === b);
    });
    $("share").addEventListener("click", async () => {
      const b = $("share");
      try {
        if (navigator.share && matchMedia("(pointer:coarse)").matches) return void await navigator.share({ title: document.title, url: location.href });
        await navigator.clipboard.writeText(location.href);
        b.textContent = "انتسخ الرابط";
      } catch (e) { if (e.name === "AbortError") return; b.textContent = "انسخه من شريط العنوان"; }
      setTimeout(() => { b.textContent = "ابعت الرابط"; }, 2500);
    });
  }
});

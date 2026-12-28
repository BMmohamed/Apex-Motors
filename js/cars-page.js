onData(() => {
  if (!CARS.length) return void ($("results").innerHTML = `<div class="none"><p>ما في سيارات معروضة هلأ.</p><a href="index.html#request">قلّنا شو بتدوّر عليه</a></div>`);
  const form = $("filters"), box = $("box"), url = new URLSearchParams(location.search), PAGE = 12;
  const prices = CARS.map(c => c.price), LOW = Math.ceil(Math.min(...prices) / 1000) * 1000, HIGH = Math.ceil(Math.max(...prices) / 1000) * 1000;
  const GROUPS = ["state", "make", "year", "fuel", "gear"];
  let type = TYPES[url.get("type")] ? url.get("type") : "", shown = PAGE;

  /* الخيارات بتنبني من السيارات الموجودة فعلاً */
  for (const key of GROUPS) {
    const on = url.getAll(key), all = [...new Set(CARS.map(c => c[key]))].sort((a, b) => key === "year" ? b - a : a.localeCompare(b, "ar"));
    if (all.length < 2) $("f-" + key).hidden = true; /* خيار واحد ما بيحتاج فلتر */
    $("f-" + key).insertAdjacentHTML("beforeend", all.map(v =>
      `<label><input type="checkbox" name="${key}" value="${esc(v)}"${on.includes(String(v)) ? " checked" : ""}><span>${esc(v)}</span><small></small></label>`).join(""));
  }
  $("types").innerHTML = [["", "الكل"], ...Object.entries(TYPES)].map(([k, t]) =>
    `<button type="button" data-type="${k}">${k ? drawOutline(k) : `<b>${CARS.length}</b>`}<span>${t}</span></button>`).join("");
  $("max").min = LOW; $("max").max = HIGH;
  $("max").value = +url.get("max") || HIGH;
  $("max-low").innerHTML = money(LOW); $("max-high").innerHTML = money(HIGH);
  $("q").value = url.get("q") || "";
  if (SORTS[url.get("sort")]) $("sort").value = url.get("sort");

  function wanted() {
    const d = new FormData(form), max = +$("max").value;
    return { q: $("q").value.trim(), type, max: max < HIGH ? max : 0, ...Object.fromEntries(GROUPS.map(k => [k, d.getAll(k)])) };
  }

  function render() {
    const w = wanted(), list = CARS.filter(c => matches(c, w)).sort(SORTS[$("sort").value]);

    $("max-out").innerHTML = w.max ? money(w.max) : "بدون حد";
    $("max").setAttribute("aria-valuetext", $("max-out").textContent);
    $("count").textContent = countText(list.length);
    $("box-show").textContent = list.length ? `اعرض ${countText(list.length)}` : "ما في نتيجة، غيّر الفلاتر";
    for (const b of $("types").children) b.setAttribute("aria-pressed", b.dataset.type === type);

    /* الرقم جنب كل خيار: كم سيارة بتطلع لو اخترته مع باقي الفلاتر */
    for (const key of GROUPS) for (const l of $("f-" + key).querySelectorAll("label")) {
      const n = CARS.filter(c => matches(c, { ...w, [key]: l.firstChild.value })).length;
      l.lastChild.textContent = n; l.classList.toggle("zero", !n);
    }

    const chips = [
      w.q && ["q", `«${esc(w.q)}»`], type && ["type", TYPES[type]],
      ...GROUPS.flatMap(k => w[k].map(v => [k, k === "year" ? `موديل ${esc(v)}` : esc(v), v])),
      w.max && ["max", `لحد ${money(w.max)}`],
    ].filter(Boolean);
    $("chips").innerHTML = chips.map(([k, t, v = ""]) => `<button type="button" data-k="${k}" data-v="${esc(v)}" aria-label="شيل فلتر ${t.replace(/<[^>]+>/g, "")}">${t}</button>`).join("")
      + (chips.length > 1 ? `<button type="button" class="all" data-k="all">امسح الكل</button>` : "");
    const used = chips.filter(([k]) => k !== "q" && k !== "type").length;
    $("box-open-text").textContent = used ? `الفلاتر (${used})` : "الفلاتر";

    $("grid").innerHTML = list.slice(0, shown).map(c => card(c)).join("") || `<div class="none"><p>ما في سيارة بهالمواصفات حالياً.</p><a href="index.html#request">اطلبها منا</a></div>`;
    $("more").hidden = list.length <= shown;

    /* الرابط بيحفظ الفلاتر، فبتقدر تبعته لأي حدا */
    const p = new URLSearchParams(Object.entries(w).flatMap(([k, v]) => [].concat(v || []).map(x => [k, x])));
    if ($("sort").value !== "new") p.set("sort", $("sort").value);
    try { history.replaceState(null, "", p.size ? "?" + p : location.pathname); sessionStorage.setItem("cars", p.size ? "?" + p : ""); } catch {}
  }
  const change = () => { shown = PAGE; render(); };

  function drop(k, v) {
    const all = k === "all";
    for (const i of form.querySelectorAll(":checked[type=checkbox]")) if (all || (i.name === k && i.value === v)) i.checked = false;
    if (all || k === "max") $("max").value = HIGH;
    if (all || k === "q") $("q").value = "";
    if (all || k === "type") type = "";
    change();
  }

  form.addEventListener("input", change);
  $("sort").addEventListener("change", change);
  $("q").addEventListener("input", change);
  form.addEventListener("submit", e => e.preventDefault());
  $("find").addEventListener("submit", e => { e.preventDefault(); $("q").blur(); $("results").scrollIntoView(); });
  $("types").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { type = b.dataset.type; change(); } });
  $("chips").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { drop(b.dataset.k, b.dataset.v); ($("chips").querySelector("button") || $("sort")).focus(); } });
  $("more").addEventListener("click", () => { const n = shown; shown += PAGE; render(); $("grid").children[n]?.querySelector("a").focus(); });

  /* الفلاتر: عمود ثابت على الكمبيوتر، ونافذة من تحت على الموبايل */
  const wide = matchMedia("(min-width:1001px)");
  const fit = () => { if (box.matches(":modal")) box.close(); box.toggleAttribute("open", wide.matches); };
  wide.addEventListener("change", fit); fit();
  $("box-open").addEventListener("click", () => box.showModal());
  for (const id of ["box-close", "box-show"]) $(id).addEventListener("click", () => box.close());
  box.addEventListener("click", e => { if (e.target === box && box.matches(":modal") && e.clientY < box.getBoundingClientRect().top) box.close(); });
  render();
  if (type) { const b = $("types").querySelector("[aria-pressed=true]"); $("types").scrollLeft += b.getBoundingClientRect().left - (innerWidth - b.offsetWidth) / 2; }
});

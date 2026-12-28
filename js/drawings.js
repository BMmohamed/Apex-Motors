/* رسومات جانبية لكل شكل سيارة، بتتلوّن بلون السيارة. المقدمة على اليسار (اتجاه القراءة بالعربي). */
const SHAPES = {
  sedan: {
    wheels: [90, 304], r: 24,
    top: "M23 114C21 104 24 96 34 92C56 84 88 79 120 76C142 60 166 47 202 45C242 43 270 52 298 71C326 72 352 74 364 79C372 85 377 98 375 114",
    glass: ["M133 75C150 62 172 52 201 51L205 74Z", "M211 51C242 50 264 57 285 71L281 74L214 74Z"],
    doors: "M131 78C130 96 131 110 136 124M208 76C210 94 209 110 205 124M282 76C280 88 276 96 270 104", crease: "M40 98C120 88 260 86 366 90", handle: [[182, 86], [258, 85]], mirror: [140, 72],
  },
  suv: {
    wheels: [92, 302], r: 27,
    top: "M23 114C20 98 20 82 29 73C54 65 90 61 118 59C134 45 152 35 178 32C222 27 296 28 338 34C350 44 359 57 364 71C373 77 377 86 377 98L376 114",
    glass: ["M133 60C147 48 162 40 181 38L206 36L208 60Z", "M214 36L272 35L275 60L216 60Z", "M281 35C304 35 320 36 330 39C339 47 344 54 347 60L283 60Z"],
    doors: "M130 63C128 86 129 108 134 124M211 63C213 86 211 108 207 124M277 63C277 82 270 92 262 100", crease: "M34 83C120 75 270 74 372 84", handle: [[186, 70], [252, 70]], mirror: [142, 56], rails: "M196 27.5L318 28",
  },
  hatch: {
    wheels: [104, 288], r: 24,
    top: "M41 114C38 98 39 86 48 79C70 71 98 67 124 65C144 49 162 39 186 36C230 32 282 33 322 40C335 49 342 61 345 73C351 82 352 94 350 114",
    glass: ["M138 66C153 53 168 44 190 42L211 41L213 66Z", "M219 41C250 39 288 40 313 45C322 52 328 59 331 65L221 66Z"],
    doors: "M135 69C133 90 136 110 142 124M216 69C218 90 216 110 212 124M284 69C283 82 274 90 264 97", crease: "M52 88C130 80 250 79 347 87", handle: [[190, 75], [256, 75]], mirror: [146, 62],
  },
  coupe: {
    wheels: [90, 306], r: 26,
    top: "M20 115C18 106 22 99 32 95C58 87 94 82 128 79C152 62 178 51 212 50C254 49 288 60 326 77C346 77 362 79 370 82C377 88 380 100 378 115",
    glass: ["M143 78C162 66 184 57 212 56L222 56L226 77Z", "M232 57C258 58 276 64 296 74L290 77L236 77Z"],
    doors: "M141 81C139 98 142 112 150 124M232 80C236 98 234 112 226 124", crease: "M38 101C130 90 270 88 372 92", handle: [[206, 88]], mirror: [152, 74],
  },
  pickup: {
    wheels: [86, 312], r: 28,
    top: "M20 112C17 96 20 84 30 78C50 71 78 68 104 66C118 48 130 37 150 34C176 31 206 31 228 34C236 42 240 54 242 68L380 68C383 82 383 98 382 112",
    glass: ["M118 66C130 50 140 42 154 40L174 39L177 65Z", "M183 39C200 38 212 39 222 41C228 48 230 56 231 64L186 65Z"],
    doors: "M116 69C115 90 118 108 126 124M180 67C182 88 181 108 178 124M242 70L242 124", crease: "M34 90C110 80 180 79 242 79M242 79L378 79", handle: [[156, 78], [214, 77]], mirror: [126, 62],
  },
};

let drawId = 0;
function drawCar(type, paint) {
  const s = SHAPES[type], u = "c" + ++drawId, [f, b] = s.wheels, a = s.r + 5, y = 122;
  const body = `${s.top}C376 121 370 125 362 125L${b + a} 125A${a} ${a} 0 0 0 ${b - a} 125L${f + a} 125A${a} ${a} 0 0 0 ${f - a} 125L36 125C28 125 24 121 ${s.top.slice(1).split("C")[0]}Z`
    .replace("C376 121 370 125 362 125", type === "hatch" ? "C349 121 345 125 338 125" : "C376 121 370 125 362 125")
    .replace("L36 125C28 125 24 121", type === "hatch" ? "L56 125C47 125 43 121" : "L36 125C28 125 24 121");
  const ends = { hatch: [42, 350], pickup: [20, 382], coupe: [20, 378] }[type] || [23, 376];
  const lampY = { sedan: 93, suv: 78, hatch: 84, coupe: 96, pickup: 81 }[type];
  const wheel = x => `<g class="wheel"><circle cx="${x}" cy="${y}" r="${s.r}" fill="#17181a"/><circle cx="${x}" cy="${y}" r="${s.r * .7}" fill="#3a3d41"/>${[0, 72, 144, 216, 288].map(d => `<path transform="rotate(${d} ${x} ${y})" fill="#d4d7da" d="M${x - 2.2} ${y}L${x - 4} ${y - s.r * .68}L${x + 4} ${y - s.r * .68}L${x + 2.2} ${y}Z"/>`).join("")}<circle cx="${x}" cy="${y}" r="${s.r * .7}" fill="none" stroke="#c3c7ca" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="3.6" fill="#8b8f94"/></g>`;
  return `<svg class="car" viewBox="0 22 400 132" aria-hidden="true"><defs>
<linearGradient id="${u}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset=".62" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
<linearGradient id="${u}g" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#65717c"/><stop offset="1" stop-color="#14171a"/></linearGradient><clipPath id="${u}b"><path d="${body}"/></clipPath></defs>
<ellipse cx="200" cy="146" rx="${(ends[1] - ends[0]) / 2 + 4}" ry="5" fill="#000" opacity=".2"/>
<g class="chassis">${s.rails ? `<path d="${s.rails}" stroke="#2b2d30" stroke-width="3" stroke-linecap="round"/>` : ""}
${[f, b].map(x => `<path d="M${x - a - 1} 125A${a + 1} ${a + 1} 0 0 1 ${x + a + 1} 125Z" fill="#0b0b0c"/>`).join("")}
<path d="${body}" fill="${paint}"/><path d="${body}" fill="url(#${u}p)"/>
<g clip-path="url(#${u}b)"><path d="M0 117H400V130H0Z" fill="#000" opacity=".42"/>
<path d="M${ends[0] - 4} ${lampY}L${ends[0] + 34} ${lampY - 5}C${ends[0] + 28} ${lampY + 5} ${ends[0] + 14} ${lampY + 8} ${ends[0] - 4} ${lampY + 9}Z" fill="#f7f4e6"/>
<path d="M${ends[1] + 4} ${lampY - 5}L${ends[1] - 26} ${lampY - 3}L${ends[1] - 20} ${lampY + 5}L${ends[1] + 4} ${lampY + 8}Z" fill="#b3161a"/></g>
<path d="${s.crease}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"/><path d="${s.doors}" fill="none" stroke="#000" stroke-opacity=".42" stroke-width="1.2"/>
${s.glass.map(g => `<path d="${g}" fill="url(#${u}g)" stroke="#0d0e10" stroke-width="1.6" stroke-linejoin="round"/>`).join("")}
${s.handle.map(([x, hy]) => `<rect x="${x}" y="${hy}" width="15" height="3" rx="1.5" fill="#000" opacity=".45"/>`).join("")}
<path d="M${s.mirror[0]} ${s.mirror[1] + 4}c-1-7 4-9 13-8l2 8Z" fill="${paint}" stroke="#000" stroke-opacity=".45"/></g>${wheel(f)}${wheel(b)}</svg>`;
}

function drawOutline(type) {
  const s = SHAPES[type];
  return `<svg viewBox="10 22 382 130" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="${s.top}"/>${s.wheels.map(x => `<circle cx="${x}" cy="122" r="${s.r - 3}"/>`).join("")}<path d="M${s.wheels[0] + 38} 124H${s.wheels[1] - 38}"/></svg>`;
}

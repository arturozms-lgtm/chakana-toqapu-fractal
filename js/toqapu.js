/*
 * TOQAPU FRACTAL — Patrones Modulares Andinos
 * -------------------------------------------
 * Implementación fiel del PDF "TOKAPU FRAKTAL APP":
 *  - Malla de celdas (5×5 … 16×16) donde se estampan sub-módulos y se pintan celdas.
 *  - Patrones por estilo cultural: Chavín, Nasca, Wari, Inka, Chankay, Moche, Libre.
 *  - Simetrías modulares: Refleja (der-izq), Inversa (arriba-abajo), Rotar (derecha),
 *    Repetir (módulo 2×2) y Agrupar (mandala de 4 cuadrantes).
 *  - Gamas de color: Pares dobles (negro-rojo-amarillo-crema), Tierras, Luminosas, B/N,
 *    Fondo malla y Pintar malla.
 *  - Archivo: Abrir / Guardar (localStorage), Exportar (SVG), Publicar (PNG).
 *  - Opciones: Muestras (patrón escalonado), modo Diseño y modo Juego (reproducir la muestra).
 */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ================= GAMAS DE COLOR (del PDF, pares dobles andinos) ========= */
const GAMAS = {
  "pares-dobles": { label: "Pares dobles", colores: ["#1A1512", "#8C1E12", "#F0982E", "#F4E7C6"] },
  "tierras":      { label: "Tierras",      colores: ["#0D0B08", "#9C4A24", "#D89C3C", "#EFE3B0"] },
  "luminosas":    { label: "Luminosas",    colores: ["#1C2B4A", "#17677C", "#8E3585", "#E0512A", "#F5A32B", "#A93226"] },
  "bn":           { label: "B/N",          colores: ["#000000", "#3D3D3D", "#8A8A8A", "#C9C9C9", "#FFFFFF"] },
};

// Franja "Pintar malla" (la tira de colores del pie de las pantallas del juego)
const PINTURA = [
  "#1A1A1A", "#4A4A4A", "#8A8A8A", "#C9C9C9", "#FFFFFF",
  "#1F3BB3", "#17546E", "#28C4D8", "#2E8B6E", "#4CBB4C", "#B7E82A",
  "#F5E12B", "#F0982E", "#E0512A", "#C2185B", "#8E3585", "#8C1E12",
  "#3E2313", "#9C6B34", "#D8B45A", "#F4E7C6",
];

/* ================= FICHAS (sub-módulos) por estilo ========================
 * Cada forma vive en un cuadrado 100×100. parts = [{role:'a'|'b', d, evenodd?}]
 * role 'a' = figura (color A) · role 'b' = acento en color de fondo (color B).
 * El fondo de la celda se pinta con B. Aproximaciones fieles a la lámina
 * "Patrones" del PDF (pág. 10).                                            */
const P = pts => "M" + pts.map(p => p.join(" ")).join("L") + "Z";
const R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;

// Espiral cuadrada (greca) de brazo `a` — Chankay / Moche / Nasca.
function espiral(a) {
  let d = R(0, 0, 100, a) + R(100 - a, a, a, 100 - a) + R(a, 100 - a, 100 - 2 * a, a) +
          R(a, 2 * a, a, 100 - 3 * a) + R(2 * a, 2 * a, 100 - 4 * a, a);
  if (100 - 5 * a > 0) d += R(100 - 3 * a, 3 * a, a, 100 - 5 * a);
  if (100 - 6 * a > 0) d += R(3 * a, 4 * a, 100 - 6 * a, 100 - 6 * a);
  return d;
}

const ESTILOS = {
  chavin: {
    label: "Chavín",
    fichas: [
      { id: "escalonado", parts: [{ role: "a", d: P([[0,100],[0,70],[30,70],[30,40],[60,40],[60,10],[100,10],[100,100]]) }] },
    ],
  },
  nasca: {
    label: "Nasca",
    fichas: [
      { id: "ola", parts: [{ role: "a", d: P([[0,100],[0,60],[20,60],[20,40],[40,40],[40,20],[60,20],[60,40],[80,40],[80,60],[100,60],[100,100]]) }] },
      { id: "greca", parts: [{ role: "a", d: espiral(16) }] },
    ],
  },
  wari: {
    label: "Wari",
    fichas: [
      { id: "escalon", parts: [
        { role: "a", d: P([[0,0],[40,0],[40,40],[70,40],[70,70],[100,70],[100,100],[0,100]]) },
        { role: "b", d: R(12, 60, 18, 18) },
      ] },
    ],
  },
  inka: {
    label: "Inka",
    fichas: [
      { id: "diagonal", parts: [{ role: "a", d: P([[0,0],[100,100],[0,100]]) }] },
      { id: "concentrico", parts: [{ role: "a", d: "M15 15H85V85H15Z M35 35H65V65H35Z", evenodd: true }] },
    ],
  },
  chankay: {
    label: "Chankay",
    fichas: [
      { id: "escalera", parts: [
        { role: "a", d: P([[0,0],[100,0],[0,100]]) },
        { role: "b", d: R(0,80,20,20) + R(20,60,20,20) + R(40,40,20,20) + R(60,20,20,20) + R(80,0,20,20) },
      ] },
      { id: "espiral", parts: [{ role: "a", d: espiral(14) }] },
    ],
  },
  moche: {
    label: "Moche",
    fichas: [
      { id: "espiral-fina", parts: [{ role: "a", d: espiral(11) }] },
      { id: "diagonal-nudo", parts: [{ role: "a", d: "M0 0H100V100Z M58 26L84 52L84 26Z", evenodd: true }] },
    ],
  },
  libre: { label: "Libre", fichas: [] },
};

const MALLAS = [5, 6, 7, 8, 9, 11, 12, 16];

/* ================= ESTADO ================================================ */
const state = {
  n: 8,
  estilo: "chavin",
  ficha: 0,
  gama: "pares-dobles",
  ca: 2, cb: 3,                // índices de color figura / fondo dentro de la gama
  rot: 0, flip: false,         // orientación del sello
  tool: "tile",                // tile | paint | erase
  pintura: "#9C4A24",
  fondo: "#10314F",
  modo: "diseño",              // diseño | juego
  cells: [],                   // n*n : null | {t:'color',c} | {t:'tile',estilo,v,rot,flip,ca,cb}
  target: null,                // malla objetivo en modo juego
};
state.cells = Array(state.n * state.n).fill(null);

const colA = () => GAMAS[state.gama].colores[Math.min(state.ca, GAMAS[state.gama].colores.length - 1)];
const colB = () => GAMAS[state.gama].colores[Math.min(state.cb, GAMAS[state.gama].colores.length - 1)];

/* ================= RENDER DE FICHA ======================================= */
function fichaSVG(cell, size = 40) {
  const est = ESTILOS[cell.estilo];
  const f = est.fichas[cell.v];
  if (!f) return "";
  const tr = `rotate(${cell.rot * 90} 50 50)` + (cell.flip ? " translate(100 0) scale(-1 1)" : "");
  const parts = f.parts.map(p =>
    `<path d="${p.d}" fill="${p.role === "a" ? cell.ca : cell.cb}"${p.evenodd ? ' fill-rule="evenodd"' : ""}/>`
  ).join("");
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" shape-rendering="geometricPrecision">
    <rect width="100" height="100" fill="${cell.cb}"/><g transform="${tr}">${parts}</g></svg>`;
}

/* ================= MALLA ================================================= */
const grid = $("#malla");

function cellHTML(c) {
  if (!c) return "";
  if (c.t === "color") return `<div class="celda-color" style="background:${c.c}"></div>`;
  return fichaSVG(c, 100);
}

function renderMalla() {
  const n = state.n;
  grid.style.setProperty("--n", n);
  grid.style.background = state.fondo;
  grid.innerHTML = state.cells.map((c, i) =>
    `<div class="celda" data-i="${i}">${cellHTML(c)}</div>`
  ).join("");
  renderJuego();
}

function stampAt(i) {
  if (state.tool === "erase") { state.cells[i] = null; return; }
  if (state.tool === "paint") { state.cells[i] = { t: "color", c: state.pintura }; return; }
  const est = ESTILOS[state.estilo];
  if (!est.fichas.length) { state.cells[i] = { t: "color", c: colA() }; return; }
  const prev = state.cells[i];
  const nuevo = { t: "tile", estilo: state.estilo, v: state.ficha, rot: state.rot, flip: state.flip, ca: colA(), cb: colB() };
  // volver a tocar la misma ficha con el mismo sello → la gira 45×2 (90°)
  if (prev && prev.t === "tile" && prev.estilo === nuevo.estilo && prev.v === nuevo.v &&
      prev.ca === nuevo.ca && prev.cb === nuevo.cb && prev.flip === nuevo.flip) {
    prev.rot = (prev.rot + 1) % 4;
    return;
  }
  state.cells[i] = nuevo;
}

let painting = false;
grid.addEventListener("pointerdown", e => {
  const el = e.target.closest(".celda");
  if (!el) return;
  painting = true;
  grid.setPointerCapture(e.pointerId);
  stampAt(+el.dataset.i);
  renderMalla(); guardarAuto();
  e.preventDefault();
});
grid.addEventListener("pointermove", e => {
  if (!painting) return;
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".celda");
  if (!el) return;
  const i = +el.dataset.i;
  // al arrastrar no rotamos: solo estampar si la celda cambia
  const before = JSON.stringify(state.cells[i]);
  const keepRot = state.cells[i];
  if (state.tool !== "tile" || !keepRot) stampAt(i);
  if (JSON.stringify(state.cells[i]) !== before) { renderMalla(); }
});
grid.addEventListener("pointerup", () => { painting = false; guardarAuto(); });
grid.addEventListener("contextmenu", e => {
  const el = e.target.closest(".celda");
  if (!el) return;
  e.preventDefault();
  state.cells[+el.dataset.i] = null;
  renderMalla(); guardarAuto();
});

/* ================= SIMETRÍAS MODULARES =================================== */
const idx = (r, c) => r * state.n + c;

function mapCells(posFn, oriFn) {
  const n = state.n;
  const out = Array(n * n).fill(null);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const [r2, c2] = posFn(r, c, n);
    let cell = state.cells[idx(r, c)];
    if (cell && cell.t === "tile") cell = oriFn({ ...cell });
    out[idx(r2, c2)] = cell;
  }
  state.cells = out;
}

const SIM = {
  refleja() { mapCells((r, c, n) => [r, n - 1 - c], t => ({ ...t, rot: (4 - t.rot) % 4, flip: !t.flip })); },
  inversa() { mapCells((r, c, n) => [n - 1 - r, c], t => ({ ...t, rot: (2 - t.rot + 4) % 4, flip: !t.flip })); },
  rotar()   { mapCells((r, c, n) => [c, n - 1 - r], t => ({ ...t, rot: (t.rot + 1) % 4 })); },
  repetir() {
    // Repite el módulo 2×2 superior-izquierdo por toda la malla (Masintin).
    const n = state.n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const src = state.cells[idx(r % 2, c % 2)];
      state.cells[idx(r, c)] = src ? JSON.parse(JSON.stringify(src)) : null;
    }
  },
  agrupar() {
    // Mandala Tawantin: el cuadrante superior-izquierdo se refleja a los 4 cuadrantes.
    const n = state.n, h = Math.ceil(n / 2);
    for (let r = 0; r < h; r++) for (let c = 0; c < h; c++) {
      const src = state.cells[idx(r, c)];
      const put = (rr, cc, ori) => {
        if (rr >= n || cc >= n) return;
        let t = src ? JSON.parse(JSON.stringify(src)) : null;
        if (t && t.t === "tile" && ori) t = ori(t);
        state.cells[idx(rr, cc)] = t;
      };
      put(r, c, null);
      put(r, n - 1 - c, t => ({ ...t, rot: (4 - t.rot) % 4, flip: !t.flip }));
      put(n - 1 - r, c, t => ({ ...t, rot: (2 - t.rot + 4) % 4, flip: !t.flip }));
      put(n - 1 - r, n - 1 - c, t => ({ ...t, rot: (t.rot + 2) % 4 }));
    }
  },
  desagrupar() {
    // Conserva solo el cuadrante superior-izquierdo (deshace el mandala).
    const n = state.n, h = Math.ceil(n / 2);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (r >= h || c >= h) state.cells[idx(r, c)] = null;
    }
  },
};

/* ================= MUESTRAS (patrón escalonado del PDF) ================== */
function muestraEscalonada() {
  const n = state.n;
  const g = GAMAS["pares-dobles"].colores; // negro rojo naranja crema
  const paresPorBanda = [[2, 3], [1, 0], [2, 0], [1, 3]];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const banda = Math.floor(((r + c) % 8) / 2);
    const [ia, ib] = paresPorBanda[banda];
    const sube = r % 2 === 0;
    state.cells[idx(r, c)] = {
      t: "tile", estilo: "chavin", v: 0,
      rot: sube ? (c % 2 ? 1 : 0) : (c % 2 ? 3 : 2),
      flip: false, ca: g[ia], cb: g[ib],
    };
  }
}

/* ================= MODO JUEGO ============================================ */
function iniciarJuego() {
  state.modo = "juego";
  muestraEscalonada();
  state.target = JSON.parse(JSON.stringify(state.cells));
  state.cells = Array(state.n * state.n).fill(null);
  $("#juego-panel").hidden = false;
  renderTarget();
  renderMalla();
}
function salirJuego() {
  state.modo = "diseño";
  state.target = null;
  $("#juego-panel").hidden = true;
  renderMalla();
}
function renderTarget() {
  if (!state.target) return;
  const t = $("#juego-target");
  t.style.setProperty("--n", state.n);
  t.style.background = state.fondo;
  t.innerHTML = state.target.map(c => `<div class="celda celda--mini">${cellHTML(c)}</div>`).join("");
}
function renderJuego() {
  if (state.modo !== "juego" || !state.target) return;
  let ok = 0;
  for (let i = 0; i < state.cells.length; i++) {
    if (JSON.stringify(state.cells[i]) === JSON.stringify(state.target[i])) ok++;
  }
  const pct = Math.round(ok / state.cells.length * 100);
  $("#juego-pct").textContent = pct + "%";
  $("#juego-barra i").style.width = pct + "%";
  $("#juego-msg").textContent = pct === 100 ? "¡Toqapu completo! Ayni cumplido." : "";
}

/* ================= ARCHIVO =============================================== */
function guardarAuto() { localStorage.setItem("toqapu-auto", serializa()); }
function serializa() { return JSON.stringify({ n: state.n, fondo: state.fondo, cells: state.cells }); }
function abre(json) {
  try {
    const d = JSON.parse(json);
    if (!d || !Array.isArray(d.cells)) return;
    state.n = d.n; state.fondo = d.fondo || state.fondo; state.cells = d.cells;
    renderTodo();
  } catch (_) {}
}

function exportarSVG(descargar = true) {
  const n = state.n, S = 40;
  const cells = state.cells.map((c, i) => {
    const x = (i % n) * S, y = Math.floor(i / n) * S;
    if (!c) return "";
    if (c.t === "color") return `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${c.c}"/>`;
    const f = ESTILOS[c.estilo].fichas[c.v];
    const tr = `translate(${x} ${y}) scale(${S / 100}) ` +
               `rotate(${c.rot * 90} 50 50)` + (c.flip ? " translate(100 0) scale(-1 1)" : "");
    const parts = f.parts.map(p =>
      `<path d="${p.d}" fill="${p.role === "a" ? c.ca : c.cb}"${p.evenodd ? ' fill-rule="evenodd"' : ""}/>`).join("");
    return `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${c.cb}"/><g transform="${tr}">${parts}</g>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n * S} ${n * S}" width="${n * S}" height="${n * S}"><rect width="100%" height="100%" fill="${state.fondo}"/>${cells}</svg>`;
  if (!descargar) return svg;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  a.download = "toqapu-fractal.svg";
  a.click();
}

function publicarPNG() {
  const svg = exportarSVG(false);
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = img.width * 2; cv.height = img.height * 2;
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    const a = document.createElement("a");
    a.href = cv.toDataURL("image/png");
    a.download = "toqapu-fractal.png";
    a.click();
  };
  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
}

/* ================= PANEL DE MENÚS (como el PDF) ========================== */
function renderMenus() {
  // Patrones (estilos)
  $("#menu-patrones").innerHTML = Object.entries(ESTILOS).map(([id, e]) =>
    `<button class="mi ${id === state.estilo ? "on" : ""}" data-estilo="${id}">${e.label}</button>`).join("");
  // Mallas
  $("#menu-mallas").innerHTML = MALLAS.map(m =>
    `<button class="mi ${m === state.n ? "on" : ""}" data-malla="${m}">${m} × ${m}</button>`).join("");
  // Gamas
  $("#menu-gamas").innerHTML = Object.entries(GAMAS).map(([id, g]) =>
    `<button class="mi ${id === state.gama ? "on" : ""}" data-gama="${id}">${g.label}</button>`).join("") +
    `<button class="mi" data-accion="fondo">Fondo malla</button>
     <button class="mi ${state.tool === "paint" ? "on" : ""}" data-accion="pintar">Pintar malla</button>`;
}

function renderTray() {
  const est = ESTILOS[state.estilo];
  const [a, b] = [colA(), colB()];
  const fichas = est.fichas.map((f, i) => {
    const demo = { estilo: state.estilo, v: i, rot: state.rot, flip: state.flip, ca: a, cb: b };
    return `<button class="tq-ficha ${state.tool === "tile" && i === state.ficha ? "on" : ""}" data-ficha="${i}" aria-label="Ficha ${f.id}">
      ${fichaSVG(demo, 56)}</button>`;
  }).join("");
  $("#tray-fichas").innerHTML = fichas ||
    `<p class="tray-vacio">Estilo Libre: pinta la malla con la franja de colores.</p>`;

  const paleta = GAMAS[state.gama].colores;
  $("#tray-colores").innerHTML =
    `<div class="par"><span>Figura</span>${paleta.map((c, i) =>
      `<button class="sw ${i === state.ca ? "on" : ""}" data-ca="${i}" style="background:${c}" aria-label="Color figura ${i + 1}"></button>`).join("")}</div>
     <div class="par"><span>Fondo</span>${paleta.map((c, i) =>
      `<button class="sw ${i === state.cb ? "on" : ""}" data-cb="${i}" style="background:${c}" aria-label="Color fondo ${i + 1}"></button>`).join("")}</div>`;

  $("#franja").innerHTML = PINTURA.map(c =>
    `<button class="fr ${state.tool === "paint" && state.pintura === c ? "on" : ""}" data-pintura="${c}" style="background:${c}" aria-label="Pintar ${c}"></button>`).join("") +
    `<button class="fr fr--borrar ${state.tool === "erase" ? "on" : ""}" data-borrar aria-label="Borrador">✕</button>`;
}

function renderTodo() { renderMenus(); renderTray(); renderMalla(); }

/* ================= EVENTOS DE UI ========================================= */
document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;

  if (t.dataset.estilo) { state.estilo = t.dataset.estilo; state.ficha = 0; state.tool = ESTILOS[state.estilo].fichas.length ? "tile" : "paint"; }
  if (t.dataset.malla) {
    const n = +t.dataset.malla;
    const old = state.cells, on = state.n;
    state.n = n;
    const cells = Array(n * n).fill(null);
    for (let r = 0; r < Math.min(n, on); r++) for (let c = 0; c < Math.min(n, on); c++)
      cells[r * n + c] = old[r * on + c];
    state.cells = cells;
    if (state.modo === "juego") salirJuego();
  }
  if (t.dataset.gama) { state.gama = t.dataset.gama; state.ca = Math.min(state.ca, GAMAS[state.gama].colores.length - 1); state.cb = Math.min(state.cb, GAMAS[state.gama].colores.length - 1); }
  if (t.dataset.ficha !== undefined) { state.ficha = +t.dataset.ficha; state.tool = "tile"; }
  if (t.dataset.ca !== undefined) state.ca = +t.dataset.ca;
  if (t.dataset.cb !== undefined) state.cb = +t.dataset.cb;
  if (t.dataset.pintura) { state.pintura = t.dataset.pintura; state.tool = "paint"; }
  if (t.hasAttribute("data-borrar")) state.tool = "erase";
  if (t.dataset.sim) { SIM[t.dataset.sim](); guardarAuto(); }

  if (t.dataset.accion === "pintar") state.tool = state.tool === "paint" ? "tile" : "paint";
  if (t.dataset.accion === "fondo") {
    const inp = document.createElement("input");
    inp.type = "color"; inp.value = state.fondo;
    inp.addEventListener("input", () => { state.fondo = inp.value; renderMalla(); guardarAuto(); });
    inp.click();
  }
  if (t.dataset.accion === "girar") state.rot = (state.rot + 1) % 4;
  if (t.dataset.accion === "reflejar") state.flip = !state.flip;

  if (t.dataset.archivo === "guardar") { localStorage.setItem("toqapu-guardado", serializa()); t.textContent = "Guardado ✓"; setTimeout(() => t.textContent = "Guardar", 1200); }
  if (t.dataset.archivo === "abrir") abre(localStorage.getItem("toqapu-guardado") || localStorage.getItem("toqapu-auto"));
  if (t.dataset.archivo === "exportar") exportarSVG();
  if (t.dataset.archivo === "publicar") publicarPNG();

  if (t.dataset.opcion === "muestras") { muestraEscalonada(); guardarAuto(); }
  if (t.dataset.opcion === "diseno") salirJuego();
  if (t.dataset.opcion === "juego") { iniciarJuego(); return; }
  if (t.dataset.opcion === "limpiar") { if (confirm("¿Vaciar la malla?")) { state.cells = state.cells.map(() => null); guardarAuto(); } }

  if (t.dataset.toqapu) { $("#modal").hidden = false; $$("#modal .modal-sec").forEach(s => s.hidden = s.dataset.sec !== t.dataset.toqapu); }
  if (t.dataset.cerrar !== undefined) $("#modal").hidden = true;

  renderTodo();
});

document.addEventListener("keydown", e => {
  if (e.key.toLowerCase() === "r") { state.rot = (state.rot + 1) % 4; renderTray(); }
  if (e.key.toLowerCase() === "f") { state.flip = !state.flip; renderTray(); }
});

/* ================= ARRANQUE ============================================== */
const auto = localStorage.getItem("toqapu-auto");
if (auto) abre(auto);
renderTodo();

window.__toqapu = { state, SIM, muestraEscalonada, iniciarJuego, exportarSVG, renderTodo };

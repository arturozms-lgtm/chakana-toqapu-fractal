/*
 * TOQAPU FRACTAL — Patrones Modulares Andinos · v2
 * ------------------------------------------------
 * Ajustes de esta versión:
 *  - Fichas redibujadas sobre malla interna 12×12 (proporciones textiles correctas).
 *  - Mallas grandes (hasta 64×64), programables y COMBINADAS (×2, ×3).
 *  - Render de la malla como UN solo SVG (rápido incluso en 64×64).
 *  - Selección múltiple: mover, girar, reflejar, duplicar y borrar bloques.
 *  - Editor / graficador de fichas: modifica las predeterminadas o crea las tuyas.
 *  - Galería de patrones predeterminados + Archivo de diseños con nombre.
 *  - Calibración de colores de cada gama (persistente).
 *  - Deshacer / Rehacer (Ctrl+Z / Ctrl+Shift+Z). Limpiar ya no pide confirmación.
 *  - Compartir enlace: el diseño viaja codificado en la URL.
 */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = o => JSON.parse(JSON.stringify(o));

/* ================= GAMAS (calibrables) =================================== */
const GAMAS_BASE = {
  "pares-dobles": { label: "Pares dobles", colores: ["#1A1512", "#8C1E12", "#F0982E", "#F4E7C6"] },
  "tierras":      { label: "Tierras",      colores: ["#0D0B08", "#9C4A24", "#D89C3C", "#EFE3B0"] },
  "luminosas":    { label: "Luminosas",    colores: ["#1C2B4A", "#17677C", "#8E3585", "#E0512A", "#F5A32B", "#A93226"] },
  "bn":           { label: "B/N",          colores: ["#000000", "#3D3D3D", "#8A8A8A", "#C9C9C9", "#FFFFFF"] },
};
let GAMAS = clone(GAMAS_BASE);
try { Object.assign(GAMAS, JSON.parse(localStorage.getItem("toqapu-gamas") || "{}")); } catch (_) {}

const PINTURA = [
  "#1A1A1A", "#4A4A4A", "#8A8A8A", "#C9C9C9", "#FFFFFF",
  "#1F3BB3", "#17546E", "#28C4D8", "#2E8B6E", "#4CBB4C", "#B7E82A",
  "#F5E12B", "#F0982E", "#E0512A", "#C2185B", "#8E3585", "#8C1E12",
  "#3E2313", "#9C6B34", "#D8B45A", "#F4E7C6",
];

/* ================= FICHAS sobre malla 12×12 ==============================
 * '#' = figura (color A) · '.' = fondo (color B). Como un textil real.     */
const CN = 12;
const F = rows => rows.map(r => r.split("").map(ch => ch === "#" ? 1 : 0)).flat();

const FICHA_DEFS = {
  chavin: { label: "Chavín", fichas: [
    { id: "escalonado", cells: F([
      ".........###", ".........###", ".........###",
      "......######", "......######", "......######",
      "...#########", "...#########", "...#########",
      "############", "############", "############"]) },
  ]},
  nasca: { label: "Nasca", fichas: [
    { id: "ola", cells: F([
      "............", "............", "............", "............",
      ".....##.....", ".....##.....",
      "...######...", "...######...",
      ".##########.", ".##########.",
      "############", "############"]) },
    { id: "greca", cells: F([
      "############", "############",
      "..........##", "..........##",
      "..######..##", "..######..##",
      "..##..##..##", "..##..##..##",
      "..##......##", "..##......##",
      "..##########", "..##########"]) },
  ]},
  wari: { label: "Wari", fichas: [
    { id: "escalon", cells: F([
      "####........", "####........", "####........", "####........",
      "########....", "########....", "########....", "########....",
      "############", "#..#########", "#..#########", "############"]) },
  ]},
  inka: { label: "Inka", fichas: [
    { id: "diagonal", cells: F([
      "##..........", "##..........",
      "####........", "####........",
      "######......", "######......",
      "########....", "########....",
      "##########..", "##########..",
      "############", "############"]) },
    { id: "concentrico", cells: F([
      "............", "............",
      "..########..", "..########..",
      "..##....##..", "..##....##..", "..##....##..", "..##....##..",
      "..########..", "..########..",
      "............", "............"]) },
  ]},
  chankay: { label: "Chankay", fichas: [
    { id: "escalera", cells: F([
      "..........##", "..........##",
      "........##..", "........##..",
      "......##....", "......##....",
      "....##......", "....##......",
      "..##........", "..##........",
      "##..........", "##.........."]) },
    { id: "espiral", cells: F([
      "############",
      "...........#",
      ".#.#######.#",
      ".#.......#.#",
      ".#.#.###.#.#",
      ".#.#...#.#.#",
      ".#.#.#.#.#.#",
      ".#.#.###.#.#",
      ".#.#.....#.#",
      ".#.#######.#",
      ".#.........#",
      ".###########"]) },
  ]},
  moche: { label: "Moche", fichas: [
    { id: "concentrica", cells: F([
      "............",
      ".##########.",
      ".#........#.",
      ".#.######.#.",
      ".#.#....#.#.",
      ".#.#.##.#.#.",
      ".#.#.##.#.#.",
      ".#.#....#.#.",
      ".#.######.#.",
      ".#........#.",
      ".##########.",
      "............"]) },
    { id: "diagonal-nudo", cells: F([
      "############",
      "..##########", "..##########",
      "....####..##", "....####..##",
      "......######", "......######",
      "........####", "........####",
      "..........##", "..........##",
      "............"]) },
  ]},
  libre: { label: "Libre", fichas: [] },
};

// "Mis fichas" (creadas/modificadas en el editor) — persistentes
let MIS_FICHAS = [];
try { MIS_FICHAS = JSON.parse(localStorage.getItem("toqapu-fichas") || "[]"); } catch (_) {}

function ESTILOS() {
  return { ...FICHA_DEFS, personal: { label: "Mis fichas", fichas: MIS_FICHAS } };
}
const MALLAS = [5, 6, 7, 8, 9, 11, 12, 16, 24, 32, 48, 64];
const NMAX = 64;

/* ================= ESTADO ================================================ */
const state = {
  n: 8, estilo: "chavin", ficha: 0,
  gama: "pares-dobles", ca: 2, cb: 3,
  rot: 0, flip: false,
  tool: "tile",          // tile | paint | erase | select | paste
  pintura: "#9C4A24",
  fondo: "#10314F",
  modo: "diseño",
  cells: [], target: null,
  sel: new Set(),        // índices seleccionados
  clip: null,            // {w,h,cells:[]}
};
state.cells = Array(state.n * state.n).fill(null);

const colA = () => GAMAS[state.gama].colores[Math.min(state.ca, GAMAS[state.gama].colores.length - 1)];
const colB = () => GAMAS[state.gama].colores[Math.min(state.cb, GAMAS[state.gama].colores.length - 1)];
const idx = (r, c) => r * state.n + c;

/* ================= HISTORIA (deshacer / rehacer) ========================= */
const hist = { atras: [], adelante: [] };
function serializa() { return JSON.stringify({ n: state.n, fondo: state.fondo, cells: state.cells }); }
function captura() {
  const s = serializa();
  if (hist.atras[hist.atras.length - 1] === s) return;
  hist.atras.push(s);
  if (hist.atras.length > 60) hist.atras.shift();
  hist.adelante = [];
  botonesHistoria();
}
function restaura(json) {
  try {
    const d = JSON.parse(json);
    state.n = d.n; state.fondo = d.fondo; state.cells = d.cells;
    state.sel.clear();
    renderTodo();
  } catch (_) {}
}
function deshacer() {
  if (!hist.atras.length) return;
  hist.adelante.push(serializa());
  restaura(hist.atras.pop());
  botonesHistoria(); guardarAuto();
}
function rehacer() {
  if (!hist.adelante.length) return;
  hist.atras.push(serializa());
  restaura(hist.adelante.pop());
  botonesHistoria(); guardarAuto();
}
function botonesHistoria() {
  $("#btn-undo").disabled = !hist.atras.length;
  $("#btn-redo").disabled = !hist.adelante.length;
}

/* ================= RENDER: ficha como path =============================== */
function fichaPath(cells) {
  // une corridas horizontales de celdas '1' en subpaths rectangulares
  let d = "";
  for (let y = 0; y < CN; y++) {
    let x = 0;
    while (x < CN) {
      if (cells[y * CN + x]) {
        let w = 1;
        while (x + w < CN && cells[y * CN + x + w]) w++;
        d += `M${x} ${y}h${w}v1h${-w}Z`;
        x += w;
      } else x++;
    }
  }
  return d;
}

function fichaSVG(tile, size = 56) {
  const est = ESTILOS()[tile.estilo];
  const f = est && est.fichas[tile.v];
  if (!f) return "";
  const tr = `rotate(${tile.rot * 90} 6 6)` + (tile.flip ? ` translate(${CN} 0) scale(-1 1)` : "");
  return `<svg viewBox="0 0 ${CN} ${CN}" width="${size}" height="${size}" shape-rendering="crispEdges">
    <rect width="${CN}" height="${CN}" fill="${tile.cb}"/>
    <g transform="${tr}"><path d="${fichaPath(f.cells)}" fill="${tile.ca}"/></g></svg>`;
}

/* ================= RENDER: la malla como UN solo SVG ===================== */
function svgDeMalla(cells, n, fondo, { paraExport = false } = {}) {
  const grupos = [];
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (!c) continue;
    const x = (i % n) * CN, y = Math.floor(i / n) * CN;
    if (c.t === "color") {
      grupos.push(`<rect x="${x}" y="${y}" width="${CN}" height="${CN}" fill="${c.c}"/>`);
      continue;
    }
    const est = ESTILOS()[c.estilo];
    const f = est && est.fichas[c.v];
    if (!f) continue;
    const tr = `translate(${x} ${y}) rotate(${c.rot * 90} 6 6)` + (c.flip ? ` translate(${CN} 0) scale(-1 1)` : "");
    grupos.push(`<rect x="${x}" y="${y}" width="${CN}" height="${CN}" fill="${c.cb}"/>` +
      `<g transform="${tr}"><path d="${fichaPath(f.cells)}" fill="${c.ca}"/></g>`);
  }
  const rejilla = paraExport ? "" :
    `<path d="${rejillaD(n)}" stroke="#00000030" stroke-width="0.12" fill="none"/>`;
  return `<svg ${paraExport ? 'xmlns="http://www.w3.org/2000/svg" ' : ""}viewBox="0 0 ${n * CN} ${n * CN}" ` +
    `width="100%" height="100%" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet">` +
    `<rect width="100%" height="100%" fill="${fondo}"/>${grupos.join("")}${rejilla}</svg>`;
}
function rejillaD(n) {
  let d = "";
  for (let i = 1; i < n; i++) d += `M${i * CN} 0V${n * CN}M0 ${i * CN}H${n * CN}`;
  return d;
}

const grid = $("#malla");
function renderMalla() {
  grid.innerHTML = svgDeMalla(state.cells, state.n, state.fondo);
  renderSel();
  renderJuego();
}
function renderSel() {
  const capa = $("#sel-capa");
  if (!state.sel.size && state.tool !== "paste") { capa.innerHTML = ""; return; }
  const n = state.n;
  const rects = [...state.sel].map(i => {
    const x = (i % n) * CN, y = Math.floor(i / n) * CN;
    return `<rect x="${x}" y="${y}" width="${CN}" height="${CN}" fill="#6FEDF233" stroke="#6FEDF2" stroke-width="0.3"/>`;
  }).join("");
  capa.innerHTML = `<svg viewBox="0 0 ${n * CN} ${n * CN}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${rects}</svg>`;
}

/* ================= INTERACCIÓN CON LA MALLA ============================== */
function celdaDesdeEvento(e) {
  const r = grid.getBoundingClientRect();
  const c = Math.floor((e.clientX - r.left) / r.width * state.n);
  const f = Math.floor((e.clientY - r.top) / r.height * state.n);
  if (c < 0 || f < 0 || c >= state.n || f >= state.n) return -1;
  return idx(f, c);
}

function stampAt(i, conGiro) {
  if (state.tool === "erase") { state.cells[i] = null; return; }
  if (state.tool === "paint") { state.cells[i] = { t: "color", c: state.pintura }; return; }
  const est = ESTILOS()[state.estilo];
  if (!est.fichas.length) { state.cells[i] = { t: "color", c: colA() }; return; }
  const prev = state.cells[i];
  const nuevo = { t: "tile", estilo: state.estilo, v: state.ficha, rot: state.rot, flip: state.flip, ca: colA(), cb: colB() };
  if (conGiro && prev && prev.t === "tile" && prev.estilo === nuevo.estilo && prev.v === nuevo.v &&
      prev.ca === nuevo.ca && prev.cb === nuevo.cb && prev.flip === nuevo.flip) {
    prev.rot = (prev.rot + 1) % 4;
    return;
  }
  state.cells[i] = nuevo;
}

let gesto = null; // {tipo:'pintar'|'marco'|'moversel', ...}
grid.parentElement.addEventListener("pointerdown", e => {
  const i = celdaDesdeEvento(e);
  if (i < 0) return;
  e.preventDefault();
  grid.parentElement.setPointerCapture(e.pointerId);

  if (state.tool === "paste" && state.clip) { pegarEn(i); return; }

  if (state.tool === "select") {
    if (state.sel.has(i)) {
      gesto = { tipo: "moversel", desde: i, hasta: i };
    } else {
      gesto = { tipo: "marco", desde: i, hasta: i, add: e.shiftKey };
      marcaMarco();
    }
    return;
  }
  captura();
  gesto = { tipo: "pintar" };
  stampAt(i, true);
  renderMalla();
});
grid.parentElement.addEventListener("pointermove", e => {
  if (!gesto) return;
  const i = celdaDesdeEvento(e);
  if (i < 0) return;
  if (gesto.tipo === "pintar") {
    if (!state.cells[i] || state.tool !== "tile") {
      const antes = JSON.stringify(state.cells[i]);
      stampAt(i, false);
      if (JSON.stringify(state.cells[i]) !== antes) renderMalla();
    }
  } else if (gesto.tipo === "marco") {
    if (i !== gesto.hasta) { gesto.hasta = i; marcaMarco(); }
  } else if (gesto.tipo === "moversel") {
    gesto.hasta = i;
  }
});
grid.parentElement.addEventListener("pointerup", () => {
  if (gesto?.tipo === "moversel" && gesto.hasta !== gesto.desde) {
    captura();
    moverSel(gesto.hasta - gesto.desde);
  }
  if (gesto?.tipo === "pintar") guardarAuto();
  gesto = null;
});
grid.parentElement.addEventListener("contextmenu", e => {
  e.preventDefault();
  const i = celdaDesdeEvento(e);
  if (i < 0) return;
  captura();
  state.cells[i] = null;
  renderMalla(); guardarAuto();
});

function marcaMarco() {
  const n = state.n;
  const [r1, c1] = [Math.floor(gesto.desde / n), gesto.desde % n];
  const [r2, c2] = [Math.floor(gesto.hasta / n), gesto.hasta % n];
  if (!gesto.add) state.sel.clear();
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++)
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++)
      state.sel.add(idx(r, c));
  renderSel(); accionesSel();
}

/* ================= OPERACIONES SOBRE LA SELECCIÓN ======================== */
function bboxSel() {
  const n = state.n;
  let r1 = 1e9, c1 = 1e9, r2 = -1, c2 = -1;
  for (const i of state.sel) {
    const r = Math.floor(i / n), c = i % n;
    r1 = Math.min(r1, r); c1 = Math.min(c1, c);
    r2 = Math.max(r2, r); c2 = Math.max(c2, c);
  }
  return { r1, c1, r2, c2, w: c2 - c1 + 1, h: r2 - r1 + 1 };
}
function extraeSel(borrar) {
  const b = bboxSel(), n = state.n;
  const bloque = Array(b.w * b.h).fill(undefined); // undefined = fuera de selección
  for (const i of state.sel) {
    const r = Math.floor(i / n), c = i % n;
    bloque[(r - b.r1) * b.w + (c - b.c1)] = state.cells[i];
    if (borrar) state.cells[i] = null;
  }
  return { ...b, bloque };
}
function moverSel(delta) {
  const n = state.n;
  const dr = Math.floor((delta + n * n) / n) - Math.floor((n * n) / n); // delta filas aprox
  const drReal = Math.round(delta / n);
  const dcReal = delta - drReal * n;
  const ex = extraeSel(true);
  const nuevaSel = new Set();
  for (let r = 0; r < ex.h; r++) for (let c = 0; c < ex.w; c++) {
    const v = ex.bloque[r * ex.w + c];
    if (v === undefined) continue;
    const rr = ex.r1 + r + drReal, cc = ex.c1 + c + dcReal;
    if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
    state.cells[idx(rr, cc)] = v;
    nuevaSel.add(idx(rr, cc));
  }
  state.sel = nuevaSel;
  renderTodo(); guardarAuto();
}
function reflejaTile(t) { return { ...t, rot: (4 - t.rot) % 4, flip: !t.flip }; }
function giraTile(t) { return { ...t, rot: (t.rot + 1) % 4 }; }

const SEL_OPS = {
  reflejar() {
    captura();
    const ex = extraeSel(true);
    const nueva = new Set();
    for (let r = 0; r < ex.h; r++) for (let c = 0; c < ex.w; c++) {
      let v = ex.bloque[r * ex.w + c];
      if (v === undefined) continue;
      if (v && v.t === "tile") v = reflejaTile(v);
      const cc = ex.c1 + (ex.w - 1 - c), rr = ex.r1 + r;
      state.cells[idx(rr, cc)] = v;
      nueva.add(idx(rr, cc));
    }
    state.sel = nueva; renderTodo(); guardarAuto();
  },
  girar() {
    captura();
    const ex = extraeSel(true), n = state.n;
    const nueva = new Set();
    for (let r = 0; r < ex.h; r++) for (let c = 0; c < ex.w; c++) {
      let v = ex.bloque[r * ex.w + c];
      if (v === undefined) continue;
      if (v && v.t === "tile") v = giraTile(v);
      const rr = ex.r1 + c, cc = ex.c1 + (ex.h - 1 - r);   // giro 90° del bloque
      if (rr >= n || cc >= n) continue;
      state.cells[idx(rr, cc)] = v;
      nueva.add(idx(rr, cc));
    }
    state.sel = nueva; renderTodo(); guardarAuto();
  },
  duplicar() {
    if (!state.sel.size) return;
    const ex = extraeSel(false);
    state.clip = { w: ex.w, h: ex.h, bloque: clone(ex.bloque.map(v => v === undefined ? null : v)) };
    state.tool = "paste";
    toast("Toca la malla donde quieras pegar la copia");
    renderTray();
  },
  borrar() {
    captura();
    for (const i of state.sel) state.cells[i] = null;
    state.sel.clear();
    renderTodo(); guardarAuto();
  },
  todo() {
    for (let i = 0; i < state.cells.length; i++) if (state.cells[i]) state.sel.add(i);
    renderSel(); accionesSel();
  },
  nada() { state.sel.clear(); renderSel(); accionesSel(); },
};
function pegarEn(i) {
  captura();
  const n = state.n, r0 = Math.floor(i / n), c0 = i % n;
  for (let r = 0; r < state.clip.h; r++) for (let c = 0; c < state.clip.w; c++) {
    const v = state.clip.bloque[r * state.clip.w + c];
    if (!v) continue;
    const rr = r0 + r, cc = c0 + c;
    if (rr >= n || cc >= n) continue;
    state.cells[idx(rr, cc)] = clone(v);
  }
  renderTodo(); guardarAuto();
}
function accionesSel() {
  $("#sel-acciones").classList.toggle("is-on", state.tool === "select");
  $("#sel-conteo").textContent = state.sel.size ? `${state.sel.size} celdas` : "";
}

/* ================= SIMETRÍAS DE MALLA COMPLETA =========================== */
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
  refleja() { mapCells((r, c, n) => [r, n - 1 - c], reflejaTile); },
  inversa() { mapCells((r, c, n) => [n - 1 - r, c], t => ({ ...t, rot: (2 - t.rot + 4) % 4, flip: !t.flip })); },
  rotar()   { mapCells((r, c, n) => [c, n - 1 - r], giraTile); },
  repetir() {
    const n = state.n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const src = state.cells[idx(r % 2, c % 2)];
      state.cells[idx(r, c)] = src ? clone(src) : null;
    }
  },
  agrupar() {
    const n = state.n, h = Math.ceil(n / 2);
    for (let r = 0; r < h; r++) for (let c = 0; c < h; c++) {
      const src = state.cells[idx(r, c)];
      const put = (rr, cc, ori) => {
        if (rr >= n || cc >= n) return;
        let t = src ? clone(src) : null;
        if (t && t.t === "tile" && ori) t = ori(t);
        state.cells[idx(rr, cc)] = t;
      };
      put(r, c, null);
      put(r, n - 1 - c, reflejaTile);
      put(n - 1 - r, c, t => ({ ...t, rot: (2 - t.rot + 4) % 4, flip: !t.flip }));
      put(n - 1 - r, n - 1 - c, t => ({ ...t, rot: (t.rot + 2) % 4 }));
    }
  },
  desagrupar() {
    const n = state.n, h = Math.ceil(n / 2);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      if (r >= h || c >= h) state.cells[idx(r, c)] = null;
  },
};

/* ================= MALLAS: tamaño, programable, combinadas =============== */
function cambiaMalla(n) {
  captura();
  const old = state.cells, on = state.n;
  state.n = n;
  const cells = Array(n * n).fill(null);
  for (let r = 0; r < Math.min(n, on); r++) for (let c = 0; c < Math.min(n, on); c++)
    cells[r * n + c] = old[r * on + c];
  state.cells = cells;
  state.sel.clear();
  if (state.modo === "juego") salirJuego();
}
function combinaMalla(k) {
  const n2 = state.n * k;
  if (n2 > NMAX) { toast(`Máximo ${NMAX}×${NMAX} — reduce la malla antes de combinar`); return; }
  captura();
  const old = state.cells, on = state.n;
  state.n = n2;
  const cells = Array(n2 * n2).fill(null);
  for (let r = 0; r < n2; r++) for (let c = 0; c < n2; c++) {
    const src = old[(r % on) * on + (c % on)];
    cells[r * n2 + c] = src ? clone(src) : null;
  }
  state.cells = cells;
  state.sel.clear();
}

/* ================= GALERÍA DE PATRONES =================================== */
function patronEscalonado(n) {
  const g = GAMAS["pares-dobles"].colores;
  const pares = [[2, 3], [1, 0], [2, 0], [1, 3]];
  const cells = Array(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const [ia, ib] = pares[Math.floor(((r + c) % 8) / 2)];
    cells[r * n + c] = { t: "tile", estilo: "chavin", v: 0, rot: r % 2 === 0 ? (c % 2 ? 1 : 0) : (c % 2 ? 3 : 2), flip: false, ca: g[ia], cb: g[ib] };
  }
  return cells;
}
function patronRombos(n) {
  const g = GAMAS["tierras"].colores;
  const cells = Array(n * n);
  const m = (n - 1) / 2;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const d = Math.abs(r - m) + Math.abs(c - m);
    cells[r * n + c] = { t: "color", c: g[Math.round(d) % g.length] };
  }
  return cells;
}
function patronEspirales(n) {
  const g = GAMAS["pares-dobles"].colores;
  const cells = Array(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const alt = (r + c) % 2 === 0;
    cells[r * n + c] = { t: "tile", estilo: "chankay", v: 1, rot: (r + c) % 4, flip: false, ca: alt ? g[3] : g[1], cb: alt ? g[0] : g[2] };
  }
  return cells;
}
function patronMandalaWari(n) {
  const g = GAMAS["tierras"].colores;
  const cells = Array(n * n).fill(null);
  const h = Math.ceil(n / 2);
  for (let r = 0; r < h; r++) for (let c = 0; c < h; c++) {
    const alt = (r + c) % 2 === 0;
    const t = { t: "tile", estilo: "wari", v: 0, rot: 0, flip: false, ca: alt ? g[2] : g[1], cb: alt ? g[0] : g[3] };
    cells[r * n + c] = t;
    cells[r * n + (n - 1 - c)] = reflejaTile(clone(t));
    cells[(n - 1 - r) * n + c] = { ...clone(t), rot: 2, flip: true };
    cells[(n - 1 - r) * n + (n - 1 - c)] = { ...clone(t), rot: 2 };
  }
  return cells;
}
function patronOlasNasca(n) {
  const g = GAMAS["luminosas"].colores;
  const cells = Array(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    cells[r * n + c] = { t: "tile", estilo: "nasca", v: 0, rot: r % 2 ? 2 : 0, flip: false, ca: g[(r + 1) % g.length], cb: g[r % g.length] };
  }
  return cells;
}
const PATRONES = [
  { id: "escalonado", nombre: "Escalonado zigzag", gen: patronEscalonado },
  { id: "rombos", nombre: "Rombos Tierras", gen: patronRombos },
  { id: "espirales", nombre: "Espirales alternas", gen: patronEspirales },
  { id: "mandala", nombre: "Mandala Wari", gen: patronMandalaWari },
  { id: "olas", nombre: "Olas Nasca", gen: patronOlasNasca },
];

// Archivo de diseños guardados con nombre
let DISENOS = [];
try { DISENOS = JSON.parse(localStorage.getItem("toqapu-disenos") || "[]"); } catch (_) {}
function guardaDiseno() {
  const nombre = prompt("Nombre del diseño:", "Mi toqapu " + (DISENOS.length + 1));
  if (!nombre) return;
  DISENOS.push({ nombre, fecha: new Date().toISOString().slice(0, 10), data: serializa() });
  localStorage.setItem("toqapu-disenos", JSON.stringify(DISENOS));
  toast(`«${nombre}» guardado en tu archivo de diseños`);
}
function renderGaleria() {
  $("#galeria-patrones").innerHTML = PATRONES.map((p, i) => {
    const mini = svgDeMalla(p.gen(9), 9, state.fondo, { paraExport: true });
    return `<button class="gal-item" data-patron="${i}"><div class="gal-mini">${mini}</div><span>${p.nombre}</span></button>`;
  }).join("");
  $("#galeria-disenos").innerHTML = DISENOS.length ? DISENOS.map((d, i) => {
    let mini = "";
    try { const o = JSON.parse(d.data); mini = svgDeMalla(o.cells, o.n, o.fondo, { paraExport: true }); } catch (_) {}
    return `<div class="gal-item gal-item--mio">
      <button class="gal-cargar" data-diseno="${i}"><div class="gal-mini">${mini}</div><span>${d.nombre}</span><em>${d.fecha}</em></button>
      <button class="gal-borrar" data-borrar-diseno="${i}" aria-label="Borrar ${d.nombre}">✕</button>
    </div>`;
  }).join("") : `<p class="gal-vacio">Aún no guardas diseños. Usa Archivo → Guardar.</p>`;
}

/* ================= EDITOR / GRAFICADOR DE FICHAS ========================= */
const editor = { cells: Array(CN * CN).fill(0), pintando: null };
function abreEditor() {
  $("#modal-editor").hidden = false;
  renderEditor();
}
function renderEditor() {
  const g = $("#editor-grid");
  g.style.setProperty("--cn", CN);
  g.innerHTML = editor.cells.map((v, i) =>
    `<button class="ed-c ${v ? "on" : ""}" data-ed="${i}" style="${v ? `background:${colA()}` : `background:${colB()}`}"></button>`).join("");
  $("#editor-preview").innerHTML =
    `<svg viewBox="0 0 ${CN} ${CN}" width="90" height="90" shape-rendering="crispEdges">
      <rect width="${CN}" height="${CN}" fill="${colB()}"/>
      <path d="${fichaPath(editor.cells)}" fill="${colA()}"/></svg>`;
}
function editorCargaActual() {
  const est = ESTILOS()[state.estilo];
  const f = est.fichas[state.ficha];
  if (!f) { toast("Elige primero una ficha en la bandeja"); return; }
  editor.cells = [...f.cells];
  renderEditor();
}
function editorGuarda() {
  const nombre = prompt("Nombre de tu ficha:", "ficha-" + (MIS_FICHAS.length + 1));
  if (!nombre) return;
  MIS_FICHAS.push({ id: nombre, cells: [...editor.cells] });
  localStorage.setItem("toqapu-fichas", JSON.stringify(MIS_FICHAS));
  state.estilo = "personal";
  state.ficha = MIS_FICHAS.length - 1;
  state.tool = "tile";
  $("#modal-editor").hidden = true;
  toast(`«${nombre}» agregada a Mis fichas`);
  renderTodo();
}

/* ================= CALIBRACIÓN DE COLORES ================================ */
function abreCalibrar() {
  const g = GAMAS[state.gama];
  $("#calibrar-lista").innerHTML = g.colores.map((c, i) =>
    `<label class="cal-fila"><input type="color" value="${c}" data-cal="${i}"><span>${c}</span></label>`).join("");
  $("#modal-calibrar").hidden = false;
}
document.addEventListener("input", e => {
  const inp = e.target.closest("[data-cal]");
  if (!inp) return;
  GAMAS[state.gama].colores[+inp.dataset.cal] = inp.value;
  inp.nextElementSibling.textContent = inp.value;
  localStorage.setItem("toqapu-gamas", JSON.stringify(GAMAS));
  renderTray(); renderMalla();
});

/* ================= MODO JUEGO ============================================ */
function iniciarJuego() {
  state.modo = "juego";
  const p = PATRONES[Math.floor(Math.random() * 3)]; // los tres primeros son jugables
  state.target = p.gen(state.n);
  captura();
  state.cells = Array(state.n * state.n).fill(null);
  $("#juego-panel").hidden = false;
  $("#juego-target").innerHTML = svgDeMalla(state.target, state.n, state.fondo, { paraExport: true });
  renderMalla();
}
function salirJuego() {
  state.modo = "diseño";
  state.target = null;
  $("#juego-panel").hidden = true;
}
function renderJuego() {
  if (state.modo !== "juego" || !state.target) return;
  let ok = 0;
  for (let i = 0; i < state.cells.length; i++)
    if (JSON.stringify(state.cells[i]) === JSON.stringify(state.target[i])) ok++;
  const pct = Math.round(ok / state.cells.length * 100);
  $("#juego-pct").textContent = pct + "%";
  $("#juego-barra i").style.width = pct + "%";
  $("#juego-msg").textContent = pct === 100 ? "¡Toqapu completo! Ayni cumplido." : "";
}

/* ================= ARCHIVO / COMPARTIR =================================== */
function guardarAuto() { localStorage.setItem("toqapu-auto", serializa()); }
function abre(json) { if (json) { captura(); restaura(json); guardarAuto(); } }
function exportarSVG(descargar = true) {
  const svg = svgDeMalla(state.cells, state.n, state.fondo, { paraExport: true });
  if (!descargar) return svg;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  a.download = "toqapu-fractal.svg";
  a.click();
}
function publicarPNG() {
  const svg = exportarSVG(false).replace('width="100%" height="100%"', `width="${state.n * CN * 4}" height="${state.n * CN * 4}"`);
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = img.width; cv.height = img.height;
    cv.getContext("2d").drawImage(img, 0, 0);
    const a = document.createElement("a");
    a.href = cv.toDataURL("image/png");
    a.download = "toqapu-fractal.png";
    a.click();
  };
  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
}
function compartirEnlace() {
  const hash = "#d=" + btoa(unescape(encodeURIComponent(serializa())));
  const url = location.origin + location.pathname + hash;
  navigator.clipboard?.writeText(url).then(
    () => toast("Enlace copiado — compártelo y verán tu diseño"),
    () => prompt("Copia el enlace:", url)
  );
}
function cargaDesdeURL() {
  if (!location.hash.startsWith("#d=")) return false;
  try {
    const json = decodeURIComponent(escape(atob(location.hash.slice(3))));
    restaura(json);
    toast("Diseño cargado desde el enlace");
    return true;
  } catch (_) { return false; }
}

/* ================= TOAST ================================================= */
let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-on"), 3200);
}

/* ================= MENÚS Y BANDEJA ======================================= */
function renderMenus() {
  $("#menu-patrones").innerHTML = Object.entries(ESTILOS()).map(([id, e]) =>
    `<button class="mi ${id === state.estilo ? "on" : ""}" data-estilo="${id}">${e.label}</button>`).join("");
  $("#menu-mallas").innerHTML = MALLAS.map(m =>
    `<button class="mi ${m === state.n ? "on" : ""}" data-malla="${m}">${m} × ${m}</button>`).join("") +
    `<button class="mi" data-accion="programable">Programable…</button>
     <button class="mi" data-combina="2">Combinar ×2</button>
     <button class="mi" data-combina="3">Combinar ×3</button>`;
  $("#menu-gamas").innerHTML = Object.entries(GAMAS).map(([id, g]) =>
    `<button class="mi ${id === state.gama ? "on" : ""}" data-gama="${id}">${g.label}</button>`).join("") +
    `<button class="mi" data-accion="fondo">Fondo malla</button>
     <button class="mi ${state.tool === "paint" ? "on" : ""}" data-accion="pintar">Pintar malla</button>`;
}
function renderTray() {
  const est = ESTILOS()[state.estilo];
  const [a, b] = [colA(), colB()];
  $("#tray-fichas").innerHTML = est.fichas.length ? est.fichas.map((f, i) =>
    `<button class="tq-ficha ${state.tool === "tile" && i === state.ficha ? "on" : ""}" data-ficha="${i}" aria-label="Ficha ${f.id}">
      ${fichaSVG({ estilo: state.estilo, v: i, rot: state.rot, flip: state.flip, ca: a, cb: b }, 56)}</button>`).join("")
    : `<p class="tray-vacio">Estilo Libre: pinta la malla con la franja de colores.</p>`;

  const paleta = GAMAS[state.gama].colores;
  $("#tray-colores").innerHTML =
    `<div class="par"><span>Figura</span>${paleta.map((c, i) =>
      `<button class="sw ${i === state.ca ? "on" : ""}" data-ca="${i}" style="background:${c}"></button>`).join("")}</div>
     <div class="par"><span>Fondo</span>${paleta.map((c, i) =>
      `<button class="sw ${i === state.cb ? "on" : ""}" data-cb="${i}" style="background:${c}"></button>`).join("")}</div>
     <button class="mi mi--chico" data-accion="calibrar">Calibrar colores</button>`;

  $("#franja").innerHTML = PINTURA.map(c =>
    `<button class="fr ${state.tool === "paint" && state.pintura === c ? "on" : ""}" data-pintura="${c}" style="background:${c}"></button>`).join("") +
    `<button class="fr fr--borrar ${state.tool === "erase" ? "on" : ""}" data-borrar aria-label="Borrador">✕</button>`;

  $("#btn-modo-sel").classList.toggle("on", state.tool === "select");
  $("#btn-modo-est").classList.toggle("on", state.tool === "tile" || state.tool === "paint" || state.tool === "erase");
  accionesSel();
}
function renderTodo() { renderMenus(); renderTray(); renderMalla(); botonesHistoria(); }

/* ================= EVENTOS GLOBALES ====================================== */
document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;

  // — editor: pintar celdas
  if (t.dataset.ed !== undefined) {
    const i = +t.dataset.ed;
    editor.cells[i] = editor.cells[i] ? 0 : 1;
    renderEditor();
    return;
  }

  let dirty = false;
  if (t.dataset.estilo) { state.estilo = t.dataset.estilo; state.ficha = 0; state.tool = ESTILOS()[state.estilo].fichas.length ? "tile" : "paint"; dirty = true; }
  if (t.dataset.malla) { cambiaMalla(+t.dataset.malla); dirty = true; }
  if (t.dataset.combina) { combinaMalla(+t.dataset.combina); dirty = true; }
  if (t.dataset.gama) { state.gama = t.dataset.gama; state.ca = Math.min(state.ca, GAMAS[state.gama].colores.length - 1); state.cb = Math.min(state.cb, GAMAS[state.gama].colores.length - 1); dirty = true; }
  if (t.dataset.ficha !== undefined) { state.ficha = +t.dataset.ficha; state.tool = "tile"; dirty = true; }
  if (t.dataset.ca !== undefined) { state.ca = +t.dataset.ca; dirty = true; }
  if (t.dataset.cb !== undefined) { state.cb = +t.dataset.cb; dirty = true; }
  if (t.dataset.pintura) { state.pintura = t.dataset.pintura; state.tool = "paint"; dirty = true; }
  if (t.hasAttribute("data-borrar")) { state.tool = "erase"; dirty = true; }
  if (t.dataset.sim) { captura(); SIM[t.dataset.sim](); guardarAuto(); dirty = true; }
  if (t.dataset.selop) { SEL_OPS[t.dataset.selop](); return; }

  if (t.dataset.accion === "pintar") { state.tool = state.tool === "paint" ? "tile" : "paint"; dirty = true; }
  if (t.dataset.accion === "programable") {
    const v = parseInt(prompt(`Tamaño de malla (5–${NMAX}):`, "20"), 10);
    if (v >= 5 && v <= NMAX) { cambiaMalla(v); dirty = true; }
  }
  if (t.dataset.accion === "fondo") {
    const inp = document.createElement("input");
    inp.type = "color"; inp.value = state.fondo;
    inp.addEventListener("input", () => { state.fondo = inp.value; renderMalla(); guardarAuto(); });
    inp.click();
  }
  if (t.dataset.accion === "girar") { state.rot = (state.rot + 1) % 4; dirty = true; }
  if (t.dataset.accion === "reflejar") { state.flip = !state.flip; dirty = true; }
  if (t.dataset.accion === "calibrar") { abreCalibrar(); return; }
  if (t.dataset.accion === "modo-est") { state.tool = "tile"; state.sel.clear(); dirty = true; }
  if (t.dataset.accion === "modo-sel") { state.tool = "select"; dirty = true; }
  if (t.dataset.accion === "undo") { deshacer(); return; }
  if (t.dataset.accion === "redo") { rehacer(); return; }
  if (t.dataset.accion === "galeria") { renderGaleria(); $("#modal-galeria").hidden = false; return; }
  if (t.dataset.accion === "editor") { abreEditor(); return; }
  if (t.dataset.accion === "ed-cargar") { editorCargaActual(); return; }
  if (t.dataset.accion === "ed-limpiar") { editor.cells.fill(0); renderEditor(); return; }
  if (t.dataset.accion === "ed-guardar") { editorGuarda(); return; }
  if (t.dataset.accion === "cal-restaurar") {
    GAMAS[state.gama] = clone(GAMAS_BASE[state.gama]);
    localStorage.setItem("toqapu-gamas", JSON.stringify(GAMAS));
    abreCalibrar(); renderTray(); renderMalla();
    return;
  }

  if (t.dataset.archivo === "guardar") { guardaDiseno(); return; }
  if (t.dataset.archivo === "abrir") { renderGaleria(); $("#modal-galeria").hidden = false; return; }
  if (t.dataset.archivo === "exportar") { exportarSVG(); return; }
  if (t.dataset.archivo === "publicar") { publicarPNG(); return; }
  if (t.dataset.archivo === "compartir") { compartirEnlace(); return; }

  if (t.dataset.patron !== undefined) {
    captura();
    state.cells = PATRONES[+t.dataset.patron].gen(state.n);
    $("#modal-galeria").hidden = true;
    guardarAuto(); dirty = true;
  }
  if (t.dataset.diseno !== undefined) {
    abre(DISENOS[+t.dataset.diseno].data);
    $("#modal-galeria").hidden = true;
    return;
  }
  if (t.dataset.borrarDiseno !== undefined) {
    DISENOS.splice(+t.dataset.borrarDiseno, 1);
    localStorage.setItem("toqapu-disenos", JSON.stringify(DISENOS));
    renderGaleria();
    return;
  }

  if (t.dataset.opcion === "muestras") { captura(); state.cells = patronEscalonado(state.n); guardarAuto(); dirty = true; }
  if (t.dataset.opcion === "diseno") { salirJuego(); dirty = true; }
  if (t.dataset.opcion === "juego") { iniciarJuego(); return; }
  if (t.dataset.opcion === "limpiar") { captura(); state.cells = state.cells.map(() => null); state.sel.clear(); guardarAuto(); dirty = true; }

  if (t.dataset.toqapu) { $("#modal").hidden = false; $$("#modal .modal-sec").forEach(s => s.hidden = s.dataset.sec !== t.dataset.toqapu); }
  if (t.dataset.cerrar !== undefined) { t.closest(".modal").hidden = true; return; }

  if (dirty) renderTodo();
});

document.addEventListener("keydown", e => {
  if (e.target.matches("input,textarea")) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); return; }
  if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); rehacer(); return; }
  if (mod && e.key.toLowerCase() === "d" && state.sel.size) { e.preventDefault(); SEL_OPS.duplicar(); return; }
  if ((e.key === "Delete" || e.key === "Backspace") && state.sel.size) { e.preventDefault(); SEL_OPS.borrar(); return; }
  if (e.key === "Escape") { state.sel.clear(); if (state.tool === "paste") state.tool = "select"; renderTray(); renderSel(); return; }
  if (e.key.toLowerCase() === "r") { state.rot = (state.rot + 1) % 4; renderTray(); }
  if (e.key.toLowerCase() === "f") { state.flip = !state.flip; renderTray(); }
});

/* ================= ARRANQUE ============================================== */
if (!cargaDesdeURL()) {
  const auto = localStorage.getItem("toqapu-auto");
  if (auto) restaura(auto);
}
renderTodo();

window.__toqapu = { state, SIM, SEL_OPS, PATRONES, patronEscalonado, iniciarJuego, exportarSVG, renderTodo, deshacer, rehacer, captura, combinaMalla, cambiaMalla, editor, GAMAS };

/*
 * CHAKANA — Tablero de Geometría Sagrada Andina · v2
 * ---------------------------------------------------
 * Mantiene la estructura de LIENZO LIBRE de Chakana (fichas que se arrastran,
 * giran en pasos de 45° y crecen por la escalera √2) y suma las capacidades
 * modulares del Toqapu Fractal:
 *
 *   · Malla modular   — rejilla de imán configurable + guías (cruz, diagonales,
 *                       radial de 8, anillos concéntricos).
 *   · Simetrías       — espejo H/V, giro 90°, mandala radial ×4/6/8/12 y trama.
 *   · Editor de fichas— dibuja tu propia ficha en una matriz 12×12 (textil).
 *   · Galería         — patrones andinos predeterminados + tus diseños guardados.
 *   · Selección múltiple, deshacer/rehacer, exportar SVG/PNG y compartir enlace.
 */
import { GAMAS, GAMA_LIST, dualidad } from "./palette.js";
import { tileSVG, FORMAS, U } from "./tiles.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = o => JSON.parse(JSON.stringify(o));
const lienzo = $("#board");

const BASE = 56;                      // px de la Unidad (k = 0)

/* Escalera proporcional andina — lógica trivalente e incluyente.
 * Tronco común 1 · √2 · 2 · 2√2 y luego AMBAS ramas a la vez:
 *   · binaria       → 4 (y seguiría 4√2 …)
 *   · rectificadora → 3 · √10   (√10 = Pi andino, cierra el ciclo)
 * Se listan en orden de magnitud para que el control sea legible.
 */
const PI_ANDINO = Math.sqrt(10);
const ESCALERA = [1, Math.SQRT2, 2, 2 * Math.SQRT2, 3, PI_ANDINO, 4];
const KMAX = ESCALERA.length - 1;
const K_LABELS = ["1", "√2", "2", "2√2", "3", "√10", "4"];
const K_RAMA = ["", "", "", "", "pi", "pi", ""];   // marca la rama rectificadora
const mult = k => ESCALERA[Math.max(0, Math.min(KMAX, k))];

/* Ciclos: √10 se vuelve la nueva Unidad, así que un ciclo entero multiplica
 * (o divide) toda la escalera por el Pi andino. De ahí el carácter fractal. */
const CICLOS = [
  { v: -1, l: "÷√10" },
  { v: 0, l: "1" },
  { v: 1, l: "×√10" },
  { v: 2, l: "×10" },
];
const CICLO_MIN = -1, CICLO_MAX = 2;
const cicloMult = c => PI_ANDINO ** (c || 0);
const MALLAS = [{ v: 56, l: "1" }, { v: 28, l: "½" }, { v: 14, l: "¼" }];
const GUIAS = [
  { v: "ninguna", l: "Sin guías" },
  { v: "cruz", l: "Cruz" },
  { v: "diagonales", l: "Diagonales" },
  { v: "radial", l: "Radial ×8" },
  { v: "anillos", l: "Anillos" },
];

let seq = 1;
const state = {
  gama: "fuego", dual: "claro-oscuro", k: 2, ciclo: 0,
  forma: "medio", opts: {},
  rot: 0, flip: false,
  modo: "colocar",                    // colocar | seleccionar
  malla: 28, iman: true, guias: "radial",
  sel: new Set(),
  piezas: [],
};

const paso = () => (state.iman ? Math.max(7, state.malla / 2) : 1);
const snap = v => Math.round(v / paso()) * paso();
const sizeOf = p => BASE * mult(p.k) * cicloMult(p.c);
const colores = () => dualidad(state.dual, state.gama);
const centro = () => [lienzo.clientWidth / 2, lienzo.clientHeight / 2];
const seleccionadas = () => state.piezas.filter(p => state.sel.has(p.id));
const objetivo = () => (state.sel.size ? seleccionadas() : state.piezas);

/* ================= HISTORIA ============================================== */
const hist = { atras: [], adelante: [] };
const instantanea = () => JSON.stringify(state.piezas);
function captura() {
  const s = instantanea();
  if (hist.atras[hist.atras.length - 1] === s) return;
  hist.atras.push(s);
  if (hist.atras.length > 60) hist.atras.shift();
  hist.adelante = [];
}
function deshacer() {
  if (!hist.atras.length) return;
  hist.adelante.push(instantanea());
  state.piezas = JSON.parse(hist.atras.pop());
  state.sel.clear(); render(); guardar();
}
function rehacer() {
  if (!hist.adelante.length) return;
  hist.atras.push(instantanea());
  state.piezas = JSON.parse(hist.adelante.pop());
  state.sel.clear(); render(); guardar();
}

/* ================= PERSISTENCIA ========================================== */
function guardar() {
  localStorage.setItem("chakana-tablero", JSON.stringify({ piezas: state.piezas, seq }));
}
function cargar(json) {
  try {
    const d = JSON.parse(json);
    if (!d || !Array.isArray(d.piezas)) return false;
    state.piezas = d.piezas;
    seq = d.seq || state.piezas.length + 1;
    state.sel.clear();
    return true;
  } catch (_) { return false; }
}

// Mis fichas (editor) y diseños guardados
let MIS_FICHAS = [];
let DISENOS = [];
try { MIS_FICHAS = JSON.parse(localStorage.getItem("chakana-fichas") || "[]"); } catch (_) {}
try { DISENOS = JSON.parse(localStorage.getItem("chakana-disenos") || "[]"); } catch (_) {}

/* ================= RENDER ================================================ */
function svgDePieza(p, size) {
  return tileSVG({
    forma: p.forma, opts: p.opts,
    colorA: p.colorA, colorB: p.colorB,
    size, colorAlterno: p.alterno,
  });
}

function render() {
  const html = state.piezas.map(p => {
    const s = sizeOf(p);
    return `<div class="pz${state.sel.has(p.id) ? " is-sel" : ""}" data-id="${p.id}"
      style="width:${s}px;height:${s}px;left:${p.x}px;top:${p.y}px;
      transform:translate(-50%,-50%) rotate(${p.rot}deg) scaleX(${p.flip ? -1 : 1})">${svgDePieza(p, s)}</div>`;
  }).join("");
  lienzo.innerHTML = html;
  pintaGuias();
  $("#acciones").classList.toggle("is-on", state.sel.size > 0);
  $("#sel-conteo").textContent = state.sel.size ? `${state.sel.size} ficha${state.sel.size > 1 ? "s" : ""}` : "";
  $("#btn-undo").disabled = !hist.atras.length;
  $("#btn-redo").disabled = !hist.adelante.length;
  $("#conteo-total").textContent = `${state.piezas.length} fichas`;
}

function pintaGuias() {
  const capa = $("#guias");
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  const [cx, cy] = [w / 2, h / 2];
  let d = "";
  if (state.guias === "cruz") d = `M${cx} 0V${h}M0 ${cy}H${w}`;
  if (state.guias === "diagonales") d = `M0 0L${w} ${h}M${w} 0L0 ${h}`;
  if (state.guias === "radial") {
    const R = Math.hypot(w, h);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      d += `M${cx} ${cy}L${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R}`;
    }
  }
  let circulos = "";
  if (state.guias === "anillos") {
    for (let i = 0; i <= KMAX; i++) {
      circulos += `<circle cx="${cx}" cy="${cy}" r="${BASE * mult(i) / 2}" fill="none" stroke="#E3B23C" stroke-width="1" opacity="${i === KMAX ? ".42" : ".22"}"/>`;
    }
  }
  capa.innerHTML = (d || circulos)
    ? `<svg width="${w}" height="${h}"><path d="${d}" stroke="#E3B23C" stroke-width="1" opacity=".22" fill="none"/>${circulos}</svg>`
    : "";
  lienzo.style.backgroundSize = state.malla ? `${state.malla}px ${state.malla}px, ${state.malla}px ${state.malla}px, auto` : "auto";
  lienzo.classList.toggle("sin-malla", !state.malla);
}

/* ================= CREAR FICHAS ========================================== */
function nueva(forma, opts = {}, extra = {}) {
  const [a, b] = colores();
  const [cx, cy] = centro();
  return {
    id: seq++, forma, opts: clone(opts),
    colorA: a, colorB: b,
    x: snap(cx), y: snap(cy), k: state.k, c: state.ciclo,
    rot: state.rot, flip: state.flip, alterno: false,
    ...extra,
  };
}
function agregar(forma, opts) {
  captura();
  const p = nueva(forma, opts);
  state.piezas.push(p);
  state.sel = new Set([p.id]);
  render(); guardar();
}

/* ================= ARRASTRE Y SELECCIÓN ================================== */
let gesto = null;
lienzo.addEventListener("pointerdown", e => {
  const hit = e.target.closest(".pz");
  const r = lienzo.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  // La captura es una mejora, no un requisito: si el navegador la rechaza
  // (puntero ya liberado, evento sintético) el gesto debe seguir funcionando.
  try { lienzo.setPointerCapture(e.pointerId); } catch (_) {}
  e.preventDefault();

  if (!hit) {
    if (state.modo === "seleccionar") {
      gesto = { tipo: "marco", x0: px, y0: py, x1: px, y1: py, suma: e.shiftKey };
      if (!e.shiftKey) state.sel.clear();
      pintaMarco();
      render();
    } else { state.sel.clear(); render(); }
    return;
  }

  const id = +hit.dataset.id;
  if (e.shiftKey) {
    state.sel.has(id) ? state.sel.delete(id) : state.sel.add(id);
    render();
    return;
  }
  if (!state.sel.has(id)) state.sel = new Set([id]);
  captura();
  gesto = {
    tipo: "mover", px, py,
    base: seleccionadas().map(p => ({ p, x: p.x, y: p.y })),
  };
  render();
});

lienzo.addEventListener("pointermove", e => {
  if (!gesto) return;
  const r = lienzo.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;

  if (gesto.tipo === "mover") {
    const dx = snap(px - gesto.px), dy = snap(py - gesto.py);
    for (const b of gesto.base) {
      b.p.x = snap(b.x + dx); b.p.y = snap(b.y + dy);
      const el = lienzo.querySelector(`.pz[data-id="${b.p.id}"]`);
      if (el) { el.style.left = b.p.x + "px"; el.style.top = b.p.y + "px"; }
    }
  } else if (gesto.tipo === "marco") {
    gesto.x1 = px; gesto.y1 = py;
    pintaMarco();
    const [xa, xb] = [Math.min(gesto.x0, px), Math.max(gesto.x0, px)];
    const [ya, yb] = [Math.min(gesto.y0, py), Math.max(gesto.y0, py)];
    if (!gesto.suma) state.sel.clear();
    for (const p of state.piezas)
      if (p.x >= xa && p.x <= xb && p.y >= ya && p.y <= yb) state.sel.add(p.id);
    $$(".pz").forEach(el => el.classList.toggle("is-sel", state.sel.has(+el.dataset.id)));
    $("#sel-conteo").textContent = state.sel.size ? `${state.sel.size} fichas` : "";
    $("#acciones").classList.toggle("is-on", state.sel.size > 0);
  }
});

lienzo.addEventListener("pointerup", () => {
  if (gesto?.tipo === "marco") { $("#marco").innerHTML = ""; render(); }
  if (gesto?.tipo === "mover") guardar();
  gesto = null;
});

function pintaMarco() {
  const x = Math.min(gesto.x0, gesto.x1), y = Math.min(gesto.y0, gesto.y1);
  const w = Math.abs(gesto.x1 - gesto.x0), h = Math.abs(gesto.y1 - gesto.y0);
  $("#marco").innerHTML = `<div class="marco-caja" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`;
}

/* ================= ACCIONES SOBRE LA SELECCIÓN =========================== */
const acts = {
  girar()    { captura(); seleccionadas().forEach(p => p.rot = (p.rot + 45) % 360); },
  girarInv() { captura(); seleccionadas().forEach(p => p.rot = (p.rot + 315) % 360); },
  reflejar() { captura(); seleccionadas().forEach(p => p.flip = !p.flip); },
  alterno()  { captura(); seleccionadas().forEach(p => p.alterno = !p.alterno); },
  recolorear() {
    captura();
    const [a, b] = colores();
    seleccionadas().forEach(p => { p.colorA = a; p.colorB = b; });
  },
  crecer()   { captura(); seleccionadas().forEach(p => p.k = Math.min(KMAX, p.k + 1)); },
  reducir()  { captura(); seleccionadas().forEach(p => p.k = Math.max(0, p.k - 1)); },
  // Un ciclo entero: la escalera se re-escala por el Pi andino (√10).
  cicloSube() {
    captura();
    seleccionadas().forEach(p => p.c = Math.min(CICLO_MAX, (p.c || 0) + 1));
    aviso("Ciclo ↑ — nueva Unidad ×√10");
  },
  cicloBaja() {
    captura();
    seleccionadas().forEach(p => p.c = Math.max(CICLO_MIN, (p.c || 0) - 1));
    aviso("Ciclo ↓ — Unidad ÷√10");
  },
  frente()   { captura(); const s = seleccionadas(); state.piezas = state.piezas.filter(p => !state.sel.has(p.id)).concat(s); },
  fondo()    { captura(); const s = seleccionadas(); state.piezas = state.piezas.filter(p => !state.sel.has(p.id)); state.piezas.unshift(...s); },
  duplicar() {
    captura();
    const d = paso() * 2;
    const copias = seleccionadas().map(p => ({ ...clone(p), id: seq++, x: p.x + d, y: p.y + d }));
    state.piezas.push(...copias);
    state.sel = new Set(copias.map(p => p.id));
  },
  borrar()   { captura(); state.piezas = state.piezas.filter(p => !state.sel.has(p.id)); state.sel.clear(); },
  todo()     { state.sel = new Set(state.piezas.map(p => p.id)); },
  nada()     { state.sel.clear(); },
};

/* ================= SIMETRÍAS ============================================= */
const SIM = {
  espejoH() { espejo("h"); },
  espejoV() { espejo("v"); },
  giro90()  { captura(); const [cx, cy] = centro(); girarBloque(objetivo(), cx, cy, 90); },
  mandala4()  { radial(4); },
  mandala6()  { radial(6); },
  mandala8()  { radial(8); },
  mandala12() { radial(12); },
  tramar()  { tramar(); },
};

function espejo(eje) {
  captura();
  const [cx, cy] = centro();
  const nuevas = objetivo().map(p => {
    const c = { ...clone(p), id: seq++, flip: !p.flip };
    if (eje === "h") { c.x = 2 * cx - p.x; c.rot = (360 - p.rot) % 360; }
    else { c.y = 2 * cy - p.y; c.rot = (540 - p.rot) % 360; }
    return c;
  });
  state.piezas.push(...nuevas);
  state.sel = new Set(nuevas.map(p => p.id));
  render(); guardar();
}

function girarBloque(piezas, cx, cy, grados) {
  const rad = grados * Math.PI / 180;
  for (const p of piezas) {
    const dx = p.x - cx, dy = p.y - cy;
    p.x = snap(cx + dx * Math.cos(rad) - dy * Math.sin(rad));
    p.y = snap(cy + dx * Math.sin(rad) + dy * Math.cos(rad));
    p.rot = (p.rot + grados + 360) % 360;
  }
  render(); guardar();
}

// Mandala: replica radialmente alrededor del centro del lienzo.
function radial(n) {
  const src = objetivo();
  if (!src.length) { aviso("Coloca fichas primero"); return; }
  captura();
  const [cx, cy] = centro();
  const nuevas = [];
  for (let i = 1; i < n; i++) {
    const g = (360 / n) * i, rad = g * Math.PI / 180;
    for (const p of src) {
      const dx = p.x - cx, dy = p.y - cy;
      nuevas.push({
        ...clone(p), id: seq++,
        x: cx + dx * Math.cos(rad) - dy * Math.sin(rad),
        y: cy + dx * Math.sin(rad) + dy * Math.cos(rad),
        rot: (p.rot + g) % 360,
      });
    }
  }
  state.piezas.push(...nuevas);
  state.sel = new Set([...src.map(p => p.id), ...nuevas.map(p => p.id)]);
  render(); guardar();
  aviso(`Mandala ×${n} — ${nuevas.length} fichas nuevas`);
}

// Trama: repite el bloque por todo el lienzo (patrón textil andino).
function tramar() {
  const src = objetivo();
  if (!src.length) { aviso("Coloca fichas primero"); return; }
  captura();
  const xs = src.map(p => p.x), ys = src.map(p => p.y);
  const tam = Math.max(...src.map(p => sizeOf(p)));
  const anchoP = Math.max(...xs) - Math.min(...xs) + tam;
  const altoP = Math.max(...ys) - Math.min(...ys) + tam;
  const cols = Math.ceil(lienzo.clientWidth / anchoP) + 1;
  const filas = Math.ceil(lienzo.clientHeight / altoP) + 1;
  const nuevas = [];
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
    if (!f && !c) continue;
    for (const p of src) {
      const x = p.x + c * anchoP, y = p.y + f * altoP;
      if (x > lienzo.clientWidth + tam || y > lienzo.clientHeight + tam) continue;
      nuevas.push({ ...clone(p), id: seq++, x, y });
    }
  }
  state.piezas.push(...nuevas);
  render(); guardar();
  aviso(`Trama — ${nuevas.length} fichas nuevas`);
}

/* ================= GALERÍA DE PATRONES ANDINOS =========================== */
function pieza(forma, opts, x, y, k, rot, ca, cb, solo) {
  return { id: seq++, forma, opts: opts || {}, colorA: ca, colorB: cb, x, y, k, rot, flip: false, alterno: false };
}
function anilloRadial(n, radio, cx, cy, forma, opts, k, colores, desfase = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const g = (360 / n) * i + desfase, rad = g * Math.PI / 180;
    out.push(pieza(forma, opts,
      cx + Math.cos(rad) * radio, cy + Math.sin(rad) * radio,
      k, g, colores[i % colores.length], colores[(i + 1) % colores.length]));
  }
  return out;
}

const PATRONES = [
  {
    id: "estrella", nombre: "Estrella de 8", glosa: "Hélice de triángulos",
    gen(cx, cy) {
      const out = [];
      const gam = ["sol", "fuego", "tierra", "agua"];
      for (let k = KMAX; k >= 0; k--) {
        const g = GAMAS[gam[k % gam.length]];
        for (let i = 0; i < 4; i++) {
          out.push(pieza("medio", {}, cx, cy, k, (i * 90 + k * 45) % 360,
            g.valores[i % 2 ? 2 : 1], g.valores[i % 2 ? 2 : 1]));
        }
      }
      return out;
    },
  },
  {
    id: "chakana", nombre: "Cruz Chakana", glosa: "Eje escalonado concéntrico",
    gen(cx, cy) {
      const g = GAMAS.fuego.valores, s = GAMAS.sol.valores;
      const out = [pieza("chakana", {}, cx, cy, 3, 0, g[1], s[3])];
      const r = BASE * 2.4;
      out.push(...anilloRadial(4, r, cx, cy, "chakana", {}, 1, [s[1], g[2]], 0));
      out.push(...anilloRadial(4, r * 1.35, cx, cy, "escalonado", { pasos: 5 }, 1, [g[0], s[2]], 45));
      return out;
    },
  },
  {
    id: "rombos", nombre: "Rombos concéntricos", glosa: "Q'isa — gradiente",
    gen(cx, cy) {
      const out = [];
      const g = GAMAS.tierra.valores.concat(GAMAS.agua.valores);
      for (let a = 0; a < 5; a++) {
        const n = a === 0 ? 1 : a * 4;
        const r = a * BASE * 0.9;
        if (a === 0) { out.push(pieza("cuadrado", {}, cx, cy, 1, 45, g[0], g[0])); continue; }
        out.push(...anilloRadial(n, r, cx, cy, "cuadrado", {}, 1, [g[a % g.length], g[(a + 2) % g.length]], 45));
      }
      return out;
    },
  },
  {
    id: "escalera", nombre: "Escaleras Chankay", glosa: "Anillo escalonado",
    gen(cx, cy) {
      const g = GAMAS.fuego.valores, s = GAMAS.sol.valores;
      return [
        ...anilloRadial(8, BASE * 1.5, cx, cy, "escalonado", { pasos: 5 }, 1, [g[1], s[2], g[3], s[1]]),
        ...anilloRadial(8, BASE * 3.1, cx, cy, "escalonado", { pasos: 5 }, 2, [s[0], g[2], s[3], g[1]], 22.5),
      ];
    },
  },
  {
    id: "hipermodulo", nombre: "Hipermódulo", glosa: "Escalera √2 completa",
    gen(cx, cy) {
      const out = [];
      const gam = ["agua", "tierra", "sol", "fuego"];
      for (let k = KMAX; k >= 0; k--) {
        const g = GAMAS[gam[k % gam.length]].valores;
        out.push(...anilloRadial(4, BASE * mult(k) * 0.42, cx, cy,
          k % 2 ? "medio" : "escalonado", k % 2 ? {} : { pasos: 5 }, k, [g[1], g[2]], k * 45));
      }
      return out;
    },
  },
];

function cargaPatron(i) {
  captura();
  const [cx, cy] = centro();
  state.piezas = PATRONES[i].gen(cx, cy).map(p => ({ ...p, x: snap(p.x), y: snap(p.y) }));
  state.sel.clear();
  $("#modal-galeria").hidden = true;
  render(); guardar();
  aviso(PATRONES[i].nombre + " cargado");
}

function guardaDiseno() {
  if (!state.piezas.length) { aviso("El tablero está vacío"); return; }
  const nombre = prompt("Nombre del diseño:", "Mandala " + (DISENOS.length + 1));
  if (!nombre) return;
  DISENOS.push({
    nombre, fecha: new Date().toISOString().slice(0, 10),
    data: JSON.stringify({ piezas: state.piezas, seq }),
  });
  localStorage.setItem("chakana-disenos", JSON.stringify(DISENOS));
  aviso(`«${nombre}» guardado`);
}

function miniatura(piezas, lado = 120) {
  if (!piezas.length) return "";
  const svg = exportaSVG(piezas, { descargar: false, ancho: lado });
  return svg;
}

function renderGaleria() {
  const [cx, cy] = [200, 200];
  $("#galeria-patrones").innerHTML = PATRONES.map((p, i) => {
    const antes = seq;
    const mini = miniatura(p.gen(cx, cy));
    seq = antes;
    return `<button class="gal-item" data-patron="${i}">
      <div class="gal-mini">${mini}</div><strong>${p.nombre}</strong><em>${p.glosa}</em></button>`;
  }).join("");

  $("#galeria-disenos").innerHTML = DISENOS.length ? DISENOS.map((d, i) => {
    let mini = "";
    try { mini = miniatura(JSON.parse(d.data).piezas); } catch (_) {}
    return `<div class="gal-item gal-item--mio">
      <button class="gal-cargar" data-diseno="${i}">
        <div class="gal-mini">${mini}</div><strong>${d.nombre}</strong><em>${d.fecha}</em></button>
      <button class="gal-borrar" data-borra-diseno="${i}" aria-label="Borrar ${d.nombre}">✕</button>
    </div>`;
  }).join("") : `<p class="gal-vacio">Aún no guardas diseños. Usa <strong>Guardar</strong> en la barra superior.</p>`;
}

/* ================= EDITOR DE FICHAS ====================================== */
const editor = { cells: Array(144).fill(0), solo: true, pincel: 1 };

function renderEditor() {
  const [a, b] = colores();
  $("#editor-grid").innerHTML = editor.cells.map((v, i) =>
    `<button class="ed-c" data-ed="${i}" style="background:${v ? a : (editor.solo ? "#0A1C33" : b)}"
      aria-label="celda ${i + 1}" aria-pressed="${!!v}"></button>`).join("");
  $("#editor-preview").innerHTML = tileSVG({
    forma: "custom", opts: { cells: editor.cells, solo: editor.solo },
    colorA: a, colorB: b, size: 108,
  });
  $("#ed-solo").setAttribute("aria-pressed", String(editor.solo));
  $("#ed-solo").classList.toggle("on", editor.solo);
}
function editorGuarda() {
  if (!editor.cells.some(Boolean)) { aviso("Dibuja algo primero"); return; }
  const nombre = prompt("Nombre de tu ficha:", "ficha " + (MIS_FICHAS.length + 1));
  if (!nombre) return;
  MIS_FICHAS.push({ nombre, cells: [...editor.cells], solo: editor.solo });
  localStorage.setItem("chakana-fichas", JSON.stringify(MIS_FICHAS));
  $("#modal-editor").hidden = true;
  renderPanel();
  aviso(`«${nombre}» añadida a tus fichas`);
}

/* ================= EXPORTAR / COMPARTIR ================================== */
function exportaSVG(piezas = state.piezas, { descargar = true, ancho = null } = {}) {
  if (!piezas.length) { if (descargar) aviso("El tablero está vacío"); return ""; }
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of piezas) {
    const h = sizeOf(p) * 0.71 + 2;
    minX = Math.min(minX, p.x - h); maxX = Math.max(maxX, p.x + h);
    minY = Math.min(minY, p.y - h); maxY = Math.max(maxY, p.y + h);
  }
  const pad = 24;
  const gs = piezas.map(p => {
    const def = FORMAS[p.forma](p.opts);
    let ca = p.colorA, cb = p.colorB;
    if (p.alterno) [ca, cb] = [cb, ca];
    const s = sizeOf(p);
    const inner =
      (def.solo ? "" : `<rect width="${U}" height="${U}" fill="${def.b === null ? ca : cb}"/>`) +
      (def.b ? `<path d="${def.b}" fill="${cb}"/>` : "") +
      (def.a ? `<path d="${def.a}" fill="${ca}"/>` : "");
    return `<g transform="translate(${p.x - minX + pad} ${p.y - minY + pad}) rotate(${p.rot}) scale(${p.flip ? -1 : 1} 1) translate(${-s / 2} ${-s / 2}) scale(${s / U})">${inner}</g>`;
  }).join("");
  const w = Math.round(maxX - minX + pad * 2), h = Math.round(maxY - minY + pad * 2);
  const dim = ancho ? `width="${ancho}" height="${ancho}"` : `width="${w}" height="${h}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${dim} preserveAspectRatio="xMidYMid meet">${gs}</svg>`;
  if (!descargar) return svg;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  a.download = "chakana-mandala.svg";
  a.click();
  return svg;
}

function exportaPNG() {
  const svg = exportaSVG(state.piezas, { descargar: false });
  if (!svg) return;
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = img.width * 2; cv.height = img.height * 2;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#0C2340";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const a = document.createElement("a");
    a.href = cv.toDataURL("image/png");
    a.download = "chakana-mandala.png";
    a.click();
  };
  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
}

function compartir() {
  const json = JSON.stringify({ piezas: state.piezas, seq });
  const url = location.origin + location.pathname + "#d=" + btoa(unescape(encodeURIComponent(json)));
  navigator.clipboard?.writeText(url).then(
    () => aviso("Enlace copiado — compártelo y verán tu mandala"),
    () => prompt("Copia el enlace:", url)
  );
}
function desdeURL() {
  if (!location.hash.startsWith("#d=")) return false;
  try { return cargar(decodeURIComponent(escape(atob(location.hash.slice(3))))); }
  catch (_) { return false; }
}

/* ================= AVISO ================================================= */
let avisoT = null;
function aviso(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-on");
  clearTimeout(avisoT);
  avisoT = setTimeout(() => t.classList.remove("is-on"), 3000);
}

/* ================= PANEL ================================================= */
function renderPanel() {
  $("#chips-gama").innerHTML = GAMA_LIST.map(id => {
    const g = GAMAS[id];
    return `<button class="chip${id === state.gama ? " is-active" : ""}" data-gama="${id}">
      <span class="chip-sw">${g.valores.map(c => `<i style="background:${c}"></i>`).join("")}</span>${g.nombre}</button>`;
  }).join("");

  $("#chips-dual").innerHTML = [["claro-oscuro", "Claro·Oscuro"], ["engamado", "Engamado"], ["contrastado", "Contrastado"]]
    .map(([id, l]) => `<button class="chip${id === state.dual ? " is-active" : ""}" data-dual="${id}">${l}</button>`).join("");

  $("#chips-k").innerHTML = K_LABELS.map((l, i) =>
    `<button class="chip chip--k${K_RAMA[i] ? " chip--pi" : ""}${i === state.k ? " is-active" : ""}"
      data-k="${i}" title="${K_RAMA[i] ? "Rama rectificadora" : "Rama binaria"}">${l}</button>`).join("");

  $("#chips-ciclo").innerHTML = CICLOS.map(c =>
    `<button class="chip chip--k${c.v === state.ciclo ? " is-active" : ""}" data-ciclo="${c.v}">${c.l}</button>`).join("");

  $("#chips-malla").innerHTML = MALLAS.map(m =>
    `<button class="chip chip--k${m.v === state.malla ? " is-active" : ""}" data-malla="${m.v}">${m.l}</button>`).join("") +
    `<button class="chip chip--k${state.malla === 0 ? " is-active" : ""}" data-malla="0">off</button>
     <button class="chip${state.iman ? " is-active" : ""}" data-toggle="iman">Imán</button>`;

  $("#chips-guias").innerHTML = GUIAS.map(g =>
    `<button class="chip${g.v === state.guias ? " is-active" : ""}" data-guia="${g.v}">${g.l}</button>`).join("");

  const [a, b] = colores();
  const base = [
    { forma: "medio", opts: {}, label: "Triángulo" },
    { forma: "triangulo", opts: {}, label: "Dual" },
    { forma: "cuadrado", opts: {}, label: "Cuadrado" },
    { forma: "escalonado", opts: { pasos: 5 }, label: "Escalonado" },
    { forma: "chakana", opts: {}, label: "Chakana" },
  ];
  const mias = MIS_FICHAS.map((f, i) => ({
    forma: "custom", opts: { cells: f.cells, solo: f.solo }, label: f.nombre, mia: i,
  }));
  window.__tray = [...base, ...mias];
  $("#tray").innerHTML = window.__tray.map((f, i) => `
    <button class="tray-item${f.forma === state.forma && JSON.stringify(f.opts) === JSON.stringify(state.opts) ? " is-active" : ""}"
      data-tray="${i}" aria-label="Colocar ${f.label}">
      ${tileSVG({ forma: f.forma, opts: f.opts, colorA: a, colorB: b, size: 58 })}
      <span>${f.label}</span>
      ${f.mia !== undefined ? `<i class="tray-x" data-borra-ficha="${f.mia}" role="button" aria-label="Borrar ${f.label}">✕</i>` : ""}
    </button>`).join("");

  $("#btn-colocar").classList.toggle("on", state.modo === "colocar");
  $("#btn-seleccionar").classList.toggle("on", state.modo === "seleccionar");
  lienzo.classList.toggle("modo-sel", state.modo === "seleccionar");
}

/* ================= EVENTOS =============================================== */
document.addEventListener("click", e => {
  // borrar ficha propia (antes que el botón contenedor)
  const bx = e.target.closest("[data-borra-ficha]");
  if (bx) {
    e.stopPropagation();
    MIS_FICHAS.splice(+bx.dataset.borraFicha, 1);
    localStorage.setItem("chakana-fichas", JSON.stringify(MIS_FICHAS));
    renderPanel();
    return;
  }
  const t = e.target.closest("button");
  if (!t) return;

  if (t.dataset.ed !== undefined) {
    const i = +t.dataset.ed;
    editor.cells[i] = editor.cells[i] ? 0 : 1;
    renderEditor();
    return;
  }

  let repinta = false, repanel = false;
  if (t.dataset.gama)  { state.gama = t.dataset.gama; repanel = true; }
  if (t.dataset.dual)  { state.dual = t.dataset.dual; repanel = true; }
  if (t.dataset.k !== undefined) { state.k = +t.dataset.k; repanel = true; }
  if (t.dataset.ciclo !== undefined) { state.ciclo = +t.dataset.ciclo; repanel = true; }
  if (t.dataset.malla !== undefined) { state.malla = +t.dataset.malla; repanel = true; repinta = true; }
  if (t.dataset.guia)  { state.guias = t.dataset.guia; repanel = true; repinta = true; }
  if (t.dataset.toggle === "iman") { state.iman = !state.iman; repanel = true; }
  if (t.dataset.tray !== undefined) {
    const f = window.__tray[+t.dataset.tray];
    state.forma = f.forma; state.opts = f.opts;
    agregar(f.forma, f.opts);
    repanel = true;
  }
  if (t.dataset.act) { acts[t.dataset.act](); render(); guardar(); }
  if (t.dataset.sim) { SIM[t.dataset.sim](); }
  if (t.dataset.patron !== undefined) cargaPatron(+t.dataset.patron);
  if (t.dataset.diseno !== undefined) {
    captura();
    if (cargar(DISENOS[+t.dataset.diseno].data)) { $("#modal-galeria").hidden = true; render(); guardar(); }
    return;
  }
  if (t.dataset.borraDiseno !== undefined) {
    DISENOS.splice(+t.dataset.borraDiseno, 1);
    localStorage.setItem("chakana-disenos", JSON.stringify(DISENOS));
    renderGaleria();
    return;
  }

  switch (t.dataset.accion) {
    case "undo": deshacer(); break;
    case "redo": rehacer(); break;
    case "colocar": state.modo = "colocar"; state.sel.clear(); repanel = repinta = true; break;
    case "seleccionar": state.modo = "seleccionar"; repanel = repinta = true; break;
    case "galeria": renderGaleria(); $("#modal-galeria").hidden = false; break;
    case "editor": renderEditor(); $("#modal-editor").hidden = false; break;
    case "ed-limpiar": editor.cells.fill(0); renderEditor(); break;
    case "ed-solo": editor.solo = !editor.solo; renderEditor(); break;
    case "ed-guardar": editorGuarda(); break;
    case "guardar": guardaDiseno(); break;
    case "exportar": exportaSVG(); break;
    case "png": exportaPNG(); break;
    case "compartir": compartir(); break;
    case "limpiar":
      captura(); state.piezas = []; state.sel.clear(); render(); guardar(); aviso("Tablero vacío — Ctrl+Z para recuperar");
      break;
  }
  if (t.dataset.cerrar !== undefined) { t.closest(".modal").hidden = true; return; }

  if (repanel) renderPanel();
  if (repinta) render();
});

document.addEventListener("keydown", e => {
  if (e.target.matches("input,textarea")) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); return; }
  if (mod && e.key.toLowerCase() === "a") { e.preventDefault(); acts.todo(); render(); return; }
  if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); acts.duplicar(); render(); guardar(); return; }
  if (e.key === "Escape") { state.sel.clear(); render(); return; }
  if (!state.sel.size) return;
  const map = { r: "girar", f: "reflejar", c: "alterno", "+": "crecer", "=": "crecer", "-": "reducir",
                d: "duplicar", Backspace: "borrar", Delete: "borrar" };
  if (e.key.startsWith("Arrow")) {
    captura();
    const d = e.shiftKey ? paso() * 4 : paso();
    seleccionadas().forEach(p => {
      if (e.key === "ArrowLeft") p.x -= d;
      if (e.key === "ArrowRight") p.x += d;
      if (e.key === "ArrowUp") p.y -= d;
      if (e.key === "ArrowDown") p.y += d;
    });
    render(); guardar(); e.preventDefault(); return;
  }
  const act = map[e.key.toLowerCase()] ?? map[e.key];
  if (act) { acts[act](); render(); guardar(); e.preventDefault(); }
});

window.addEventListener("resize", () => { pintaGuias(); });

/* ================= ARRANQUE ============================================== */
if (!desdeURL()) cargar(localStorage.getItem("chakana-tablero"));
renderPanel();
render();

window.__chakana = { state, acts, SIM, PATRONES, cargaPatron, radial, agregar, render, deshacer, rehacer, exportaSVG, editor, renderEditor, MIS_FICHAS };

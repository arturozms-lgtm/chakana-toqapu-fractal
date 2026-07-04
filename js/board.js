/*
 * CHAKANA — Tablero de juego
 * --------------------------
 * Lienzo libre donde se colocan fichas, se arrastran, giran en pasos de 45°,
 * se reflejan y crecen/reducen por la escalera √2 (la Ley de Formación).
 * Con esto se arman los módulos, supermódulos e hipermódulos (mandalas).
 */
import { GAMAS, GAMA_LIST, dualidad } from "./palette.js";
import { tileSVG, FORMAS, U } from "./tiles.js";

const $ = (s, r = document) => r.querySelector(s);
const board = $("#board");

const BASE = 56;                 // px de la Unidad (k=0) en pantalla
const SNAP = 14;                 // rejilla de imán: ¼ de unidad
const KMAX = 5;                  // hasta 4√2 ≈ 5.66 unidades
const K_LABELS = ["1", "√2", "2", "2√2", "4", "4√2"];

let seq = 1;
const state = {
  gama: "fuego",
  dual: "claro-oscuro",
  k: 2,
  sel: null,
  piezas: [],   // {id, forma, opts, colorA, colorB, x, y, k, rot, flip, alterno}
};

const snap = v => Math.round(v / SNAP) * SNAP;
const sizeOf = p => Math.round(BASE * Math.SQRT2 ** p.k);
const getSel = () => state.piezas.find(p => p.id === state.sel);
const colores = () => dualidad(state.dual, state.gama);

/* ---------- persistencia ---------- */
function save() {
  localStorage.setItem("chakana-tablero", JSON.stringify({ piezas: state.piezas, seq }));
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem("chakana-tablero"));
    if (d && Array.isArray(d.piezas)) {
      state.piezas = d.piezas;
      seq = d.seq || state.piezas.length + 1;
    }
  } catch (_) { /* tablero vacío */ }
}

/* ---------- fichas del tablero ---------- */
function addPieza(forma, opts = {}) {
  const [a, b] = colores();
  const p = {
    id: seq++, forma, opts,
    colorA: a, colorB: b,
    x: snap(board.clientWidth / 2), y: snap(board.clientHeight / 2),
    k: state.k, rot: 0, flip: false, alterno: false,
  };
  state.piezas.push(p);
  state.sel = p.id;
  render(); save();
}

function render() {
  board.querySelectorAll(".pz").forEach(e => e.remove());
  for (const p of state.piezas) {
    const s = sizeOf(p);
    const el = document.createElement("div");
    el.className = "pz" + (p.id === state.sel ? " is-sel" : "");
    el.dataset.id = p.id;
    el.style.width = el.style.height = s + "px";
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    el.style.transform = `translate(-50%,-50%) rotate(${p.rot}deg) scaleX(${p.flip ? -1 : 1})`;
    el.innerHTML = tileSVG({
      forma: p.forma, opts: p.opts,
      colorA: p.colorA, colorB: p.colorB,
      size: s, colorAlterno: p.alterno,
    });
    board.appendChild(el);
  }
  $("#acciones").classList.toggle("is-on", !!getSel());
}

/* ---------- arrastre (pointer events: mouse + táctil) ---------- */
let drag = null;
board.addEventListener("pointerdown", e => {
  const hit = e.target.closest(".pz");
  if (!hit) { state.sel = null; render(); return; }
  const p = state.piezas.find(q => q.id === +hit.dataset.id);
  state.sel = p.id;
  render();
  const el = board.querySelector(`.pz[data-id="${p.id}"]`);
  const r = board.getBoundingClientRect();
  drag = { p, el, dx: p.x - (e.clientX - r.left), dy: p.y - (e.clientY - r.top) };
  board.setPointerCapture(e.pointerId);
  e.preventDefault();
});
board.addEventListener("pointermove", e => {
  if (!drag) return;
  const r = board.getBoundingClientRect();
  drag.p.x = snap(e.clientX - r.left + drag.dx);
  drag.p.y = snap(e.clientY - r.top + drag.dy);
  drag.el.style.left = drag.p.x + "px";
  drag.el.style.top = drag.p.y + "px";
});
board.addEventListener("pointerup", () => { if (drag) { drag = null; save(); } });

/* ---------- acciones sobre la ficha seleccionada ---------- */
const acts = {
  girar()    { const p = getSel(); if (p) p.rot = (p.rot + 45) % 360; },
  reflejar() { const p = getSel(); if (p) p.flip = !p.flip; },
  alterno()  { const p = getSel(); if (p) p.alterno = !p.alterno; },
  crecer()   { const p = getSel(); if (p) p.k = Math.min(KMAX, p.k + 1); },
  reducir()  { const p = getSel(); if (p) p.k = Math.max(0, p.k - 1); },
  frente()   { const p = getSel(); if (p) { state.piezas = state.piezas.filter(q => q !== p); state.piezas.push(p); } },
  fondo()    { const p = getSel(); if (p) { state.piezas = state.piezas.filter(q => q !== p); state.piezas.unshift(p); } },
  duplicar() {
    const p = getSel();
    if (p) { const c = { ...p, id: seq++, x: p.x + SNAP * 2, y: p.y + SNAP * 2 }; state.piezas.push(c); state.sel = c.id; }
  },
  borrar()   { const p = getSel(); if (p) { state.piezas = state.piezas.filter(q => q !== p); state.sel = null; } },
};
$("#acciones").addEventListener("click", e => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  acts[b.dataset.act]();
  render(); save();
});
document.addEventListener("keydown", e => {
  if (e.target.matches("input,textarea")) return;
  const map = { r: "girar", f: "reflejar", c: "alterno", "+": "crecer", "=": "crecer", "-": "reducir",
                d: "duplicar", Backspace: "borrar", Delete: "borrar" };
  const act = map[e.key.toLowerCase()] ?? map[e.key];
  const p = getSel();
  if (p && e.key.startsWith("Arrow")) {
    const step = e.shiftKey ? SNAP * 4 : SNAP;
    if (e.key === "ArrowLeft") p.x -= step;
    if (e.key === "ArrowRight") p.x += step;
    if (e.key === "ArrowUp") p.y -= step;
    if (e.key === "ArrowDown") p.y += step;
    render(); save(); e.preventDefault(); return;
  }
  if (act && p) { acts[act](); render(); save(); e.preventDefault(); }
});

/* ---------- semilla de mandala (la hélice de la Ley de Formación) ------- */
// Anillos concéntricos de 4 triángulos; cada anillo crece ×√2 y gira 45°.
// Es la demostración de que los hipermódulos de las fotos se pueden armar.
function semilla() {
  const cx = snap(board.clientWidth / 2), cy = snap(board.clientHeight / 2);
  const gamaPorAnillo = ["sol", "fuego", "sol", "tierra", "agua", "agua"];
  for (let r = KMAX; r >= 0; r--) {           // grandes primero (quedan atrás)
    const g = GAMAS[gamaPorAnillo[r % gamaPorAnillo.length]];
    for (let i = 0; i < 4; i++) {
      const color = g.valores[i % 2 === 0 ? 1 : 2];   // dos tonos alternos por anillo
      state.piezas.push({
        id: seq++, forma: "medio", opts: {},
        colorA: color, colorB: color,
        x: cx, y: cy, k: r,
        rot: (i * 90 + r * 45) % 360,
        flip: false, alterno: false,
      });
    }
  }
  state.sel = null;
  render(); save();
}

/* ---------- exportar composición como SVG (abre en Illustrator) --------- */
function exportSVG() {
  if (!state.piezas.length) return;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of state.piezas) {
    const h = sizeOf(p) * 0.71 + 2;   // radio del bbox girado 45°
    minX = Math.min(minX, p.x - h); maxX = Math.max(maxX, p.x + h);
    minY = Math.min(minY, p.y - h); maxY = Math.max(maxY, p.y + h);
  }
  const pad = 24;
  const gs = state.piezas.map(p => {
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
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${gs}</svg>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  a.download = "chakana-mandala.svg";
  a.click();
}

/* ---------- panel: gama, dualidad, tamaño, fichas ------------------------ */
function renderPanel() {
  $("#chips-gama").innerHTML = GAMA_LIST.map(id => {
    const g = GAMAS[id];
    return `<button class="chip ${id === state.gama ? "is-active" : ""}" data-gama="${id}" aria-label="Gama ${g.nombre}">
      <span class="chip-sw">${g.valores.map(c => `<i style="background:${c}"></i>`).join("")}</span>${g.nombre}
    </button>`;
  }).join("");

  const duales = [["claro-oscuro", "Claro·Oscuro"], ["engamado", "Engamado"], ["contrastado", "Contrastado"]];
  $("#chips-dual").innerHTML = duales.map(([id, label]) =>
    `<button class="chip ${id === state.dual ? "is-active" : ""}" data-dual="${id}">${label}</button>`
  ).join("");

  $("#chips-k").innerHTML = K_LABELS.map((l, i) =>
    `<button class="chip chip--k ${i === state.k ? "is-active" : ""}" data-k="${i}">${l}</button>`
  ).join("");

  const [a, b] = colores();
  const fichas = [
    { forma: "medio", opts: {}, label: "Triángulo" },
    { forma: "triangulo", opts: {}, label: "Triángulo dual" },
    { forma: "cuadrado", opts: {}, label: "Cuadrado" },
    { forma: "escalonado", opts: { pasos: 5 }, label: "Escalonado" },
    { forma: "chakana", opts: {}, label: "Chakana" },
  ];
  $("#tray").innerHTML = fichas.map((f, i) =>
    `<button class="tray-item" data-i="${i}" aria-label="Agregar ${f.label}">
      ${tileSVG({ forma: f.forma, opts: f.opts, colorA: a, colorB: b, size: 62 })}
      <span>${f.label}</span>
    </button>`
  ).join("");
  $("#tray").querySelectorAll(".tray-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const f = fichas[+btn.dataset.i];
      addPieza(f.forma, f.opts);
    });
  });
}
$("#panel").addEventListener("click", e => {
  const c = e.target.closest(".chip");
  if (!c) return;
  if (c.dataset.gama) state.gama = c.dataset.gama;
  if (c.dataset.dual) state.dual = c.dataset.dual;
  if (c.dataset.k !== undefined) state.k = +c.dataset.k;
  renderPanel();
});

/* ---------- barra superior ---------- */
$("#btn-semilla").addEventListener("click", semilla);
$("#btn-export").addEventListener("click", exportSVG);
$("#btn-limpiar").addEventListener("click", () => {
  if (state.piezas.length && confirm("¿Vaciar todo el tablero?")) {
    state.piezas = []; state.sel = null; render(); save();
  }
});

/* ---------- arranque ---------- */
load();
renderPanel();
render();

// gancho de depuración/verificación
window.__chakana = { state, addPieza, semilla, exportSVG, render };

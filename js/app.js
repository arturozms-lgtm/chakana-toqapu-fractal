import { GAMAS, GAMA_LIST, FONDO, dualidad } from "./palette.js";
import { tileSVG, superModuloSVG } from "./tiles.js";

const $ = (s, r = document) => r.querySelector(s);

/* ---------- 1. La escalera proporcional andina --------------------------
 * Lógica TRIVALENTE E INCLUYENTE: tras el tronco común 1 · √2 · 2 · 2√2 el
 * sistema no elige — sostiene las dos ramas a la vez:
 *
 *   · rama binaria       2√2 → 4 → 4√2 …   (sigue creciendo por la diagonal)
 *   · rama rectificadora 2√2 → 3 → √10     (cierra el ciclo)
 *
 * √10 = 3.1623 es el Pi andino que rectifica: se vuelve la nueva Unidad y los
 * mismos seis pasos recomienzan a otra escala. De ahí el carácter fractal.
 */
export const PI_ANDINO = Math.sqrt(10);
export const ESCALERA = [1, Math.SQRT2, 2, 2 * Math.SQRT2, 3, PI_ANDINO, 4];

const TRONCO = [
  { n: "1", v: 1, glosa: "Unidad — el cuadrado" },
  { n: "√2", v: Math.SQRT2, glosa: "1.4142 — la diagonal" },
  { n: "2", v: 2, glosa: "el cuadrado crecido" },
  { n: "2√2", v: 2 * Math.SQRT2, glosa: "2.8284 — nueva diagonal" },
];
const RAMAS = [
  {
    id: "binaria", titulo: "Rama binaria", glosa: "sigue por la diagonal",
    pasos: [
      { n: "4", v: 4, glosa: "2√2 × √2" },
      { n: "4√2", v: 4 * Math.SQRT2, glosa: "5.6569 — y así, en espiral" },
    ],
  },
  {
    id: "rectificadora", titulo: "Rama rectificadora", glosa: "cierra el ciclo",
    cierre: true,
    pasos: [
      { n: "3", v: 3, glosa: "el tercer paso" },
      { n: "√10", v: PI_ANDINO, glosa: "3.1623 — Pi andino", pi: true },
    ],
  },
];

function cuadro(p, maxV, col, extra = "") {
  const lado = 22 + (p.v / maxV) * 88;
  return `<div class="prop${extra}">
    <div class="prop-sq" style="width:${lado}px;height:${lado}px;background:${col}"></div>
    <div class="prop-n">${p.n}</div>
    <div class="prop-g">${p.glosa}</div>
  </div>`;
}

function renderProporciones() {
  const maxV = 4 * Math.SQRT2;
  const tronco = TRONCO.map((p, i) =>
    cuadro(p, maxV, GAMAS[GAMA_LIST[i % GAMA_LIST.length]].valores[2])
  ).join('<div class="prop-arrow">→</div>');

  const ramas = RAMAS.map(r => {
    const pasos = r.pasos.map(p =>
      cuadro(p, maxV, p.pi ? "#E3B23C" : GAMAS[r.cierre ? "sol" : "agua"].valores[2],
        p.pi ? " prop--cierre" : "")
    ).join('<div class="prop-arrow">→</div>');
    return `<div class="rama${r.cierre ? " rama--cierre" : ""}">
      <div class="rama-tit"><strong>${r.titulo}</strong><span>${r.glosa}</span></div>
      <div class="rama-pasos">${pasos}</div>
      ${r.cierre ? `<p class="prop-cicla">↺ <strong>√10 se vuelve la nueva Unidad</strong>
        <span>y los mismos seis pasos recomienzan a otra escala</span></p>` : ""}
    </div>`;
  }).join("");

  $("#proporciones").innerHTML = `
    <div class="prop-tronco">${tronco}</div>
    <div class="prop-bifurca" aria-hidden="true"><span>ambas ramas, a la vez</span></div>
    <div class="prop-ramas">${ramas}</div>`;
}

/* ---------- 2. Las unidades (formas base) por gama ----------------------- */
function renderUnidades() {
  const cont = $("#unidades");
  const gamaSel = state.gama;
  const g = GAMAS[gamaSel];
  const oscuro = g.valores[0], claro = g.valores[3], medio = g.valores[2];

  const formas = [
    { forma: "cuadrado", opts: {}, label: "Cuadrado", sub: "Unidad · 1" },
    { forma: "medio", opts: {}, label: "Triángulo", sub: "½ cuadrado · √2" },
    { forma: "triangulo", opts: {}, label: "Triángulo dual", sub: "Dos mitades · √2" },
    { forma: "escalonado", opts: { pasos: 5 }, label: "Escalonado", sub: "Módulo Chankay" },
    { forma: "chakana", opts: {}, label: "Chakana", sub: "Cruz escalonada" },
  ];

  cont.innerHTML = formas.map(f => `
    <figure class="pieza">
      ${tileSVG({ forma: f.forma, opts: f.opts, colorA: oscuro, colorB: claro, size: 132, borde: true, radio: 6 })}
      <figcaption><strong>${f.label}</strong><span>${f.sub}</span></figcaption>
    </figure>`).join("");
}

/* ---------- 3. Las tres dualidades de color ------------------------------ */
function renderDualidades() {
  const cont = $("#dualidades");
  const g = state.gama;
  const tipos = [
    { t: "claro-oscuro", label: "Claro · Oscuro", glosa: "Valores extremos de una gama" },
    { t: "engamado", label: "Engamado", glosa: "Valores análogos (misma gama)" },
    { t: "contrastado", label: "Contrastado", glosa: "Gamas opuestas (Yanantin)" },
  ];
  cont.innerHTML = tipos.map(({ t, label, glosa }) => {
    const [a, b] = dualidad(t, g);
    return `<figure class="pieza">
      ${tileSVG({ forma: "escalonado", opts: { pasos: 5 }, colorA: a, colorB: b, size: 132, borde: true, radio: 6 })}
      <figcaption><strong>${label}</strong><span>${glosa}</span></figcaption>
    </figure>`;
  }).join("");
}

/* ---------- 4. Módulo → Supermódulo (ejes del cuadrado) ------------------ */
function renderSupermodulo() {
  const cont = $("#supermodulo");
  const g = GAMAS[state.gama];
  const [a, b] = [g.valores[1], g.valores[3]];
  const ejes = [
    { eje: "rombo", label: "Rombo" },
    { eje: "cruz", label: "Cruz" },
    { eje: "diagonales", label: "Diagonales" },
    { eje: "helice", label: "Hélice" },
  ];
  cont.innerHTML = ejes.map(({ eje, label }) => `
    <figure class="pieza pieza--lg">
      ${superModuloSVG({ forma: "escalonado", opts: { pasos: 5 }, colorA: a, colorB: b, size: 168, eje })}
      <figcaption><strong>${label}</strong><span>Eje modular</span></figcaption>
    </figure>`).join("");
}

/* ---------- Selector de gama --------------------------------------------- */
function renderGamaSelector() {
  const cont = $("#gama-selector");
  cont.innerHTML = GAMA_LIST.map(id => {
    const g = GAMAS[id];
    const sw = g.valores.map(c => `<i style="background:${c}"></i>`).join("");
    return `<button class="gama-btn ${id === state.gama ? "is-active" : ""}" data-gama="${id}">
      <div class="gama-sw">${sw}</div>
      <div class="gama-meta"><strong>${g.nombre}</strong><span>${g.suyu}</span></div>
    </button>`;
  }).join("");
  cont.querySelectorAll(".gama-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.gama = btn.dataset.gama;
      renderAll();
    });
  });
}

const state = { gama: "fuego" };

function renderAll() {
  renderGamaSelector();
  renderUnidades();
  renderDualidades();
  renderSupermodulo();
  const g = GAMAS[state.gama];
  $("#gama-glosa").textContent = `${g.nombre} · ${g.suyu} — ${g.glosa}`;
}

renderProporciones();
renderAll();

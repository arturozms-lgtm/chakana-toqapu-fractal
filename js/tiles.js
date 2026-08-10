/*
 * CHAKANA — Motor paramétrico de fichas (SVG)
 * -------------------------------------------
 * Toda ficha vive en un cuadrado unitario de lado U (coordenadas SVG).
 * Las formas se derivan de la lógica del cuadrado y su diagonal:
 *
 *   cuadrado   -> la Unidad (1)
 *   triangulo  -> medio cuadrado por la diagonal (√2)
 *   escalonado -> diagonal ESCALONADA de N pasos (módulo Chankay)
 *   diagonal   -> triángulo + su reflejo (cruz de diagonales)
 *
 * Cada ficha se dibuja con dos regiones de color (a = frente, b = fondo),
 * lo que permite las dualidades claro-oscuro / engamado / contrastado.
 *
 * Las cuatro SIMETRÍAS del Toqapu se aplican como transform SVG:
 *   refleja        -> espejo horizontal
 *   inversa        -> espejo vertical
 *   refleja-inversa-> giro 180°
 *   color-alterno  -> intercambio de a/b (dualidad de color)
 */

export const U = 100; // lado del cuadrado unitario en unidades SVG

// --- Generadores de path (devuelven strings de atributo "d") ------------

// Boundary escalonado (staircase) a lo largo de la diagonal principal,
// de la esquina (0,0) a (U,U), con N escalones.
function staircasePoints(n) {
  const s = U / n;
  const pts = [[0, 0]];
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) {
    x += s; pts.push([x, y]);   // paso horizontal
    y += s; pts.push([x, y]);   // paso vertical
  }
  return pts; // termina en (U,U)
}

function polyD(pts) {
  return "M" + pts.map(p => `${round(p[0])} ${round(p[1])}`).join("L") + "Z";
}
const round = n => Math.round(n * 1000) / 1000;

// --- Definición de las regiones de cada forma ---------------------------
// Cada forma devuelve { a: dPath, b: dPath } (dos regiones complementarias).

export const FORMAS = {
  cuadrado(_) {
    // Unidad plena: región a llena todo, b vacía (se usa para lisos).
    const full = polyD([[0, 0], [U, 0], [U, U], [0, U]]);
    return { a: full, b: null, nombre: "Cuadrado", glosa: "La Unidad (1)" };
  },

  triangulo(_) {
    // Medio cuadrado por la diagonal → √2 (ficha dual: dos mitades).
    const a = polyD([[0, 0], [U, 0], [U, U]]);      // triángulo superior-derecho
    const b = polyD([[0, 0], [U, U], [0, U]]);      // triángulo inferior-izquierdo
    return { a, b, nombre: "Triángulo dual", glosa: "Dos mitades (√2)" };
  },

  medio(_) {
    // Triángulo SOLO: la mitad del cuadrado por su diagonal, un solo color.
    // La otra mitad queda transparente — es la ficha que arma los mandalas.
    const a = polyD([[0, 0], [U, 0], [U, U]]);
    return { a, b: null, solo: true, nombre: "Triángulo", glosa: "½ cuadrado (√2)" };
  },

  // Ficha dibujada por el usuario en el editor: matriz 12×12 (como un textil).
  custom({ cells = [], solo = true } = {}) {
    const G = 12, g = U / G;
    let a = "";
    for (let y = 0; y < G; y++) {
      let x = 0;
      while (x < G) {
        if (cells[y * G + x]) {
          let w = 1;
          while (x + w < G && cells[y * G + x + w]) w++;
          a += `M${round(x * g)} ${round(y * g)}h${round(w * g)}v${round(g)}h${round(-w * g)}Z`;
          x += w;
        } else x++;
      }
    }
    return {
      a: a || null,
      b: solo ? null : polyD([[0, 0], [U, 0], [U, U], [0, U]]),
      solo,
      nombre: "Personal", glosa: "Ficha propia",
    };
  },

  escalonado({ pasos = 5 } = {}) {
    // Módulo Chankay: diagonal escalonada de N pasos.
    const stair = staircasePoints(pasos);
    const a = polyD([...stair, [U, 0]]);            // región superior-derecha
    const b = polyD([...stair, [0, U]]);            // región inferior-izquierda
    return { a, b, nombre: "Escalonado", glosa: `Chankay · ${pasos} pasos` };
  },

  chakana({ hueco = false } = {}) {
    // Cruz Escalonada canónica de Wira Qocha — 20 vértices sobre malla 12×12.
    // Brazos de ancho 4 con un escalón (2×2) en cada hombro.
    const g = U / 12;
    const grid = [
      [4, 0], [8, 0], [8, 2], [10, 2], [10, 4], [12, 4],
      [12, 8], [10, 8], [10, 10], [8, 10], [8, 12], [4, 12],
      [4, 10], [2, 10], [2, 8], [0, 8], [0, 4], [2, 4], [2, 2], [4, 2],
    ];
    const silhouette = grid.map(([x, y]) => [x * g, y * g]);
    const a = polyD(silhouette);
    const b = polyD([[0, 0], [U, 0], [U, U], [0, U]]); // fondo
    // Hueco central opcional (chakana calada).
    const centro = hueco
      ? `<path d="${polyD([[5 * g, 5 * g], [7 * g, 5 * g], [7 * g, 7 * g], [5 * g, 7 * g]])}" fill="var(--hueco,#0C2340)"/>`
      : "";
    return { a, b, nombre: "Chakana", glosa: "Cruz escalonada", extra: centro };
  },
};

// --- Render de una ficha a <svg> string ---------------------------------

export function tileSVG({
  forma = "escalonado",
  opts = {},
  colorA = "#000",
  colorB = "#fff",
  size = 100,
  transform = "",       // "refleja" | "inversa" | "refleja-inversa" | ""
  colorAlterno = false, // intercambia a/b
  borde = false,
  radio = 0,
} = {}) {
  const def = FORMAS[forma](opts);
  let ca = colorA, cb = colorB;
  if (colorAlterno) { ca = colorB; cb = colorA; }

  const tr = transformMatrix(transform);
  const groupOpen = tr ? `<g transform="${tr}">` : "<g>";
  const groupClose = "</g>";

  // fondo b primero, luego a encima
  const rBg = def.b
    ? `<path d="${def.b}" fill="${cb}"/>`
    : "";
  const rFg = def.a
    ? `<path d="${def.a}" fill="${ca}"/>`
    : "";
  // base: solo=true → sin fondo (transparente); sin b → cuadrado lleno con ca
  const base = def.solo
    ? ""
    : def.b === null
      ? `<rect x="0" y="0" width="${U}" height="${U}" fill="${ca}"/>`
      : `<rect x="0" y="0" width="${U}" height="${U}" fill="${cb}"/>`;

  const bordeRect = borde
    ? `<rect x="0.75" y="0.75" width="${U - 1.5}" height="${U - 1.5}" fill="none" stroke="rgba(12,35,64,.35)" stroke-width="1.5" rx="${radio}"/>`
    : "";

  const uid = "c" + Math.random().toString(36).slice(2, 9);
  return `<svg viewBox="0 0 ${U} ${U}" width="${size}" height="${size}" class="ficha" shape-rendering="geometricPrecision" role="img">
  <clipPath id="${uid}"><rect x="0" y="0" width="${U}" height="${U}" rx="${radio}"/></clipPath>
  <g clip-path="url(#${uid})">
    ${base}
    ${groupOpen}${rBg}${rFg}${def.extra || ""}${groupClose}
  </g>
  ${bordeRect}
</svg>`;
}

function transformMatrix(t) {
  switch (t) {
    case "refleja":         return `translate(${U},0) scale(-1,1)`; // espejo H
    case "inversa":         return `translate(0,${U}) scale(1,-1)`; // espejo V
    case "refleja-inversa": return `translate(${U},${U}) scale(-1,-1)`; // 180°
    default: return "";
  }
}

// --- Supermódulo 2×2 (aplica las 4 simetrías a un módulo base) ----------
// Devuelve un <svg> compuesto de 4 fichas: es el "aha" del sistema Toqapu.

export function superModuloSVG({
  forma = "escalonado",
  opts = { pasos: 5 },
  colorA,
  colorB,
  size = 220,
  eje = "rombo",       // cruz | diagonales | rombo | helice
} = {}) {
  // Cada eje define qué transform lleva cada cuadrante para formar el patrón.
  const ejes = {
    // [topLeft, topRight, bottomLeft, bottomRight]
    rombo:      ["refleja-inversa", "inversa", "refleja", ""],
    cruz:       ["", "refleja", "inversa", "refleja-inversa"],
    diagonales: ["", "refleja", "refleja", ""],
    helice:     ["", "refleja-inversa", "refleja-inversa", ""],
  };
  const [tl, tr, bl, br] = ejes[eje] || ejes.rombo;
  const cell = U;
  const one = (t, x, y) => {
    const def = FORMAS[forma](opts);
    const m = transformMatrix(t);
    const inner = `${def.b ? `<path d="${def.b}" fill="${colorB}"/>` : ""}${def.a ? `<path d="${def.a}" fill="${colorA}"/>` : ""}`;
    const bg = `<rect width="${U}" height="${U}" fill="${colorB}"/>`;
    return `<g transform="translate(${x},${y})"><g clip-path="url(#c)">${bg}<g transform="${m}">${inner}</g></g></g>`;
  };
  return `<svg viewBox="0 0 ${2 * cell} ${2 * cell}" width="${size}" height="${size}" class="supermodulo" shape-rendering="geometricPrecision">
  <clipPath id="c"><rect width="${U}" height="${U}"/></clipPath>
  ${one(tl, 0, 0)}${one(tr, cell, 0)}${one(bl, 0, cell)}${one(br, cell, cell)}
</svg>`;
}

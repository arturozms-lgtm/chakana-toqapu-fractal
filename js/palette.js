/*
 * CHAKANA — Sistema de color andino
 * ----------------------------------
 * La paleta NO es decorativa: encarna la lógica Yanantin (complementariedad)
 * y Q'isa (gradiente lumínico) del Toqapu Qellqa.
 *
 * Cada gama tiene 4 valores ordenados de OSCURO (urin, adentro/tierra) a
 * CLARO (hanan, arriba/luz). El juego empareja fichas por dualidad:
 *   - claro-oscuro : dos valores extremos de una MISMA gama
 *   - engamado     : dos valores contiguos de una MISMA gama (analogía)
 *   - contrastado  : valores de gamas OPUESTAS (fuego↔agua, sol↔tierra)
 *
 * Los cuatro juegos corresponden a las cuatro regiones del Tawantinsuyu.
 */

export const FONDO = {
  hanan: "#0C2340",   // azul profundo del Cuaderno de Toqapus (cielo nocturno / Hanan Pacha)
  kay:   "#12385F",   // azul medio (Kay Pacha)
  panel: "#0A1C33",   // panel más oscuro
  linea: "#1E4A73",   // líneas / bordes tenues
  crema: "#F3E9D2",   // texto cálido (hueso / algodón)
  cremaTenue: "#C9BCA0",
};

// Cuatro gamas = cuatro suyus. Cada una de OSCURO -> CLARO (4 valores).
export const GAMAS = {
  fuego: {
    id: "fuego",
    nombre: "Fuego",
    suyu: "Antisuyu",
    glosa: "Rojo · Naranja — energía, sol poniente",
    valores: ["#8E2A1E", "#C0392B", "#E8801E", "#F6C87A"],
    // oscuro    rojo       naranja    crema-naranja
  },
  sol: {
    id: "sol",
    nombre: "Sol",
    suyu: "Chinchaysuyu",
    glosa: "Dorado · Ocre — maíz, luz del día",
    valores: ["#7A5410", "#B8860B", "#E3B23C", "#F4DE93"],
  },
  tierra: {
    id: "tierra",
    nombre: "Tierra",
    suyu: "Qollasuyu",
    glosa: "Verde — Pachamama, cultivo",
    valores: ["#1C4D38", "#2E7D5B", "#57A773", "#A9D6A0"],
  },
  agua: {
    id: "agua",
    nombre: "Agua",
    suyu: "Kuntisuyu",
    glosa: "Azul · Celeste — mar, cielo, lluvia",
    valores: ["#0F3B54", "#1B6B8C", "#3B9BC4", "#9FD8ED"],
  },
};

export const GAMA_LIST = ["fuego", "sol", "tierra", "agua"];

// Índices semánticos dentro de los 4 valores de una gama.
export const VALOR = { oscuro: 0, medio: 1, claro: 2, luz: 3 };

// Pares contrastados (Yanantin entre gamas opuestas).
export const CONTRASTES = [
  ["fuego", "agua"],   // fuego / agua
  ["sol", "tierra"],   // sol / tierra
];

// Devuelve [colorA, colorB] para una dualidad dada dentro/entre gamas.
export function dualidad(tipo, gamaId, gamaId2 = null) {
  const g = GAMAS[gamaId];
  if (tipo === "claro-oscuro") return [g.valores[0], g.valores[3]];
  if (tipo === "engamado")     return [g.valores[1], g.valores[2]];
  if (tipo === "contrastado") {
    const otra = gamaId2 || CONTRASTES.find(p => p.includes(gamaId))?.find(x => x !== gamaId);
    return [g.valores[1], GAMAS[otra].valores[1]];
  }
  return [g.valores[0], g.valores[3]];
}

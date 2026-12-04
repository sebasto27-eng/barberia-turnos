// Vocabulario por rubro: la misma app sirve para barberías, peluquerías, uñas, estética, masajes, etc.
window.RUBROS = {
  barberia:   { nombre: "Barbería",           lugar: "barbería",           pro: "barbero",      pros: "barberos",      que: "¿Qué te hacés?" },
  peluqueria: { nombre: "Peluquería",         lugar: "peluquería",         pro: "estilista",    pros: "estilistas",    que: "¿Qué te hacés?" },
  unas:       { nombre: "Uñas / manicura",    lugar: "salón",              pro: "manicurista",  pros: "manicuristas",  que: "¿Qué te hacés?" },
  estetica:   { nombre: "Estética",           lugar: "centro de estética", pro: "profesional",  pros: "profesionales", que: "¿Qué tratamiento querés?" },
  masajes:    { nombre: "Masajes",            lugar: "espacio",            pro: "masajista",    pros: "masajistas",    que: "¿Qué masaje querés?" },
  otro:       { nombre: "Otro rubro",         lugar: "local",              pro: "profesional",  pros: "profesionales", que: "¿Qué servicio querés?" },
};
window.voc = kind => window.RUBROS[kind] || window.RUBROS.barberia;
window.capi = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// Colores de la página de cada local (paletas probadas para que el texto se lea bien)
// hero = fondo de arriba, accent = selección (día, horario, opción), cta = botones
window.TEMAS = {
  azul:     { nombre: "Azul clásico",   hero: "#1f3a68", accent: "#1f3a68", soft: "#eef2f9", cta: "#b3262e" },
  negro:    { nombre: "Negro y dorado", hero: "#161616", accent: "#2a2a2a", soft: "#f4efe4", cta: "#94681f" },
  bordo:    { nombre: "Bordó",          hero: "#5c1520", accent: "#7a1f2b", soft: "#f8ecee", cta: "#a32a3a" },
  rosa:     { nombre: "Rosa",           hero: "#8f2d5a", accent: "#a83a6c", soft: "#fbeef4", cta: "#c2417b" },
  lila:     { nombre: "Lila",           hero: "#3f2a7a", accent: "#5b3fa8", soft: "#f1edfb", cta: "#7350cc" },
  verde:    { nombre: "Verde",          hero: "#164d39", accent: "#1f6b4f", soft: "#e9f5ef", cta: "#1d7f57" },
  turquesa: { nombre: "Turquesa",       hero: "#0b525a", accent: "#0f6e78", soft: "#e6f5f6", cta: "#b8551c" },
  coral:    { nombre: "Coral",          hero: "#8f3a20", accent: "#b04a28", soft: "#fdf0eb", cta: "#c2502e" },
};
function mix(hex, w, k) { // mezcla un color con blanco (w="#fff") o negro, k = 0..1
  const a = parseInt(hex.slice(1), 16), b = parseInt(w.slice(1), 16);
  const c = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return "#" + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1);
}
window.aplicarTema = key => {
  const t = TEMAS[key]; const r = document.documentElement.style;
  if (!t || key === "azul") { ["--hero", "--cta", "--accent", "--accent-soft", "--on-accent"].forEach(v => r.removeProperty(v)); return; }
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  r.setProperty("--hero", t.hero); r.setProperty("--cta", t.cta);
  r.setProperty("--accent", dark ? mix(t.accent, "#ffffff", .45) : t.accent);
  r.setProperty("--accent-soft", dark ? mix(t.accent, "#000000", .7) : t.soft);
  r.setProperty("--on-accent", dark ? "#0f1420" : mix(t.accent, "#ffffff", .8));
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t.hero;
};

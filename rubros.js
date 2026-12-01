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

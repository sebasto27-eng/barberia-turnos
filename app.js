const { SUPABASE_URL, SUPABASE_KEY } = window.APP_CONFIG;
const H = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" };

async function api(path, opts = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  const body = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(body?.message || r.statusText), { body });
  return body;
}
const rpc = (fn, args) => api(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const WD = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const WDL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const toDate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const money = n => "$" + Number(n).toLocaleString("es-AR");
const cap = s => s[0].toUpperCase() + s.slice(1);
const longDate = s => { const d = toDate(s); return `${cap(WDL[d.getDay()])} ${d.getDate()} de ${MO[d.getMonth()]}`; };

const state = { settings: null, services: [], barbers: [], days: [], service: null, barber: null, date: null, time: null, taken: new Set(), off: [], loaded: false, busy: false, step: 0 };
const slotKey = (barber, date, time) => `${barber}|${date}|${time}`;
const barberOf = id => state.barbers.find(b => b.id === id);
const serviceOf = id => state.services.find(s => s.id === id);
const screens = [...document.querySelectorAll(".screen")];

/* ---------- Navegación ---------- */
function go(step) {
  state.step = step;
  screens.forEach(s => {
    const on = Number(s.dataset.step) === step;
    s.hidden = !on;
    s.classList.toggle("enter", on);
    s.querySelectorAll(".bar span").forEach((b, i) => b.classList.toggle("on", i < step));
  });
  render();
  window.scrollTo(0, 0);
  const h = screens[step]?.querySelector("h2, h1");
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const canNext = () => [true, !!state.service, !!state.barber, !!state.time, false][state.step];
document.querySelectorAll("[data-next]").forEach(b => b.addEventListener("click", () => { if (canNext()) go(state.step + 1); }));
document.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => go(state.step - 1)));

/* ---------- Disponibilidad ---------- */
/* Descanso diario y días libres (si la base todavía no los tiene, no afectan) */
function inBreak(m) { const s = state.settings; return s.break_start_min != null && s.break_end_min != null && m < s.break_end_min && m + s.step_min > s.break_start_min; }
const offOn = (date, barber) => state.off.some(o => date >= o.date_from && date <= o.date_to && (barber === undefined ? !o.barber_id : (!o.barber_id || o.barber_id === barber)));
const shopClosed = d => !state.settings.open_days.includes(d.getDay()) || offOn(ymd(d));
function slotTimes() { const s = state.settings, out = []; for (let m = s.start_min; m < s.end_min; m += s.step_min) if (!inBreak(m)) out.push(m); return out; }
function isFree(barber, date, m) {
  if (offOn(date, barber)) return false;
  const now = new Date();
  if (date === ymd(now) && m <= now.getHours() * 60 + now.getMinutes()) return false;
  return !state.taken.has(slotKey(barber, date, hm(m)));
}
function nextFree(barber) {
  if (!state.loaded) return "";
  for (const d of state.days) {
    if (!state.settings.open_days.includes(d.getDay())) continue;
    const id = ymd(d);
    for (const m of slotTimes()) if (isFree(barber, id, m)) {
      const today = ymd(new Date()), tomorrow = ymd(new Date(Date.now() + 864e5));
      const day = id === today ? "hoy" : id === tomorrow ? "mañana" : `${WD[d.getDay()].toLowerCase()} ${d.getDate()}`;
      return `Próximo libre: ${day} ${hm(m)}`;
    }
  }
  return "Sin horarios libres en los próximos días";
}

/* ---------- Render ---------- */
function optionButton({ checked, title, detail, price, avatar, alt, onPick }) {
  const b = el("button", "opt"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", checked);
  if (avatar) b.append(el("span", "avatar" + (alt ? " alt" : ""), avatar));
  const t = el("span", "txt"); t.append(el("b", null, title)); if (detail) t.append(el("small", null, detail)); b.append(t);
  if (price) b.append(el("span", "price", price));
  b.append(el("span", "radio"));
  b.addEventListener("click", onPick);
  return b;
}

function renderServices() {
  const box = $("services"); box.replaceChildren();
  state.services.forEach(s => box.append(optionButton({
    checked: state.service === s.id, title: s.name, detail: `${state.settings.step_min} min`, price: money(s.price),
    onPick: () => { state.service = s.id; render(); },
  })));
}
function renderBarbers() {
  const box = $("barbers"); box.replaceChildren();
  state.barbers.forEach((b, i) => box.append(optionButton({
    checked: state.barber === b.id, title: b.name, detail: nextFree(b.id), avatar: b.name[0].toUpperCase(), alt: i % 2 === 1,
    onPick: () => { if (state.barber !== b.id) state.time = null; state.barber = b.id; render(); },
  })));
  const s = serviceOf(state.service); $("leadBarber").textContent = s ? `${s.name} · ${money(s.price)}` : "";
}
function renderDays() {
  const box = $("days"); box.replaceChildren();
  state.days.forEach(d => {
    const id = ymd(d);
    const b = el("button", "day"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", state.date === id);
    b.disabled = shopClosed(d);
    b.setAttribute("aria-label", longDate(id) + (b.disabled ? " (cerrado)" : ""));
    b.append(el("small", null, WD[d.getDay()]), el("b", null, d.getDate()), el("small", null, MO[d.getMonth()]));
    b.addEventListener("click", () => { state.date = id; state.time = null; render(); });
    box.append(b);
  });
}
function renderSlots() {
  const box = $("slots"); box.replaceChildren();
  const groups = [["Mañana", m => m < 14 * 60], ["Tarde", m => m >= 14 * 60]];
  let free = 0;
  for (const [label, test] of groups) {
    const times = slotTimes().filter(test); if (!times.length) continue;
    box.append(el("p", "label", label));
    const grid = el("div", "slots"); grid.setAttribute("role", "radiogroup"); grid.setAttribute("aria-label", `Horarios de la ${label.toLowerCase()}`);
    times.forEach(m => {
      const t = hm(m), ok = isFree(state.barber, state.date, m);
      if (ok) free++; else if (state.time === t) state.time = null;
      const b = el("button", "slot", t); b.type = "button"; b.disabled = !ok; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", state.time === t); b.title = ok ? "Libre" : "Ocupado";
      b.addEventListener("click", () => { state.time = t; render(); });
      grid.append(b);
    });
    box.append(grid);
  }
  const bName = barberOf(state.barber)?.name || "";
  const away = state.barber && offOn(state.date, state.barber);
  if (away) box.replaceChildren();
  $("slotsNote").textContent = !state.loaded ? "Cargando disponibilidad…" : away ? `${bName} no atiende este día. Elegí otro día.` : free ? `${free} horarios libres con ${bName} este día.` : "No quedan horarios libres este día. Probá otro día.";
  const s = serviceOf(state.service); $("leadWhen").textContent = s && bName ? `${s.name} con ${bName}` : "";
}
function renderSummary() {
  const s = serviceOf(state.service), b = barberOf(state.barber), box = $("summary");
  box.replaceChildren();
  if (s && b && state.time) {
    [["Servicio", s.name], ["Barbero", b.name], ["Día", `${longDate(state.date)}, ${state.time}`]].forEach(([k, v]) => box.append(el("dt", null, k), el("dd", null, v)));
    box.append(el("dt", "tot", "Total"), el("dd", "tot", money(s.price)));
  }
  $("confirm").disabled = !(state.time && $("name").value.trim().length >= 2 && $("phone").value.trim().length >= 6 && !state.busy);
  $("confirm").textContent = state.busy ? "Reservando…" : "Confirmar turno";
}
function render() {
  if (!state.settings) return;
  const sc = screens[state.step];
  if (state.step === 1) renderServices();
  if (state.step === 2) renderBarbers();
  if (state.step === 3) { renderDays(); renderSlots(); }
  if (state.step === 4) renderSummary();
  sc?.querySelectorAll("[data-next]").forEach(b => b.disabled = !canNext());
}

/* ---------- Datos ---------- */
async function loadOff() {
  try { return await rpc("shop_time_off", { p_shop: state.settings.id, p_from: ymd(new Date()) }) || []; } catch { return []; }
}
async function loadTaken() {
  try {
    const rows = await rpc("shop_taken_slots", { p_shop: state.settings.id, p_from: ymd(new Date()) });
    state.taken = new Set(rows.map(r => slotKey(r.barber_id, r.date, r.time.slice(0, 5))));
    state.off = await loadOff();
    state.loaded = true;
    render();
  } catch {
    $("slotsNote").textContent = "No se pudo cargar la disponibilidad. Revisá tu conexión.";
  }
}

const ERRORS = {
  ocupado: "Ese horario se acaba de ocupar. Volvé atrás y elegí otro.",
  dia_cerrado: "Ese día la barbería está cerrada.",
  horario_invalido: "Ese horario no está disponible.",
  horario_descanso: "Ese horario es el descanso de la barbería. Elegí otro.",
  dia_libre: "Ese día no se atiende. Volvé atrás y elegí otro.",
  fecha_invalida: "Ese horario ya pasó. Volvé atrás y elegí otro.",
  barbero_invalido: "Ese barbero ya no está disponible.",
  servicio_invalido: "Ese servicio ya no está disponible.",
};

async function book(e) {
  e.preventDefault();
  if ($("confirm").disabled) return;
  const msg = $("msg"); msg.textContent = ""; msg.className = "msg";
  state.busy = true; renderSummary();
  const name = $("name").value.trim(), phone = $("phone").value.trim();
  const { barber, service, date, time } = state;
  try {
    await rpc("book_slot", { p_barber: barber, p_service: service, p_date: date, p_time: time, p_name: name, p_phone: phone });
    try { localStorage.setItem("barberia-datos", JSON.stringify({ name, phone })); } catch {}
    showDone({ barber: barberOf(barber), service: serviceOf(service), date, time, name, phone });
    loadTaken();
  } catch (err) {
    const code = Object.keys(ERRORS).find(k => (err.message || "").includes(k));
    msg.textContent = code ? ERRORS[code] : "No se pudo guardar el turno. Probá de nuevo en un momento.";
    msg.className = "msg err";
    if (["ocupado", "fecha_invalida", "dia_libre", "horario_descanso"].includes(code)) { state.time = null; loadTaken(); }
  } finally {
    state.busy = false; renderSummary();
  }
}

function showDone({ barber, service, date, time, name, phone }) {
  const when = `${longDate(date).toLowerCase()} a las ${time}`;
  const text = `Hola ${barber.name}! Soy ${name}. Reservé un turno por la web:\n` +
    `• Servicio: ${service.name} (${money(service.price)})\n` +
    `• Día: ${when}\n` +
    `• Mi teléfono: ${phone}\n` +
    `¿Me lo confirmás?`;
  $("doneText").textContent = `${service.name} con ${barber.name} · ${longDate(date)} a las ${time}`;
  $("doneHint").textContent = `Último paso: avisale a ${barber.name} por WhatsApp para que te confirme. El mensaje ya está escrito.`;
  $("waLink").href = `https://wa.me/${barber.whatsapp}?text=${encodeURIComponent(text)}`;
  $("waLink").textContent = `Enviar a ${barber.name} por WhatsApp`;
  $("waNumber").textContent = "+" + barber.whatsapp;
  state.time = null;
  go(5);
}

function notFound() {
  $("shopName").textContent = "Barbería no encontrada";
  document.title = "Barbería no encontrada";
  $("hours").textContent = "—"; $("stepInfo").textContent = "—";
  const e = $("loadError"); e.hidden = false;
  e.textContent = "No encontramos ninguna barbería con esta dirección. Revisá el link que te pasaron.";
}

async function init() {
  try {
    const slug = decodeURIComponent(location.pathname.split("/")[1] || "").toLowerCase();
    const shops = await api(`shops?select=*&active=is.true&${slug ? "slug=eq." + encodeURIComponent(slug) : "is_default=is.true"}`);
    if (!shops.length) { notFound(); return; }
    const shop = shops[0];
    const [services, barbers] = await Promise.all([
      api(`services?select=id,name,price&shop_id=eq.${shop.id}&active=is.true&order=sort`),
      api(`barbers?select=id,name,whatsapp&shop_id=eq.${shop.id}&active=is.true&order=sort`),
    ]);
    state.settings = shop; state.services = services; state.barbers = barbers;
  } catch {
    $("hours").textContent = "—";
    const e = $("loadError"); e.hidden = false;
    e.textContent = "No se pudo conectar con la agenda. Recargá la página en un momento.";
    return;
  }
  const s = state.settings;
  $("shopName").textContent = s.name; document.title = `Turnos · ${s.name}`;
  if (s.logo_url) { const lg = $("shopLogo"); lg.src = s.logo_url; lg.alt = `Logo de ${s.name}`; lg.hidden = false; }
  if (!state.services.length || !state.barbers.length) {
    const e = $("loadError"); e.hidden = false;
    e.textContent = "Esta barbería todavía no cargó sus servicios o barberos. Volvé a intentar más tarde.";
  }
  const od = [...s.open_days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  $("hours").textContent = `${cap(WDL[od[0]])} a ${WDL[od[od.length - 1]]} · ${hm(s.start_min)} a ${hm(s.end_min)}` + (s.break_start_min != null ? ` (descanso ${hm(s.break_start_min)} a ${hm(s.break_end_min)})` : "");
  state.off = await loadOff();
  $("stepInfo").textContent = `De ${s.step_min} minutos, con confirmación por WhatsApp`;
  for (let i = 0; i < s.days_ahead; i++) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); state.days.push(d); }
  state.date = ymd(state.days.find(d => !shopClosed(d)) || state.days[0]);
  if (state.services.length === 1) state.service = state.services[0].id;
  $("start").disabled = !state.services.length || !state.barbers.length;
  render();
  loadTaken();
  setInterval(loadTaken, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loadTaken(); });
}

$("start").addEventListener("click", () => go(1));
$("form").addEventListener("submit", book);
["name", "phone"].forEach(i => $(i).addEventListener("input", renderSummary));
$("again").addEventListener("click", () => { state.service = null; state.barber = null; state.time = null; $("msg").textContent = ""; go(1); });
try { const d = JSON.parse(localStorage.getItem("barberia-datos") || "null"); if (d) { $("name").value = d.name || ""; $("phone").value = d.phone || ""; } } catch {}
init();

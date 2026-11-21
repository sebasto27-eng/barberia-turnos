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
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const WD = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const WDL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const toDate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fmtDate = s => { const d = toDate(s); return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`; };
const money = n => "$" + Number(n).toLocaleString("es-AR");

const state = { settings: null, services: [], barbers: [], days: [], service: null, barber: null, date: null, time: null, taken: new Set(), loaded: false, busy: false };

const slotKey = (barber, date, time) => `${barber}|${date}|${time}`;
const barberOf = id => state.barbers.find(b => b.id === id);
const serviceOf = id => state.services.find(s => s.id === id);

function chips(el, items, key, sub) {
  el.innerHTML = "";
  items.forEach(it => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", state[key] === it.id);
    const t = document.createElement("span"); t.textContent = it.name; b.append(t);
    if (sub) { const s = document.createElement("small"); s.textContent = sub(it); b.append(s); }
    b.onclick = () => { state[key] = it.id; if (key === "barber") state.time = null; render(); };
    el.append(b);
  });
}

function renderDays() {
  const el = $("days"); el.innerHTML = "";
  state.days.forEach(d => {
    const id = ymd(d);
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip day";
    b.setAttribute("aria-pressed", state.date === id);
    b.disabled = !state.settings.open_days.includes(d.getDay());
    b.innerHTML = `<small>${WD[d.getDay()]}</small><b>${d.getDate()}</b><small>${MO[d.getMonth()]}</small>`;
    b.setAttribute("aria-label", fmtDate(id));
    b.onclick = () => { state.date = id; state.time = null; render(); };
    el.append(b);
  });
}

function renderSlots() {
  const el = $("slots"); el.innerHTML = "";
  const s = state.settings;
  const now = new Date(); const today = ymd(now); const nowM = now.getHours() * 60 + now.getMinutes();
  let free = 0;
  for (let m = s.start_min; m < s.end_min; m += s.step_min) {
    const t = hm(m);
    const b = document.createElement("button");
    b.type = "button"; b.className = "slot"; b.textContent = t;
    const taken = state.taken.has(slotKey(state.barber, state.date, t));
    const past = state.date === today && m <= nowM;
    b.disabled = taken || past;
    if (!b.disabled) free++;
    if (b.disabled && state.time === t) state.time = null;
    b.setAttribute("aria-pressed", state.time === t);
    b.title = taken ? "Ocupado" : past ? "Ya pasó" : "Libre";
    b.onclick = () => { state.time = t; render(); };
    el.append(b);
  }
  if (state.loaded) {
    $("slotsNote").textContent = free
      ? `${free} horarios libres con ${barberOf(state.barber)?.name}.`
      : "No quedan horarios libres este día. Probá otro día u otro barbero.";
  }
}

function renderSummary() {
  const s = serviceOf(state.service), b = barberOf(state.barber);
  $("summary").innerHTML = "";
  if (state.time && s && b) {
    const strong = t => { const x = document.createElement("strong"); x.textContent = t; return x; };
    $("summary").append(strong(s.name), " con ", strong(b.name), " · ", strong(`${fmtDate(state.date)}, ${state.time}`), " · " + money(s.price));
  } else $("summary").textContent = "Elegí un horario para ver el resumen.";
  $("confirm").disabled = !(state.time && $("name").value.trim().length >= 2 && $("phone").value.trim().length >= 6 && !state.busy);
}

function render() {
  if (!state.settings) return;
  chips($("services"), state.services, "service", s => money(s.price));
  chips($("barbers"), state.barbers, "barber");
  renderDays(); renderSlots(); renderSummary();
}

function setMsg(t, cls) { const m = $("msg"); m.textContent = t; m.className = "msg " + (cls || ""); }

async function loadTaken() {
  try {
    const rows = await rpc("taken_slots", { p_from: ymd(new Date()) });
    state.taken = new Set(rows.map(r => slotKey(r.barber_id, r.date, r.time.slice(0, 5))));
    state.loaded = true;
    renderSlots(); renderSummary();
  } catch {
    $("slotsNote").textContent = "No se pudo cargar la disponibilidad. Revisá tu conexión.";
  }
}

const ERRORS = {
  ocupado: "Ese horario se acaba de ocupar. Elegí otro.",
  dia_cerrado: "Ese día la barbería está cerrada.",
  horario_invalido: "Ese horario no está disponible.",
  fecha_invalida: "Ese horario ya pasó o está demasiado lejos. Elegí otro.",
  barbero_invalido: "Ese barbero ya no está disponible.",
  servicio_invalido: "Ese servicio ya no está disponible.",
};

async function book(e) {
  e.preventDefault();
  if ($("confirm").disabled) return;
  state.busy = true; renderSummary(); setMsg("Reservando…");
  const name = $("name").value.trim(), phone = $("phone").value.trim();
  const { barber, service, date, time } = state;
  try {
    await rpc("book_slot", { p_barber: barber, p_service: service, p_date: date, p_time: time, p_name: name, p_phone: phone });
    try { localStorage.setItem("barberia-datos", JSON.stringify({ name, phone })); } catch {}
    showDone({ barber: barberOf(barber), service: serviceOf(service), date, time, name, phone });
    loadTaken();
  } catch (err) {
    const code = Object.keys(ERRORS).find(k => (err.message || "").includes(k));
    setMsg(code ? ERRORS[code] : "No se pudo guardar el turno. Probá de nuevo en un momento.", "err");
    if (code === "ocupado") { state.time = null; loadTaken(); }
  } finally {
    state.busy = false; renderSummary();
  }
}

function showDone({ barber, service, date, time, name, phone }) {
  const d = toDate(date);
  const when = `${WDL[d.getDay()]} ${d.getDate()} de ${MO[d.getMonth()]} a las ${time}`;
  const text = `Hola ${barber.name}! Soy ${name}. Reservé un turno por la web:\n` +
    `• Servicio: ${service.name} (${money(service.price)})\n` +
    `• Día: ${when}\n` +
    `• Mi teléfono: ${phone}\n` +
    `¿Me lo confirmás?`;
  $("doneText").textContent = `${service.name} con ${barber.name}, ${when}.`;
  $("waLink").href = `https://wa.me/${barber.whatsapp}?text=${encodeURIComponent(text)}`;
  $("waNumber").textContent = "+" + barber.whatsapp;
  $("bookingFlow").hidden = true; $("done").hidden = false; setMsg("");
  state.time = null;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function init() {
  try {
    const [settings, services, barbers] = await Promise.all([
      api("settings?select=*&id=eq.1"),
      api("services?select=id,name,price&order=sort"),
      api("barbers?select=id,name,whatsapp&order=sort"),
    ]);
    state.settings = settings[0]; state.services = services; state.barbers = barbers;
  } catch {
    $("hours").textContent = "No se pudo conectar. Recargá la página en un momento.";
    $("slotsNote").textContent = "";
    return;
  }
  const s = state.settings;
  if (s.shop_name) { $("shopName").textContent = `Turnos · ${s.shop_name}`; document.title = `Turnos · ${s.shop_name}`; }
  const od = [...s.open_days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  $("hours").textContent = `${WDL[od[0]][0].toUpperCase() + WDL[od[0]].slice(1)} a ${WDL[od[od.length - 1]]} · ${hm(s.start_min)} a ${hm(s.end_min)} · turnos de ${s.step_min} min`;
  for (let i = 0; i < s.days_ahead; i++) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); state.days.push(d); }
  state.date = ymd(state.days.find(d => s.open_days.includes(d.getDay())) || state.days[0]);
  state.service = state.services[0]?.id; state.barber = state.barbers[0]?.id;
  render();
  loadTaken();
  setInterval(loadTaken, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loadTaken(); });
}

$("form").addEventListener("submit", book);
["name", "phone"].forEach(i => $(i).addEventListener("input", renderSummary));
$("again").addEventListener("click", () => { $("done").hidden = true; $("bookingFlow").hidden = false; render(); });
try { const d = JSON.parse(localStorage.getItem("barberia-datos") || "null"); if (d) { $("name").value = d.name || ""; $("phone").value = d.phone || ""; } } catch {}
init();

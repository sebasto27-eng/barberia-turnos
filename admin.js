const { SUPABASE_URL, SUPABASE_KEY } = window.APP_CONFIG;
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pad = n => String(n).padStart(2, "0");
const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WDL = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const money = n => "$" + Number(n).toLocaleString("es-AR");

/* ---------- Sesión ---------- */
const KEY = "barberia-admin-session";
let session = null;
try { session = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch {}
const saveSession = s => { session = s; try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch {} };

async function auth(grant, body) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
    method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || j.message || "Error"), { code: j.error_code || j.error });
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in - 60) * 1000, email: j.user?.email };
}
async function token() {
  if (!session) throw new Error("sin_sesion");
  if (Date.now() > session.expires_at) {
    try { saveSession(await auth("refresh_token", { refresh_token: session.refresh_token })); }
    catch { saveSession(null); showLogin("Tu sesión venció. Volvé a entrar."); throw new Error("sin_sesion"); }
  }
  return session.access_token;
}
async function api(path, opts = {}) {
  const t = await token();
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts, headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${t}`, "Content-Type": "application/json", Prefer: "return=representation", ...(opts.headers || {}) },
  });
  const body = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(body?.message || r.statusText), { body, status: r.status });
  return body;
}

/* ---------- UI general ---------- */
let toastTimer;
function toast(text, err) {
  const t = $("toast"); t.textContent = text; t.className = "toast" + (err ? " err" : ""); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 3200);
}
function friendly(e) {
  const m = e.message || "";
  if (m.includes("barbers_whatsapp_digits")) return "El WhatsApp no es válido. Revisá el número.";
  if (m.includes("name_len")) return "Falta el nombre.";
  if (m.includes("services_price_pos")) return "El precio no puede ser negativo.";
  if (m.includes("settings_hours")) return "Revisá los horarios: el cierre tiene que ser después de la apertura.";
  if (m.includes("foreign key")) return "No se puede borrar porque tiene turnos cargados. Desactivalo en su lugar.";
  if (e.status === 401 || e.status === 403 || m.includes("row-level security")) return "Tu usuario no tiene permiso para hacer cambios.";
  return "No se pudo guardar. Probá de nuevo.";
}
function showLogin(msg) {
  $("panel").hidden = true; $("login").hidden = false;
  const m = $("loginMsg"); m.textContent = msg || ""; m.className = "msg" + (msg ? " err" : "");
}

/* Normaliza un número argentino al formato de WhatsApp: 54 9 + característica + número */
function waNormalize(raw) {
  let d = (raw || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("54")) { d = d.slice(2); if (d.startsWith("9")) d = d.slice(1); }
  // quita el 15 después de la característica (ej. 3465 15 430854)
  const m = d.match(/^(\d{2,4})15(\d{6,8})$/); if (m && (m[1] + m[2]).length === 10) d = m[1] + m[2];
  return d.length === 10 ? "549" + d : null;
}
const waPretty = n => n ? `+54 9 ${n.slice(3, n.length - 6)} ${n.slice(-6)}` : "";
const waLocal = n => n && n.startsWith("549") ? n.slice(3) : n;

/* ---------- Pestañas ---------- */
const loaders = { turnos: loadBookings, barberos: loadBarbers, servicios: loadServices, horarios: loadSettings, cuenta: () => { $("whoami").textContent = session?.email ? `Entraste como ${session.email}.` : ""; } };
function openTab(name) {
  document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === name));
  document.querySelectorAll("[role=tabpanel]").forEach(p => p.hidden = p.id !== "tab-" + name);
  loaders[name]();
}
document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => openTab(b.dataset.tab)));

/* ---------- Turnos ---------- */
let barbersCache = [], servicesCache = [];
async function loadBookings() {
  const box = $("bookings"); box.replaceChildren(el("p", "empty", "Cargando…"));
  try {
    [barbersCache, servicesCache] = await Promise.all([api("barbers?select=id,name&order=sort"), api("services?select=id,name&order=sort")]);
    const rows = await api(`bookings?select=id,barber_id,service_id,date,time,customer_name,customer_phone&status=neq.cancelado&date=gte.${ymd(new Date())}&order=date,time`);
    box.replaceChildren();
    if (!rows.length) { box.append(el("p", "empty", "No hay turnos reservados.")); return; }
    let cur = null;
    for (const r of rows) {
      if (r.date !== cur) { cur = r.date; const [y, mo, d] = r.date.split("-").map(Number); const dt = new Date(y, mo - 1, d); box.append(el("p", "day-h", `${WDL[dt.getDay()]} ${d} de ${MO[mo - 1]}`)); }
      const it = el("div", "item booking");
      const who = el("div", "who");
      who.append(el("b", null, r.customer_name), el("small", null, `${servicesCache.find(s => s.id === r.service_id)?.name || ""} · ${barbersCache.find(b => b.id === r.barber_id)?.name || ""} · ${r.customer_phone}`));
      const cancel = el("button", "btn danger", "Cancelar"); cancel.type = "button";
      cancel.addEventListener("click", async () => {
        if (!cancel.dataset.armed) { cancel.dataset.armed = "1"; cancel.textContent = "¿Seguro?"; setTimeout(() => { delete cancel.dataset.armed; cancel.textContent = "Cancelar"; }, 4000); return; }
        cancel.disabled = true;
        try { await api(`bookings?id=eq.${r.id}`, { method: "PATCH", body: JSON.stringify({ status: "cancelado" }) }); toast("Turno cancelado. El horario quedó libre."); loadBookings(); }
        catch (e) { toast(friendly(e), true); cancel.disabled = false; }
      });
      it.append(el("span", "when", r.time.slice(0, 5)), who, cancel);
      box.append(it);
    }
  } catch (e) { if (e.message !== "sin_sesion") box.replaceChildren(el("p", "empty", "No se pudieron cargar los turnos.")); }
}

/* ---------- Barberos ---------- */
function field(label, input) { const l = el("label", "field"); l.append(el("span", null, label), input); return l; }
function input(value, attrs = {}) { const i = el("input"); i.value = value ?? ""; Object.assign(i, attrs); return i; }

function barberItem(b) {
  const isNew = !b.id;
  const it = el("div", "item" + (b.active === false ? " off" : ""));
  const name = input(b.name, { maxLength: 40, placeholder: "Nombre", autocomplete: "off" });
  const wa = input(waLocal(b.whatsapp), { type: "tel", inputMode: "tel", placeholder: "Ej: 3465 430854", autocomplete: "off" });
  const prev = el("span", "preview");
  const upd = () => { const n = waNormalize(wa.value); prev.textContent = !wa.value ? "" : n ? `WhatsApp: ${waPretty(n)}` : "Número incompleto: poné característica y número (10 dígitos)"; prev.classList.toggle("bad", !!wa.value && !n); };
  wa.addEventListener("input", upd); upd();
  const waWrap = field("WhatsApp", wa); waWrap.append(prev);
  const grid = el("div", "grid"); grid.append(field("Nombre", name), waWrap);
  const active = el("label", "switch"); const chk = input(null, { type: "checkbox" }); chk.checked = b.active !== false; active.append(chk, document.createTextNode("Visible en la app"));
  const save = el("button", "btn primary", isNew ? "Agregar" : "Guardar"); save.type = "button";
  const del = el("button", "btn danger", isNew ? "Descartar" : "Borrar"); del.type = "button";
  const btns = el("div"); btns.style.display = "flex"; btns.style.gap = "8px"; btns.append(del, save);
  const actions = el("div", "actions"); actions.append(active, btns);
  it.append(grid, actions);

  save.addEventListener("click", async () => {
    const n = waNormalize(wa.value);
    if (!name.value.trim()) return toast("Falta el nombre.", true);
    if (!n) return toast("Revisá el WhatsApp: tiene que tener característica y número.", true);
    save.disabled = true;
    const body = { name: name.value.trim(), whatsapp: n, active: chk.checked };
    try {
      if (isNew) await api("barbers", { method: "POST", body: JSON.stringify({ ...body, sort: (barbersCache.length ? Math.max(...barbersCache.map(x => x.sort || 0)) : 0) + 1 }) });
      else await api(`barbers?id=eq.${b.id}`, { method: "PATCH", body: JSON.stringify(body) });
      toast(isNew ? `${body.name} agregado.` : "Cambios guardados."); loadBarbers();
    } catch (e) { toast(friendly(e), true); save.disabled = false; }
  });
  del.addEventListener("click", async () => {
    if (isNew) { it.remove(); return; }
    if (!del.dataset.armed) { del.dataset.armed = "1"; del.textContent = "¿Borrar?"; setTimeout(() => { delete del.dataset.armed; del.textContent = "Borrar"; }, 4000); return; }
    del.disabled = true;
    try { await api(`barbers?id=eq.${b.id}`, { method: "DELETE" }); toast(`${b.name} borrado.`); loadBarbers(); }
    catch (e) { toast(friendly(e), true); del.disabled = false; }
  });
  return it;
}
async function loadBarbers() {
  const box = $("barbersList"); box.replaceChildren(el("p", "empty", "Cargando…"));
  try { barbersCache = await api("barbers?select=*&order=sort"); box.replaceChildren(...barbersCache.map(barberItem)); if (!barbersCache.length) box.append(el("p", "empty", "Todavía no hay barberos.")); }
  catch (e) { if (e.message !== "sin_sesion") box.replaceChildren(el("p", "empty", "No se pudieron cargar los barberos.")); }
}
$("addBarber").addEventListener("click", () => { const it = barberItem({ active: true }); $("barbersList").append(it); it.querySelector("input").focus(); });

/* ---------- Servicios ---------- */
function serviceItem(s) {
  const isNew = !s.id;
  const it = el("div", "item" + (s.active === false ? " off" : ""));
  const name = input(s.name, { maxLength: 40, placeholder: "Ej: Corte", autocomplete: "off" });
  const price = input(s.price, { type: "number", inputMode: "numeric", min: 0, step: 100, placeholder: "8000" });
  const grid = el("div", "grid"); grid.append(field("Servicio", name), field("Precio ($)", price));
  const active = el("label", "switch"); const chk = input(null, { type: "checkbox" }); chk.checked = s.active !== false; active.append(chk, document.createTextNode("Visible en la app"));
  const save = el("button", "btn primary", isNew ? "Agregar" : "Guardar"); save.type = "button";
  const del = el("button", "btn danger", isNew ? "Descartar" : "Borrar"); del.type = "button";
  const btns = el("div"); btns.style.display = "flex"; btns.style.gap = "8px"; btns.append(del, save);
  const actions = el("div", "actions"); actions.append(active, btns);
  it.append(grid, actions);
  save.addEventListener("click", async () => {
    const p = Math.round(Number(price.value));
    if (!name.value.trim()) return toast("Falta el nombre del servicio.", true);
    if (price.value === "" || !Number.isFinite(p) || p < 0) return toast("Revisá el precio.", true);
    save.disabled = true;
    const body = { name: name.value.trim(), price: p, active: chk.checked };
    try {
      if (isNew) await api("services", { method: "POST", body: JSON.stringify({ ...body, sort: (servicesCache.length ? Math.max(...servicesCache.map(x => x.sort || 0)) : 0) + 1 }) });
      else await api(`services?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify(body) });
      toast(isNew ? `${body.name} agregado a ${money(p)}.` : "Precio guardado."); loadServices();
    } catch (e) { toast(friendly(e), true); save.disabled = false; }
  });
  del.addEventListener("click", async () => {
    if (isNew) { it.remove(); return; }
    if (!del.dataset.armed) { del.dataset.armed = "1"; del.textContent = "¿Borrar?"; setTimeout(() => { delete del.dataset.armed; del.textContent = "Borrar"; }, 4000); return; }
    del.disabled = true;
    try { await api(`services?id=eq.${s.id}`, { method: "DELETE" }); toast(`${s.name} borrado.`); loadServices(); }
    catch (e) { toast(friendly(e), true); del.disabled = false; }
  });
  return it;
}
async function loadServices() {
  const box = $("servicesList"); box.replaceChildren(el("p", "empty", "Cargando…"));
  try { servicesCache = await api("services?select=*&order=sort"); box.replaceChildren(...servicesCache.map(serviceItem)); if (!servicesCache.length) box.append(el("p", "empty", "Todavía no hay servicios.")); }
  catch (e) { if (e.message !== "sin_sesion") box.replaceChildren(el("p", "empty", "No se pudieron cargar los servicios.")); }
}
$("addService").addEventListener("click", () => { const it = serviceItem({ active: true }); $("servicesList").append(it); it.querySelector("input").focus(); });

/* ---------- Horarios ---------- */
const ORDER = [1, 2, 3, 4, 5, 6, 0];
async function loadSettings() {
  try {
    const [s] = await api("settings?select=*&id=eq.1");
    $("shopName").value = s.shop_name;
    $("startTime").value = hm(s.start_min); $("endTime").value = hm(s.end_min);
    $("stepMin").value = String(s.step_min); $("daysAhead").value = String(s.days_ahead);
    if (![...$("stepMin").options].some(o => o.value === String(s.step_min))) $("stepMin").append(new Option(`${s.step_min} min`, s.step_min, true, true));
    if (![...$("daysAhead").options].some(o => o.value === String(s.days_ahead))) $("daysAhead").append(new Option(`${s.days_ahead} días`, s.days_ahead, true, true));
    const box = $("openDays"); box.replaceChildren();
    ORDER.forEach(d => { const l = el("label"); const c = input(null, { type: "checkbox", value: d, id: "day" + d }); c.checked = s.open_days.includes(d); l.append(c, document.createTextNode(WDL[d].slice(0, 3))); box.append(l); });
  } catch (e) { if (e.message !== "sin_sesion") toast("No se pudieron cargar los horarios.", true); }
}
$("settingsForm").addEventListener("submit", async e => {
  e.preventDefault();
  const open = [...document.querySelectorAll("#openDays input:checked")].map(c => Number(c.value));
  const body = { shop_name: $("shopName").value.trim(), open_days: open, start_min: toMin($("startTime").value || "00:00"), end_min: toMin($("endTime").value || "00:00"), step_min: Number($("stepMin").value), days_ahead: Number($("daysAhead").value) };
  if (!body.shop_name) return toast("Falta el nombre del local.", true);
  if (!open.length) return toast("Marcá al menos un día de atención.", true);
  if (body.start_min >= body.end_min) return toast("El cierre tiene que ser después de la apertura.", true);
  try { await api("settings?id=eq.1", { method: "PATCH", body: JSON.stringify(body) }); toast("Horarios guardados."); $("brand").textContent = body.shop_name; }
  catch (err) { toast(friendly(err), true); }
});

/* ---------- Cuenta ---------- */
$("pwForm").addEventListener("submit", async e => {
  e.preventDefault();
  const a = $("newPw").value, b = $("newPw2").value;
  if (a.length < 8) return toast("La contraseña tiene que tener al menos 8 caracteres.", true);
  if (a !== b) return toast("Las contraseñas no coinciden.", true);
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { method: "PUT", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: JSON.stringify({ password: a }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.msg || j.message || "error");
    $("newPw").value = $("newPw2").value = "";
    toast("Contraseña cambiada. La próxima vez entrá con la nueva.");
  } catch (err) { if (err.message !== "sin_sesion") toast(/weak|short|length/i.test(err.message) ? "Elegí una contraseña más larga o más difícil." : /same|different/i.test(err.message) ? "La nueva contraseña tiene que ser distinta de la actual." : "No se pudo cambiar la contraseña.", true); }
});

/* ---------- Login ---------- */
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("loginBtn"), msg = $("loginMsg");
  const email = $("email").value.trim().toLowerCase(), password = $("password").value;
  if (!email || !password) { msg.textContent = "Completá email y contraseña."; msg.className = "msg err"; return; }
  btn.disabled = true; btn.textContent = "Entrando…"; msg.textContent = "";
  try { saveSession(await auth("password", { email, password })); $("password").value = ""; await enter(); }
  catch (err) { msg.textContent = err.code === "invalid_credentials" || /invalid/i.test(err.message) ? "Email o contraseña incorrectos." : /confirm/i.test(err.message) ? "Tu email todavía no está confirmado." : "No se pudo entrar. Probá de nuevo."; msg.className = "msg err"; }
  finally { btn.disabled = false; btn.textContent = "Entrar"; }
});
$("logout").addEventListener("click", () => { saveSession(null); showLogin(); });

async function enter() {
  try {
    const ok = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, { method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: "{}" }).then(r => r.json());
    if (ok !== true) { saveSession(null); showLogin("Este usuario no es administrador de la barbería."); return; }
  } catch { return; }
  $("login").hidden = true; $("panel").hidden = false;
  api("settings?select=shop_name&id=eq.1").then(r => { if (r[0]?.shop_name) $("brand").textContent = r[0].shop_name; }).catch(() => {});
  openTab("turnos");
}
if (session) enter(); else showLogin();

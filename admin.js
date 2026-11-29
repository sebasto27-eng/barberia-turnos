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

/* ---------- Barbería actual ---------- */
let shops = [], shop = null, isSuper = false;
const SHOP_KEY = "barberia-admin-shop";
const pubUrl = s => (window.APP_CONFIG.PUBLIC_URL || location.origin) + "/" + s.slug;
const SID = () => shop.id;
function slugify(t) { return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40); }
function rpcA(fn, args) { return api(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args || {}), headers: { Prefer: "" } }); }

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
  if (m.includes("slug_ocupado") || m.includes("shops_slug_key")) return "Ese link ya lo usa otra barbería. Elegí otro.";
  if (m.includes("shops_slug_reserved")) return "Ese link está reservado. Elegí otro.";
  if (m.includes("shops_slug_check")) return "El link solo puede tener letras minúsculas, números y guiones (3 a 40).";
  if (m.includes("email_invalido")) return "El email no es válido.";
  if (m.includes("clave_corta")) return "La contraseña temporal tiene que tener al menos 8 caracteres.";
  if (m.includes("sin_permiso")) return "Solo el administrador general puede hacer esto.";
  if (m.includes("shops_hours") || m.includes("settings_hours")) return "Revisá los horarios: el cierre tiene que ser después de la apertura.";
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
const loaders = { turnos: loadBookings, barberos: () => loadBarbers(), servicios: () => loadServices(), horarios: () => { loadSettings(); loadTimeOff(); }, barberias: () => loadShops(), cuenta: () => { $("whoami").textContent = session?.email ? `Entraste como ${session.email}.` : ""; } };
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
    [barbersCache, servicesCache] = await Promise.all([api(`barbers?select=id,name,sort&shop_id=eq.${SID()}&order=sort`), api(`services?select=id,name,sort&shop_id=eq.${SID()}&order=sort`)]);
    const rows = await api(`bookings?select=id,barber_id,service_id,date,time,customer_name,customer_phone&shop_id=eq.${SID()}&status=neq.cancelado&date=gte.${ymd(new Date())}&order=date,time`);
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

/* ---------- Horarios ---------- */
let hasBreakCols = false;
$("breakOn").addEventListener("change", () => $("breakRow").hidden = !$("breakOn").checked);
const ORDER = [1, 2, 3, 4, 5, 6, 0];
async function loadSettings() {
  try {
    const [s] = await api(`shops?select=*&id=eq.${SID()}`);
    $("shopName").value = s.name;
    hasBreakCols = "break_start_min" in s;
    $("breakOn").checked = s.break_start_min != null; $("breakRow").hidden = !$("breakOn").checked;
    $("breakStart").value = s.break_start_min != null ? hm(s.break_start_min) : "13:00";
    $("breakEnd").value = s.break_end_min != null ? hm(s.break_end_min) : "14:00";
    $("breakOn").closest(".field").hidden = !hasBreakCols;
    showLogo(s.logo_url);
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
  const body = { name: $("shopName").value.trim(), open_days: open, start_min: toMin($("startTime").value || "00:00"), end_min: toMin($("endTime").value || "00:00"), step_min: Number($("stepMin").value), days_ahead: Number($("daysAhead").value) };
  if (!body.name) return toast("Falta el nombre del local.", true);
  if (!open.length) return toast("Marcá al menos un día de atención.", true);
  if (body.start_min >= body.end_min) return toast("El cierre tiene que ser después de la apertura.", true);
  if (hasBreakCols) {
    const on = $("breakOn").checked, bs = toMin($("breakStart").value || "00:00"), be = toMin($("breakEnd").value || "00:00");
    if (on && bs >= be) return toast("El descanso tiene que terminar después de empezar.", true);
    if (on && (bs < body.start_min || be > body.end_min)) return toast("El descanso tiene que estar dentro del horario de atención.", true);
    body.break_start_min = on ? bs : null; body.break_end_min = on ? be : null;
  }
  try { await api(`shops?id=eq.${SID()}`, { method: "PATCH", body: JSON.stringify(body) }); Object.assign(shop, body); toast("Cambios guardados."); renderShopBar(); }
  catch (err) { toast(friendly(err), true); }
});

/* ---------- Logo ---------- */
const LOGO_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/logos/`;
function showLogo(url) {
  const img = $("logoPrev");
  img.hidden = !url; $("logoEmpty").hidden = !!url; $("logoRemove").hidden = !url;
  if (url) img.src = url; else img.removeAttribute("src");
}
function shrink(file) {
  return new Promise((res, rej) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, 512 / Math.max(im.width, im.height));
      const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(b => b ? res(b) : rej(new Error("img")), "image/png");
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("img")); };
    im.src = u;
  });
}
async function storage(path, opts) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${path}`, { ...opts, headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${await token()}`, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error("storage " + r.status);
}
async function dropOldLogo(url) {
  if (url && url.startsWith(LOGO_PREFIX)) { try { await storage("logos/" + url.slice(LOGO_PREFIX.length), { method: "DELETE" }); } catch {} }
}
$("logoFile").addEventListener("change", async e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast("Elegí una imagen PNG o JPG.", true);
  const pick = $("logoPick"); pick.textContent = "Subiendo…";
  try {
    const blob = await shrink(f);
    if (blob.size > 1048576) throw new Error("grande");
    const path = `${SID()}/${Date.now()}.png`;
    await storage("logos/" + path, { method: "POST", body: blob, headers: { "Content-Type": "image/png" } });
    const url = LOGO_PREFIX + path, old = shop.logo_url;
    await api(`shops?id=eq.${SID()}`, { method: "PATCH", body: JSON.stringify({ logo_url: url }) });
    shop.logo_url = url; showLogo(url); dropOldLogo(old);
    toast("Logo guardado. Ya se ve en la página de turnos.");
  } catch (err) { if (err.message !== "sin_sesion") toast(err.message === "grande" ? "La imagen es muy pesada. Probá con otra." : err.message === "img" ? "No se pudo leer la imagen." : "No se pudo subir el logo.", true); }
  pick.textContent = "Subir logo";
});
$("logoRemove").addEventListener("click", async () => {
  const old = shop.logo_url;
  try { await api(`shops?id=eq.${SID()}`, { method: "PATCH", body: JSON.stringify({ logo_url: null }) }); shop.logo_url = null; showLogo(null); dropOldLogo(old); toast("Logo quitado."); }
  catch (err) { if (err.message !== "sin_sesion") toast("No se pudo quitar el logo.", true); }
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
  try {
    [shops, isSuper] = await Promise.all([rpcA("my_shops"), rpcA("is_superadmin")]);
  } catch { return; }
  isSuper = isSuper === true;
  $("tabSuper").hidden = !isSuper;
  $("login").hidden = true; $("panel").hidden = false;
  let saved = null; try { saved = sessionStorage.getItem(SHOP_KEY); } catch {}
  shop = shops.find(x => x.id === saved) || shops[0] || null;
  renderShopBar();
  openTab(shop ? "turnos" : (isSuper ? "barberias" : "cuenta"));
}

function renderShopBar() {
  const pick = $("shopPick");
  $("shopPickWrap").hidden = shops.length < 2;
  pick.replaceChildren(...shops.map(x => new Option(x.name + (x.active ? "" : " (pausada)"), x.id, false, shop && x.id === shop.id)));
  $("brand").textContent = shop ? shop.name : "Panel";
  const a = $("pubLink");
  if (shop) { a.href = pubUrl(shop); a.textContent = pubUrl(shop).replace(/^https?:\/\//, ""); }
  if (shop) $("qrLink").href = "/qr?s=" + encodeURIComponent(shop.slug);
  $("pubLink").parentElement.hidden = !shop;
  document.querySelectorAll('[data-tab]:not([data-tab="barberias"]):not([data-tab="cuenta"])').forEach(b => b.hidden = !shop);
}
$("shopPick").addEventListener("change", e => {
  shop = shops.find(x => x.id === e.target.value) || shop;
  try { sessionStorage.setItem(SHOP_KEY, shop.id); } catch {}
  renderShopBar();
  const cur = document.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab || "turnos";
  openTab(cur);
});
$("copyLink").addEventListener("click", async () => {
  const url = $("pubLink").href;
  try { await navigator.clipboard.writeText(url); toast("Link copiado."); }
  catch { const r = document.createRange(); r.selectNodeContents($("pubLink")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast("Seleccioné el link: copialo con Ctrl+C."); }
});


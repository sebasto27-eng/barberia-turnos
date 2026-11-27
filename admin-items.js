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
      if (isNew) await api("barbers", { method: "POST", body: JSON.stringify({ ...body, shop_id: SID(), sort: (barbersCache.length ? Math.max(...barbersCache.map(x => x.sort || 0)) : 0) + 1 }) });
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
  try { barbersCache = await api(`barbers?select=*&shop_id=eq.${SID()}&order=sort`); box.replaceChildren(...barbersCache.map(barberItem)); if (!barbersCache.length) box.append(el("p", "empty", "Todavía no hay barberos.")); }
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
      if (isNew) await api("services", { method: "POST", body: JSON.stringify({ ...body, shop_id: SID(), sort: (servicesCache.length ? Math.max(...servicesCache.map(x => x.sort || 0)) : 0) + 1 }) });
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
  try { servicesCache = await api(`services?select=*&shop_id=eq.${SID()}&order=sort`); box.replaceChildren(...servicesCache.map(serviceItem)); if (!servicesCache.length) box.append(el("p", "empty", "Todavía no hay servicios.")); }
  catch (e) { if (e.message !== "sin_sesion") box.replaceChildren(el("p", "empty", "No se pudieron cargar los servicios.")); }
}
$("addService").addEventListener("click", () => { const it = serviceItem({ active: true }); $("servicesList").append(it); it.querySelector("input").focus(); });


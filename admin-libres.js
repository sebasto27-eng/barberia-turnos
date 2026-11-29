/* ---------- Días libres y vacaciones ---------- */
const shortDate = s => { const [y, m, d] = s.split("-").map(Number); const dt = new Date(y, m - 1, d); return `${WDL[dt.getDay()].slice(0, 3)} ${d} ${MO[m - 1]}`; };
function offMsg(text, err) { const m = $("offMsg"); m.textContent = text || ""; m.className = "msg" + (err ? " err" : text ? " ok" : ""); }

async function loadTimeOff() {
  const box = $("offList"), who = $("offWho");
  box.replaceChildren(el("p", "empty", "Cargando…")); offMsg("");
  const today = ymd(new Date());
  if (!$("offFrom").value) { $("offFrom").value = today; $("offTo").value = today; }
  $("offFrom").min = $("offTo").min = today;
  try {
    const [barbers, rows] = await Promise.all([
      api(`barbers?select=id,name&shop_id=eq.${SID()}&order=sort`),
      api(`time_off?select=*&shop_id=eq.${SID()}&date_to=gte.${today}&order=date_from`),
    ]);
    who.replaceChildren(new Option("Toda la barbería", ""), ...barbers.map(b => new Option(b.name, b.id)));
    box.replaceChildren();
    if (!rows.length) { box.append(el("p", "empty", "No hay días libres cargados.")); return; }
    for (const r of rows) {
      const it = el("div", "item off-item");
      const txt = el("div", "who");
      const when = r.date_from === r.date_to ? shortDate(r.date_from) : `${shortDate(r.date_from)} → ${shortDate(r.date_to)}`;
      txt.append(el("b", null, when), el("small", null, [r.barber_id ? (barbers.find(b => b.id === r.barber_id)?.name || "Barbero") : "Toda la barbería", r.note].filter(Boolean).join(" · ")));
      const del = el("button", "btn danger", "Borrar"); del.type = "button";
      del.addEventListener("click", async () => {
        if (!del.dataset.armed) { del.dataset.armed = "1"; del.textContent = "¿Seguro?"; setTimeout(() => { delete del.dataset.armed; del.textContent = "Borrar"; }, 4000); return; }
        del.disabled = true;
        try { await api(`time_off?id=eq.${r.id}`, { method: "DELETE" }); toast("Día libre borrado. Esos días se pueden reservar de nuevo."); loadTimeOff(); }
        catch (e) { toast(friendly(e), true); del.disabled = false; }
      });
      it.append(txt, del); box.append(it);
    }
  } catch (e) {
    if (e.message === "sin_sesion") return;
    const missing = e.status === 404 || /time_off|schema cache/i.test(e.message || "");
    box.replaceChildren(el("p", "empty", missing ? "Esta función se activa con la próxima actualización." : "No se pudieron cargar los días libres."));
    $("offForm").querySelector("button[type=submit]").disabled = missing;
  }
}

$("offForm").addEventListener("submit", async e => {
  e.preventDefault();
  const from = $("offFrom").value, to = $("offTo").value || from, barber = $("offWho").value || null, note = $("offNote").value.trim();
  if (!from) return offMsg("Elegí desde qué día.", true);
  if (to < from) return offMsg("La fecha \"hasta\" tiene que ser igual o después de \"desde\".", true);
  if (from < ymd(new Date())) return offMsg("No se pueden cargar días que ya pasaron.", true);
  const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
  try {
    await api("time_off", { method: "POST", body: JSON.stringify({ shop_id: SID(), barber_id: barber, date_from: from, date_to: to, note: note || null }) });
    $("offNote").value = "";
    // ¿Había turnos ya reservados esos días?
    const q = `bookings?select=id&shop_id=eq.${SID()}&status=neq.cancelado&date=gte.${from}&date=lte.${to}` + (barber ? `&barber_id=eq.${barber}` : "");
    const taken = await api(q).catch(() => []);
    await loadTimeOff();
    offMsg(taken.length ? `Listo. Ojo: ya hay ${taken.length} ${taken.length === 1 ? "turno reservado" : "turnos reservados"} esos días. Avisales o cancelalos en Turnos.` : "Listo. Esos días ya no se pueden reservar.", taken.length > 0);
  } catch (err) { if (err.message !== "sin_sesion") offMsg(friendly(err), true); }
  finally { btn.disabled = false; }
});

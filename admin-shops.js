/* ---------- Barberías (solo administrador general) ---------- */
async function loadShops() {
  const box = $("shopsList"); box.replaceChildren(el("p", "empty", "Cargando…"));
  try {
    const [all, owners] = await Promise.all([rpcA("my_shops"), rpcA("admin_shop_owners")]);
    shops = all; renderShopBar();
    box.replaceChildren();
    for (const s of all) {
      const it = el("div", "item shop-item" + (s.active ? "" : " off"));
      const head = el("div", "head");
      const title = el("b", null, s.name);
      const link = el("a", null, pubUrl(s).replace(/^https?:\/\//, "")); link.href = pubUrl(s); link.target = "_blank"; link.rel = "noopener";
      const tags = el("span"); if (s.is_default) tags.append(el("span", "tag", "Principal"));
      head.append(title, tags, link);
      const list = el("div", "owners");
      const mine = owners.filter(o => o.shop_id === s.id);
      list.append(el("small", "preview", mine.length ? "Dueños / encargados:" : "Sin dueños cargados: solo vos podés administrarla."));
      for (const o of mine) {
        const row = el("div", "owner"); row.append(el("span", null, o.email));
        const rm = el("button", "btn danger small", "Quitar"); rm.type = "button";
        rm.addEventListener("click", async () => {
          if (!rm.dataset.armed) { rm.dataset.armed = "1"; rm.textContent = "¿Quitar?"; setTimeout(() => { delete rm.dataset.armed; rm.textContent = "Quitar"; }, 4000); return; }
          try { await rpcA("admin_remove_owner", { p_shop: s.id, p_email: o.email }); toast(`${o.email} ya no administra ${s.name}.`); loadShops(); } catch (e) { toast(friendly(e), true); }
        });
        row.append(rm); list.append(row);
      }
      const add = el("div", "owner-add");
      const em = input("", { type: "email", placeholder: "email del dueño", autocomplete: "off" });
      const pw = input("", { placeholder: "contraseña temporal", autocomplete: "off" });
      const ab = el("button", "btn small", "Agregar dueño"); ab.type = "button";
      ab.addEventListener("click", async () => {
        if (!em.value.trim()) return toast("Escribí el email del dueño.", true);
        if (pw.value.length < 8) return toast("La contraseña temporal tiene que tener al menos 8 caracteres.", true);
        ab.disabled = true;
        try { await rpcA("admin_add_owner", { p_shop: s.id, p_email: em.value.trim(), p_password: pw.value }); toast(`Listo: ${em.value.trim().toLowerCase()} ya puede entrar al panel.`); loadShops(); }
        catch (e) { toast(friendly(e), true); ab.disabled = false; }
      });
      add.append(field("Email", em), field("Contraseña temporal", pw), ab);
      const actions = el("div", "actions");
      const act = el("label", "switch"); const chk = input(null, { type: "checkbox" }); chk.checked = s.active; act.append(chk, document.createTextNode("Activa (los clientes pueden reservar)"));
      chk.addEventListener("change", async () => {
        try { await api(`shops?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify({ active: chk.checked }) }); toast(chk.checked ? `${s.name} activada.` : `${s.name} pausada: su link deja de funcionar.`); loadShops(); }
        catch (e) { toast(friendly(e), true); chk.checked = !chk.checked; }
      });
      const go = el("button", "btn small", "Administrar"); go.type = "button";
      go.addEventListener("click", () => { $("shopPick").value = s.id; $("shopPick").dispatchEvent(new Event("change")); openTab("turnos"); });
      actions.append(act, go);
      it.append(head, list, add, actions);
      box.append(it);
    }
    if (!all.length) box.append(el("p", "empty", "Todavía no hay barberías."));
  } catch (e) { if (e.message !== "sin_sesion") box.replaceChildren(el("p", "empty", "No se pudieron cargar las barberías.")); }
}
function tempPassword() { const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const r = crypto.getRandomValues(new Uint32Array(10)); return "Turno-" + [...r].map(n => a[n % a.length]).join(""); }
let slugTouched = false;
$("nsName").addEventListener("input", () => { if (!slugTouched) $("nsSlug").value = slugify($("nsName").value); updSlug(); });
$("nsSlug").addEventListener("input", () => { slugTouched = true; updSlug(); });
const RESERVED = ["admin","app","qr","api","img","media","vendor","index","demo","precios","ayuda"];
function updSlug() { const v = slugify($("nsSlug").value); $("nsSlugPrev").textContent = v ? `${location.host}/${v}` : ""; }
$("nsEmail").addEventListener("focus", () => { if (!$("nsPass").value) $("nsPass").value = tempPassword(); });
$("newShopForm").addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("nsName").value.trim(), slug = slugify($("nsSlug").value), email = $("nsEmail").value.trim(), pass = $("nsPass").value;
  if (!name) return toast("Falta el nombre de la barbería.", true);
  if (slug.length < 3) return toast("El link tiene que tener al menos 3 letras o números.", true);
  if (RESERVED.includes(slug)) return toast("Ese link está reservado. Elegí otro.", true);
  if (email && pass.length < 8) return toast("La contraseña temporal tiene que tener al menos 8 caracteres.", true);
  const btn = e.submitter || $("newShopForm").querySelector("button"); btn.disabled = true;
  try {
    const id = await rpcA("admin_create_shop", { p_name: name, p_slug: slug, p_owner_email: email, p_owner_password: pass });
    toast(`${name} creada.` + (email ? ` Pasale al dueño su email y la contraseña temporal.` : ""));
    $("newShopForm").reset(); slugTouched = false; updSlug();
    await loadShops();
    shop = shops.find(x => x.id === id) || shop; try { sessionStorage.setItem(SHOP_KEY, shop.id); } catch {}
    renderShopBar();
  } catch (err) { toast(friendly(err), true); }
  finally { btn.disabled = false; }
});
if (session) enter(); else showLogin();

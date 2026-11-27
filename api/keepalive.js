// Se ejecuta una vez por día (ver "crons" en vercel.json).
// Hace una consulta liviana a Supabase para que el proyecto gratuito
// no se pause por inactividad. Solo lee datos públicos.
const SUPABASE_URL = "https://fqxsiazauipnyjojflfs.supabase.co";
const SUPABASE_KEY = "sb_publishable_FAQERVRcZMUC4Zvwg9cs7w_1WoWq2qP";

module.exports = async (req, res) => {
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" };
  const started = Date.now();
  try {
    const [settings] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/shops?select=id&is_default=is.true`, { headers }),
    ]);
    const shop = settings.ok ? (await settings.json())[0] : null;
    const slots = await fetch(`${SUPABASE_URL}/rest/v1/rpc/shop_taken_slots`, { method: "POST", headers, body: JSON.stringify({ p_shop: shop?.id || null, p_from: new Date().toISOString().slice(0, 10) }) });
    const ok = settings.ok && slots.ok;
    res.setHeader("Cache-Control", "no-store");
    res.status(ok ? 200 : 502).json({ ok, settings: settings.status, slots: slots.status, ms: Date.now() - started, at: new Date().toISOString() });
  } catch (e) {
    res.status(502).json({ ok: false, error: String(e && e.message || e), at: new Date().toISOString() });
  }
};

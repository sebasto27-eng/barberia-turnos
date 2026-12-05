// Capturas de la app en alta resolución para videos: node marketing/capturas.js <base_url> <carpeta> [tema] [rubro] [nombre]
const { chromium } = require('playwright');
const fs = require('fs');
const [BASE, OUT, THEME = '', KIND = 'barberia', NAME = 'Barbería El Tano'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const J = (r, b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
const DATA = {
  barberia: { s: [['Corte', 8000], ['Corte + barba', 11000], ['Barba', 5000], ['Corte niño', 6500]], p: ['Nicolás', 'Tomás'] },
  unas: { s: [['Semipermanente', 12000], ['Esculpidas', 18000], ['Kapping', 15000], ['Retiro', 5000]], p: ['Sofía', 'Camila'] },
  masajes: { s: [['Descontracturante', 20000], ['Relajante', 18000], ['Piedras calientes', 25000]], p: ['Lucía', 'Martín'] },
  peluqueria: { s: [['Corte y brushing', 15000], ['Color', 30000], ['Alisado', 45000]], p: ['Vale', 'Romi'] },
  estetica: { s: [['Limpieza facial', 16000], ['Lifting de pestañas', 14000], ['Perfilado de cejas', 7000]], p: ['Mica', 'Flor'] },
}[KIND];
const d = new Date(); d.setDate(d.getDate() + 1); while (![1, 2, 3, 4, 5, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
const ymd = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const SHOP = { id: 'd1', slug: 'el-tano', name: NAME, kind: KIND, theme: THEME || 'azul', open_days: [1, 2, 3, 4, 5, 6], start_min: 600, end_min: 1200, step_min: KIND === 'masajes' ? 60 : 30, days_ahead: 14, active: true, is_default: false };
async function mock(ctx) {
  await ctx.route('https://fqxsiazauipnyjojflfs.supabase.co/**', r => {
    const u = r.request().url();
    if (u.includes('is_superadmin')) return J(r, false);
    if (u.includes('is_admin')) return J(r, true);
    if (u.includes('my_shops') || u.includes('/shops')) return J(r, [SHOP]);
    if (u.includes('/services')) return J(r, DATA.s.map(([n, p], i) => ({ id: 's' + i, name: n, price: p, active: true, sort: i })));
    if (u.includes('/barbers')) return J(r, DATA.p.map((n, i) => ({ id: 'b' + i, name: n, whatsapp: '549000000000' + (i + 1), active: true, sort: i })));
    if (u.includes('shop_taken_slots')) return J(r, ['10:00', '11:30', '14:30', '17:00', '18:30'].map(t => ({ barber_id: 'b0', date: ymd(d), time: t + ':00' })));
    if (u.includes('/bookings')) return J(r, [['10:00', 'Juan Pérez', 's1', 'b0'], ['10:30', 'Martín Gómez', 's0', 'b1'], ['11:30', 'Lucas Díaz', 's0', 'b0'], ['13:00', 'Franco Ruiz', 's2', 'b1'], ['14:30', 'Diego Sosa', 's1', 'b0'], ['16:00', 'Matías López', 's0', 'b1']].map(([t, n, s, b], i) => ({ id: 'x' + i, barber_id: b, service_id: s, date: ymd(d), time: t + ':00', customer_name: n, customer_phone: '3465 4' + (10000 + i * 7311) })));
    return J(r, []);
  });
}
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'light' }); await mock(ctx);
  const p = await ctx.newPage(); await p.goto(BASE + '/index.html'); await p.waitForTimeout(1300);
  const shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
  await shot('app-1-inicio');
  await p.click('#start'); await p.locator('#services .opt').nth(1).click(); await p.waitForTimeout(200); await shot('app-2-servicio');
  await p.click('#s-servicio [data-next]'); await p.locator('#barbers .opt').first().click(); await p.waitForTimeout(200); await shot('app-3-profesional');
  await p.click('#s-barbero [data-next]'); await p.locator('#days .day').filter({ hasText: String(d.getDate()) }).first().click();
  await p.locator('#slots .slot:not([disabled])').nth(5).click(); await p.waitForTimeout(250); await shot('app-4-dia-y-horario');
  await p.click('#s-horario [data-next]'); await p.fill('#name', 'Juan Pérez'); await p.fill('#phone', '3465 123456'); await p.waitForTimeout(200); await shot('app-5-datos');
  await p.click('#confirm'); await p.waitForTimeout(700); await shot('app-6-reservado');
  await ctx.close();
  if (!THEME) {
    const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'light' }); await mock(c2);
    await c2.addInitScript(() => sessionStorage.setItem('barberia-admin-session', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Date.now() + 1e7, email: 'dueno@eltano.com' })));
    const q = await c2.newPage(); await q.goto(BASE + '/admin.html'); await q.waitForTimeout(1300);
    await q.screenshot({ path: `${OUT}/panel-1-turnos.png` });
    for (const [tab, n] of [['barberos', 'panel-2-equipo'], ['servicios', 'panel-3-precios'], ['horarios', 'panel-4-local']]) { await q.click(`[data-tab=${tab}]`); await q.waitForTimeout(800); await q.evaluate(() => scrollTo(0, 0)); await q.screenshot({ path: `${OUT}/${n}.png` }); }
    await c2.close();
    const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }); const l = await c3.newPage();
    await l.goto(BASE + '/admin.html'); await l.waitForTimeout(800); await l.screenshot({ path: `${OUT}/panel-0-entrar.png` }); await c3.close();
  }
  // Versiones dentro de un celular con fondo transparente
  const f = await b.newPage({ viewport: { width: 1300, height: 2600 }, deviceScaleFactor: 1 });
  for (const file of fs.readdirSync(OUT).filter(x => x.endsWith('.png') && !x.startsWith('celu-'))) {
    const src = 'data:image/png;base64,' + fs.readFileSync(`${OUT}/${file}`).toString('base64');
    await f.setContent(`<body style="margin:0;background:transparent"><div id="ph" style="display:inline-block;padding:40px;border-radius:190px;background:#0b0d12;box-shadow:inset 0 0 0 6px #2c3346;position:relative"><div style="position:absolute;top:70px;left:50%;width:300px;height:56px;margin-left:-150px;background:#0b0d12;border-radius:99px;z-index:2"></div><img src="${src}" style="display:block;width:1170px;height:2532px;border-radius:150px"></div></body>`);
    await f.waitForTimeout(100);
    await f.locator('#ph').screenshot({ path: `${OUT}/celu-${file}`, omitBackground: true });
  }
  await b.close();
})();

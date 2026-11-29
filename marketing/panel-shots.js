// Capturas de cada pestaña del panel con datos de ejemplo -> marketing/panel/
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = __dirname + '/panel'; fs.mkdirSync(OUT, { recursive: true });
const J = (r, b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
const LOGO_URL = 'https://fqxsiazauipnyjojflfs.supabase.co/storage/v1/object/public/logos/d1/demo.png';
const SHOP = { id: 'd1', slug: 'el-tano', name: 'Barbería El Tano', open_days: [1,2,3,4,5,6], start_min: 600, end_min: 1200, step_min: 30, days_ahead: 14, active: true, is_default: false, logo_url: LOGO_URL };
(async () => {
  const b = await chromium.launch();
  // Logo de ejemplo (barbería ficticia)
  const lp = await b.newPage({ viewport: { width: 512, height: 512 } });
  await lp.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oswald:wght@600;700&display=swap"><body style="margin:0;width:512px;height:512px;display:grid;place-items:center;background:#fff">
   <div style="width:440px;height:440px;border-radius:50%;background:#1c1f26;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f3e7cf;font-family:Oswald;box-shadow:inset 0 0 0 10px #c9a45c">
   <svg width="110" height="110" viewBox="0 0 24 24" fill="none" stroke="#c9a45c" stroke-width="1.8" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg>
   <b style="font-size:96px;line-height:1;letter-spacing:.02em">EL TANO</b><span style="font-size:34px;letter-spacing:.4em;padding-left:.4em;color:#c9a45c">BARBERÍA</span></div></body>`);
  await lp.evaluate(() => document.fonts.ready); await lp.waitForTimeout(400);
  const logo = await lp.screenshot(); fs.writeFileSync(OUT + '/logo-demo.png', logo); await lp.close();

  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => sessionStorage.setItem('barberia-admin-session', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Date.now() + 1e7, email: 'dueno@eltano.com' })));
  const d = new Date(); d.setDate(d.getDate() + 1); while (![1,2,3,4,5,6].includes(d.getDay())) d.setDate(d.getDate() + 1);
  const ymd = x => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
  await p.route('https://fqxsiazauipnyjojflfs.supabase.co/**', r => {
    const u = r.request().url();
    if (u.includes('/logos/')) return r.fulfill({ status: 200, contentType: 'image/png', body: logo });
    if (u.includes('is_superadmin')) return J(r, false);
    if (u.includes('is_admin')) return J(r, true);
    if (u.includes('my_shops') || u.includes('/shops')) return J(r, [SHOP]);
    if (u.includes('/barbers')) return J(r, [
      { id: 'b1', name: 'Nicolás', whatsapp: '5493465430854', active: true, sort: 1 },
      { id: 'b2', name: 'Tomás', whatsapp: '5493465512233', active: true, sort: 2 },
      { id: 'b3', name: 'Mateo', whatsapp: '5493465598877', active: false, sort: 3 }]);
    if (u.includes('/services')) return J(r, [
      { id: 's1', name: 'Corte', price: 8000, active: true, sort: 1 }, { id: 's2', name: 'Corte + barba', price: 11000, active: true, sort: 2 },
      { id: 's3', name: 'Barba', price: 5000, active: true, sort: 3 }, { id: 's4', name: 'Corte niño', price: 6500, active: true, sort: 4 }]);
    if (u.includes('/bookings')) { const t = ymd(d); return J(r, [
      ['10:00','Juan Pérez','s2','b1'], ['10:30','Martín Gómez','s1','b2'], ['11:30','Lucas Díaz','s1','b1'],
      ['13:00','Franco Ruiz','s3','b2'], ['14:30','Diego Sosa','s2','b1'], ['16:00','Matías López','s1','b2']
    ].map(([time, n, s, bb], i) => ({ id: 'x' + i, barber_id: bb, service_id: s, date: t, time: time + ':00', customer_name: n, customer_phone: '3465 4' + (10000 + i * 7311) }))); }
    return J(r, []);
  });
  await p.goto('http://localhost:8765/admin.html'); await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/turnos.png' });
  for (const [tab, file] of [['barberos', 'barberos'], ['servicios', 'precios'], ['horarios', 'local']]) {
    await p.click(`[data-tab=${tab}]`); await p.waitForTimeout(900);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/${file}.png` });
  }
  // Horarios: bajar hasta Abre/Cierra
  await p.locator('#startTime').scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 120)); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '/horarios.png' });
  await p.click('[data-tab=cuenta]'); await p.waitForTimeout(500); await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: OUT + '/cuenta.png' });
  // Login
  await p.evaluate(() => sessionStorage.clear()); await p.goto('http://localhost:8765/admin.html'); await p.waitForTimeout(1000);
  await p.screenshot({ path: OUT + '/login.png' });
  await b.close();
})();

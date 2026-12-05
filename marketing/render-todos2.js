// Set 2: destacadas, historias, feed nuevo y vista previa del perfil -> marketing/altoque/todos-los-rubros/
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = __dirname + '/altoque/todos-los-rubros';
const HL = ['como', 'rubros', 'precios', 'color', 'panel', 'demo', 'contacto'];
const L = [...HL.map(k => [`destacadas/destacada-${k}`, `hl-${k}`, 1920]),
 ['historias/historia-1-rubros', 'h1', 1920], ['historias/historia-2-como-funciona', 'h2', 1920], ['historias/historia-3-encuesta', 'h3', 1920],
 ['historias/historia-4-tu-color', 'h4', 1920], ['historias/historia-5-precio', 'h5', 1920], ['historias/historia-6-probalo', 'h6', 1920],
 ['feed-4-agenda-sola', 'f4', 1350], ['feed-5-antes-despues', 'f5', 1350], ['feed-6-tu-color', 'f6', 1350], ['vista-previa-perfil', 'grid', 1500]];
(async () => { fs.mkdirSync(OUT + '/destacadas', { recursive: true }); fs.mkdirSync(OUT + '/historias', { recursive: true });
  const b = await chromium.launch();
  for (const [n, id, h] of L) { const p = await b.newPage({ viewport: { width: 1080, height: h } }); await p.goto(`http://localhost:8765/marketing/altoque-todos.html#${id}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${n}.png` }); await p.close(); }
  await b.close(); })();

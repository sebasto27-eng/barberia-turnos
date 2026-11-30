// Muestras de 3 estilos -> marketing/estilos/
const { chromium } = require('playwright');
const fs = require('fs'); const OUT = __dirname + '/estilos'; fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch();
  for (const id of ['oro1','oro2','neon1','neon2','claro1','claro2']) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
    await p.goto('http://localhost:8765/marketing/estilos.html#' + id); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    await p.screenshot({ path: `${OUT}/${id}.png` }); await p.close(); }
  await b.close(); })();
